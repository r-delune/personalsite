import { useEffect, useRef, useState } from "preact/hooks";
import "./writing-desk.css";
import MusicExplorer, { type WritingMusic } from "./MusicExplorer";
import { navigate } from "astro:transitions/client";

type Post = {
  creationKey?: string;
  id?: string;
  revision?: string;
  title: string;
  body: string;
  description: string;
  date: string;
  tags: string[];
  draft: boolean;
  slug?: string;
  sample?: boolean;
  published?: boolean;
};
type PublishJob = {
  state: "idle" | "running" | "done" | "failed";
  step?: string;
  error?: string;
  reason?: string;
  urls?: string[];
  commit?: string;
  subject?: string;
  uncommitted?: number;
};
type LiveState = "draft" | "not-live" | "live" | "changed" | "removing";
const SITE = "https://me.rdelune.dev";
const slugify = (title = "") =>
  title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
// Follow the title until the address has been chosen by hand.
const followsTitle = (post: Post) =>
  !post.published &&
  (!post.slug || post.slug.startsWith("draft-") || post.slug === slugify(post.title));
const blank = (): Post => ({
  creationKey: crypto.randomUUID(),
  title: "",
  body: "",
  description: "",
  date: new Date().toLocaleDateString("en-CA"),
  tags: [],
  draft: true,
});
const cacheKey = (id?: string) => `writing-desk:${id || "new"}`;
async function api(path: string, data?: unknown) {
  const response = await fetch(
    `/__writing/${path}`,
    data === undefined
      ? { cache: "no-store" }
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        },
  );
  const value = await response.json();
  if (!response.ok)
    throw new Error(value.error || "Unable to load this piece.");
  return value;
}
const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );

export default function WritingDesk({
  music = [],
}: {
  music?: WritingMusic[];
}) {
  const [post, setPost] = useState<Post>(blank);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState("Opening your desk…");
  const [error, setError] = useState("");
  const [focus, setFocus] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [versions, setVersions] = useState<{ name: string; date: string }[]>(
    [],
  );
  const [showHistory, setShowHistory] = useState(false);
  const [notice, setNotice] = useState("");
  const [job, setJob] = useState<PublishJob>({ state: "idle" });
  const [liveState, setLiveState] = useState<LiveState>("draft");
  const [confirmRemove, setConfirmRemove] = useState(false);
  const current = useRef(post);
  const dirty = useRef(false);
  const saving = useRef(false);
  const pendingSave = useRef<Promise<boolean> | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const editor = useRef<HTMLTextAreaElement>(null);
  const alive = useRef(true);
  const recoveryAvailable = useRef(true);

  function remember(value: Post) {
    try {
      localStorage.setItem(cacheKey(value.id), JSON.stringify(value));
    } catch {
      recoveryAvailable.current = false;
    }
  }
  function save(): Promise<boolean> {
    if (pendingSave.current) return pendingSave.current;
    if (!dirty.current) return Promise.resolve(true);
    const task = persist();
    pendingSave.current = task;
    void task.finally(() => {
      pendingSave.current = null;
    });
    return task;
  }
  async function persist(): Promise<boolean> {
    saving.current = true;
    const snapshot = current.current;
    setStatus("Saving…");
    try {
      const saved: Post = await api("save", snapshot);
      const sameContent = (
        ["title", "description", "body", "date", "tags", "slug"] as const
      ).every(
        (key) => JSON.stringify(saved[key]) === JSON.stringify(snapshot[key]),
      );
      const unchanged = current.current === snapshot && sameContent;
      const next = unchanged
        ? saved
        : {
            ...current.current,
            id: saved.id,
            revision: saved.revision,
            draft: saved.draft,
            published: saved.published,
            slug: current.current.slug === snapshot.slug ? saved.slug : current.current.slug,
          };
      current.current = next;
      setPost(next);
      dirty.current = !unchanged;
      remember(next);
      if (!snapshot.id) {
        try {
          localStorage.removeItem(cacheKey());
        } catch {}
        history.replaceState(
          null,
          "",
          `/writing/desk?id=${encodeURIComponent(saved.id!)}`,
        );
      }
      setError("");
      setStatus(unchanged ? "Saved on your Mac" : "Unsaved changes");
      if (saved.published) void refreshLive();
      return true;
    } catch (e) {
      setError((e as Error).message);
      setStatus("Not saved — your text is still here");
      return false;
    } finally {
      saving.current = false;
      if (dirty.current && !alive.current) remember(current.current);
      if (dirty.current && current.current !== snapshot && alive.current) {
        clearTimeout(timer.current);
        timer.current = setTimeout(save, 500);
      }
    }
  }
  async function finishWriting(href = "/writing?edit=1") {
    setLeaving(true);
    clearTimeout(timer.current);
    // Finish any in-flight save, then save typing that arrived during it.
    while (dirty.current || saving.current) {
      if (!(await save())) {
        setLeaving(false);
        return;
      }
    }
    // Move within the site without reloading, so music and visuals carry on.
    void navigate(href);
  }
  function update(changes: Partial<Post>) {
    const previous = current.current;
    const next = { ...previous, ...changes };
    if (changes.title !== undefined && followsTitle(previous))
      next.slug = slugify(changes.title) || previous.slug;
    current.current = next;
    setPost(next);
    dirty.current = true;
    remember(next);
    setStatus("Unsaved changes");
    clearTimeout(timer.current);
    timer.current = setTimeout(save, 1000);
  }
  function format(before: string, after = "") {
    const el = editor.current;
    if (!el) return;
    const start = el.selectionStart,
      end = el.selectionEnd;
    const text = current.current.body;
    const selection = text.slice(start, end);
    update({
      body: text.slice(0, start) + before + selection + after + text.slice(end),
    });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + before.length, end + before.length);
    });
  }
  function download(
    text = `---\ntitle: ${JSON.stringify(current.current.title)}\n---\n\n${current.current.body}`,
    filename = "writing-copy.md",
  ) {
    const url = URL.createObjectURL(
      new Blob([text], { type: "text/markdown" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async function removePiece() {
    if (!current.current.id) return;
    clearTimeout(timer.current);
    try {
      await save();
      await api("remove", {
        id: current.current.id,
        revision: current.current.revision,
      });
      dirty.current = false;
      try {
        localStorage.removeItem(cacheKey(current.current.id));
      } catch {}
      void navigate("/writing?edit=1");
    } catch (e) {
      setConfirmRemove(false);
      setError((e as Error).message);
    }
  }
  async function openPreview() {
    // The preview page reads the saved file, so save first.
    if (!(await save()) || !current.current.id) {
      if (!current.current.id) setNotice("Write a few words first; the preview opens once the piece is saved.");
      return;
    }
    window.open(`/writing/preview?id=${encodeURIComponent(current.current.id)}`, "writing-preview");
  }
  async function refreshLive() {
    try {
      const value: { publish: PublishJob; pieces: Record<string, LiveState> } = await api("live");
      setJob(value.publish);
      if (current.current.id) setLiveState(value.pieces[current.current.id] || "draft");
      return value.publish;
    } catch {
      return null;
    }
  }
  async function watchPublish() {
    for (;;) {
      const state = await refreshLive();
      if (!state || state.state !== "running" || !alive.current) return;
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
  async function publishAction(action: "publish" | "unpublish" | "update-live") {
    setNotice("");
    clearTimeout(timer.current);
    if (!(await save()) || !current.current.id) return;
    try {
      const value: { post: Post; publish: PublishJob } = await api(action, {
        id: current.current.id,
        revision: current.current.revision,
      });
      if (value.post) {
        current.current = value.post;
        setPost(value.post);
        remember(value.post);
        if (value.post.id !== new URLSearchParams(location.search).get("id"))
          history.replaceState(null, "", `/writing/desk?id=${encodeURIComponent(value.post.id!)}`);
      }
      setJob(value.publish);
      void watchPublish();
    } catch (e) {
      setNotice((e as Error).message);
    }
  }
  useEffect(() => {
    alive.current = true;
    const id = new URLSearchParams(location.search).get("id");
    (async () => {
      try {
        const server: Post = id
          ? await api(`post?id=${encodeURIComponent(id)}`)
          : blank();
        let local: Post | undefined;
        try {
          local =
            JSON.parse(
              localStorage.getItem(cacheKey(id || undefined)) || "null",
            ) || undefined;
        } catch {}
        const recovered =
          local &&
          typeof local.body === "string" &&
          typeof local.title === "string" &&
          local.id === server.id &&
          JSON.stringify(local) !== JSON.stringify(server);
        if (!alive.current) return;
        const value = recovered ? local! : server;
        current.current = value;
        setPost(value);
        setReady(true);
        dirty.current = !!recovered;
        setStatus(
          recovered
            ? "Recovered your unfinished writing"
            : id
              ? "Saved on your Mac"
              : "A little space to begin",
        );
        if (id) void watchPublish();
        if (recovered && local!.revision !== server.revision)
          setError(
            "The file changed since this recovered draft. Download your copy before reloading to compare.",
          );
      } catch (e) {
        if (alive.current) {
          setError((e as Error).message);
          setStatus("Could not open this piece");
        }
      }
    })();
    const unload = (event: BeforeUnloadEvent) => {
      if (dirty.current || saving.current) {
        remember(current.current);
        event.preventDefault();
        event.returnValue = "";
      }
    };
    const keydown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void save();
      }
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) {
        event.preventDefault();
        event.stopPropagation();
        setFocus(false);
      }
    };
    const leave = (event: MouseEvent) => {
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[href]");
      if (
        !link ||
        link.hasAttribute("download") ||
        link.target ||
        // In-site links keep the music playing; beforeSwap saves first.
        new URL(link.href).origin === location.origin ||
        (!dirty.current && !saving.current)
      )
        return;
      // Leaving the site in this tab: save, then go.
      event.preventDefault();
      event.stopPropagation();
      void (async () => {
        while (dirty.current || saving.current) if (!(await save())) return;
        location.assign(link.href);
      })();
    };
    // Back/forward and other in-site navigation: finish saving before the swap.
    const beforeSwap = (event: Event) => {
      const preparation = event as Event & { loader: () => Promise<void> };
      if (!dirty.current && !saving.current) return;
      const load = preparation.loader;
      preparation.loader = async () => {
        clearTimeout(timer.current);
        while (dirty.current || saving.current) if (!(await save())) break;
        remember(current.current);
        await load();
      };
    };
    document.addEventListener("astro:before-preparation", beforeSwap);
    const retry = setInterval(() => {
      if (dirty.current && !saving.current) void save();
    }, 15000);
    window.addEventListener("beforeunload", unload);
    document.addEventListener("keydown", keydown, true);
    document.addEventListener("click", leave, true);
    return () => {
      alive.current = false;
      clearTimeout(timer.current);
      clearInterval(retry);
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("keydown", keydown, true);
      document.removeEventListener("click", leave, true);
      document.removeEventListener("astro:before-preparation", beforeSwap);
      document.documentElement.classList.remove("writing-focus");
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("writing-focus", focus);
  }, [focus]);
  const wordCount = post.body.trim() ? post.body.trim().split(/\s+/).length : 0;
  const running = job.state === "running";
  const liveUrl = post.slug ? `${SITE}/writing/${post.slug}` : SITE;
  return (
    <section class="writing-desk" aria-label="Writing desk" data-stage-exclude>
      <header class="desk-top">
        <a href="/writing?edit=1">
          ← Your pieces
        </a>
        <span class="desk-eyebrow">JUST YOU AND THE PAGE</span>
        <div class="desk-tools">
          <MusicExplorer
            items={music}
            onChoose={() => editor.current?.focus({ preventScroll: true })}
          />
          <button
            type="button"
            onClick={() => setFocus(!focus)}
            aria-pressed={focus}
          >
            {focus ? "Show navigation" : "Hide navigation"}
          </button>
        </div>
      </header>
      <div class="desk-sheet">
        <p class="desk-guidance">
          Give it a title if you like, then write below. Everything saves
          automatically.
        </p>
        <div class="desk-meta">
          <span class="desk-state" role="status" aria-live="polite">
            {status}
          </span>
          <span>
            {wordCount} {wordCount === 1 ? "word" : "words"}
          </span>
        </div>
        {error && (
          <div class="desk-error" role="alert">
            {error}{" "}
            <button type="button" onClick={() => void save()}>
              Try saving
            </button>{" "}
            <button type="button" onClick={() => download()}>
              Download my text
            </button>
          </div>
        )}
        {!recoveryAvailable.current && (
          <p role="alert">
            Browser recovery is unavailable. Keep this page open until “Saved on
            your Mac” appears.
          </p>
        )}
        <div class="desk-actions">
          <div class="desk-format" role="toolbar" aria-label="Text formatting">
            <button
              type="button"
              disabled={!ready}
              title="Bold"
              onClick={() => format("**", "**")}
            >
              <b>B</b>
            </button>
            <button
              type="button"
              disabled={!ready}
              title="Italic"
              onClick={() => format("*", "*")}
            >
              <i>I</i>
            </button>
            <button
              type="button"
              disabled={!ready}
              title="Heading"
              onClick={() => format("\n## ")}
            >
              Heading
            </button>
            <button
              type="button"
              disabled={!ready}
              title="Quote"
              onClick={() => format("\n> ")}
            >
              Quote
            </button>
            <button
              type="button"
              disabled={!ready}
              title="Link"
              onClick={() => format("[", "](https://)")}
            >
              Link
            </button>
          </div>
          <button
            type="button"
            disabled={!ready}
            title="Opens the piece in the site's own article page, in a new tab"
            onClick={() => void openPreview()}
          >
            Preview on the site
          </button>
        </div>
        <>
            <input
              class="desk-title"
              readOnly={leaving}
              aria-label="Title"
              placeholder="Title"
              value={post.title}
              disabled={!ready}
              onInput={(e) => update({ title: e.currentTarget.value })}
            />
            <textarea
              ref={editor}
              class="desk-body"
              aria-label="Your writing"
              placeholder="Start anywhere. You can find the beginning later."
              value={post.body}
              disabled={!ready}
              spellcheck
              readOnly={leaving}
              onInput={(e) => update({ body: e.currentTarget.value })}
              onKeyDown={(e) => {
                if (
                  (e.metaKey || e.ctrlKey) &&
                  ["b", "i"].includes(e.key.toLowerCase())
                ) {
                  e.preventDefault();
                  format(
                    e.key.toLowerCase() === "b" ? "**" : "*",
                    e.key.toLowerCase() === "b" ? "**" : "*",
                  );
                }
              }}
            />
        </>
        {notice && (
          <p class="desk-notice" role="status">
            {notice}
          </p>
        )}
        {(running || job.state === "failed" || (job.state === "done" && !!post.title && !!job.reason?.endsWith(post.title))) && (
          <div class={`desk-job is-${job.state}`} role="status" aria-live="polite">
            {running && (
              <>
                <strong>Publishing…</strong> {job.step}. This usually takes a
                few minutes; you can keep writing.
              </>
            )}
            {job.state === "done" && (
              <>
                <strong>Done.</strong>{" "}
                {post.published ? (
                  <a href={liveUrl} target="_blank" rel="noopener">
                    Open it on me.rdelune.dev ↗
                  </a>
                ) : (
                  "It is no longer on the live site."
                )}
              </>
            )}
            {job.state === "failed" && (
              <>
                <strong>Not published.</strong> {job.error}{" "}
                <button type="button" class="desk-link-button" onClick={() => void publishAction("update-live")}>
                  Try again
                </button>
              </>
            )}
            {job.commit && (
              <span class="desk-job-detail">
                Site code from your last commit ({job.commit}
                {job.subject ? ` · ${job.subject}` : ""}).
                {job.uncommitted ? ` ${job.uncommitted} uncommitted changes are not included.` : ""}
              </span>
            )}
          </div>
        )}
        <footer class="desk-bottom">
          <div class="desk-publish">
            <span class={`desk-pill${post.published ? " is-ready" : ""}`}>
              {!post.published
                ? "Private draft"
                : liveState === "changed"
                  ? "Published · changes not live yet"
                  : liveState === "not-live"
                    ? "Published · not live yet"
                    : "Published"}
            </span>
            {!post.published ? (
              <button
                type="button"
                class="desk-primary"
                disabled={!ready || leaving || running}
                onClick={() => void publishAction("publish")}
              >
                Publish
              </button>
            ) : (
              <>
                {(liveState === "changed" || liveState === "not-live") && (
                  <button
                    type="button"
                    class="desk-primary"
                    disabled={!ready || leaving || running}
                    onClick={() => void publishAction("update-live")}
                  >
                    Update live site
                  </button>
                )}
                <button
                  type="button"
                  class="desk-link-button"
                  disabled={!ready || leaving || running}
                  onClick={() => void publishAction("unpublish")}
                >
                  Unpublish
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            disabled={!ready || leaving}
            onClick={() => void finishWriting()}
          >
            {leaving ? "Saving…" : "Done for now"}
          </button>
        </footer>
        <details class="desk-details">
          <summary>More options</summary>
          <div class="desk-fields">
            <label>
              Description
              <textarea
                placeholder="Optional. If empty, the first sentence is used."
                value={post.description}
                disabled={!ready}
                onInput={(e) => update({ description: e.currentTarget.value })}
              />
            </label>
            <label>
              Date
              <input
                type="date"
                value={post.date}
                disabled={!ready}
                onInput={(e) => update({ date: e.currentTarget.value })}
              />
            </label>
            <label>
              Tags, separated by commas
              <input
                value={post.tags.join(", ")}
                disabled={!ready}
                onChange={(e) =>
                  update({
                    tags: e.currentTarget.value
                      .split(",")
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
              />
            </label>
            <label>
              Web address
              <span class="desk-address">
                <span aria-hidden="true">/writing/</span>
                <input
                  value={post.slug?.startsWith("draft-") ? "" : post.slug || ""}
                  placeholder="follows-the-title"
                  disabled={!ready}
                  spellcheck={false}
                  onChange={(e) => {
                    const slug = slugify(e.currentTarget.value);
                    if (slug) update({ slug });
                  }}
                />
              </span>
            </label>
          </div>
          <p>
            Drafts are kept privately on this Mac, outside the public code
            repository, and never appear on the site. Publish moves a piece into
            the site and puts it live. It needs a title and no placeholder text;
            if the description is empty, the first sentence is used.
          </p>
          {post.id?.endsWith(".mdx") && (
            <p>
              This is an MDX article. Its component code is preserved as text;
              this preview shows Markdown only.
            </p>
          )}
          <div class="desk-recovery">
            <button type="button" disabled={!ready} onClick={() => void save()}>
              Save now
            </button>
            <button type="button" onClick={() => download()}>
              Download a copy
            </button>
            <button
              type="button"
              disabled={!post.id}
              onClick={async () => {
                try {
                  setVersions(
                    await api(`history?id=${encodeURIComponent(post.id!)}`),
                  );
                  setShowHistory(true);
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Previous versions
            </button>
            {post.id && !post.published &&
              (confirmRemove ? (
                <span class="desk-remove">
                  Remove “{post.title || "Untitled"}”?{" "}
                  <button type="button" onClick={() => void removePiece()}>
                    Yes, remove it
                  </button>{" "}
                  <button type="button" onClick={() => setConfirmRemove(false)}>
                    Keep it
                  </button>
                </span>
              ) : (
                <button type="button" onClick={() => setConfirmRemove(true)}>
                  Remove this piece
                </button>
              ))}
          </div>
          {confirmRemove && (
            <p>
              A copy is kept in .writing-desk/removed on your Mac, so it can be
              restored by moving it back to src/content/posts.
            </p>
          )}
          {showHistory && (
            <div class="desk-history">
              {versions.length ? (
                versions.map((version) => (
                  <button
                    type="button"
                    key={version.name}
                    onClick={async () => {
                      try {
                        const value = await api(
                          `version?id=${encodeURIComponent(post.id!)}&name=${encodeURIComponent(version.name)}`,
                        );
                        download(value.text, `previous-${post.id}`);
                      } catch (e) {
                        setError((e as Error).message);
                      }
                    }}
                  >
                    Download {new Date(version.date).toLocaleString()}
                  </button>
                ))
              ) : (
                <p>Previous versions appear after you edit a saved piece.</p>
              )}
            </div>
          )}
        </details>
      </div>
    </section>
  );
}
