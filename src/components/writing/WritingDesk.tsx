import { useEffect, useRef, useState } from "preact/hooks";
import "./writing-desk.css";
import MusicExplorer, { type WritingMusic } from "./MusicExplorer";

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
};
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
  const [preview, setPreview] = useState(false);
  const [html, setHtml] = useState("");
  const [versions, setVersions] = useState<{ name: string; date: string }[]>(
    [],
  );
  const [showHistory, setShowHistory] = useState(false);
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
        ["title", "description", "body", "date", "tags", "draft"] as const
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
            slug: saved.slug,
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
    location.assign(href);
  }
  function update(changes: Partial<Post>) {
    const next = { ...current.current, ...changes };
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
  async function togglePreview() {
    if (preview) {
      setPreview(false);
      return;
    }
    try {
      setHtml((await api("preview", { body: current.current.body })).html);
      setPreview(true);
    } catch (e) {
      setError((e as Error).message);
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
      const link = (event.target as Element).closest("a[href]");
      if (
        !link ||
        link.hasAttribute("download") ||
        (!dirty.current && !saving.current)
      )
        return;
      // Save and follow the original link in one click.
      event.preventDefault();
      event.stopPropagation();
      void finishWriting((link as HTMLAnchorElement).href);
    };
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
      document.documentElement.classList.remove("writing-focus");
    };
  }, []);
  useEffect(() => {
    document.documentElement.classList.toggle("writing-focus", focus);
  }, [focus]);
  const wordCount = post.body.trim() ? post.body.trim().split(/\s+/).length : 0;
  const previewDocument = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https: data:;"><style>body{color:#e7e4df;background:#151719;font:19px/1.85 Georgia,serif;margin:0;padding:24px 8px;overflow-wrap:anywhere}h1,h2,h3{line-height:1.3}h1{font-size:38px}a{color:#bed3b5}blockquote{border-left:2px solid #87987e;margin-left:0;padding-left:24px;color:#b9b9b3}pre{overflow:auto;font-size:14px}img{max-width:100%}</style></head><body><h1>${escape(post.title || "Untitled")}</h1>${html}</body></html>`;
  return (
    <section class="writing-desk" aria-label="Writing desk" data-stage-exclude>
      <header class="desk-top">
        <a href="/writing?edit=1" data-astro-reload>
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
              disabled={!ready || preview}
              title="Bold"
              onClick={() => format("**", "**")}
            >
              <b>B</b>
            </button>
            <button
              type="button"
              disabled={!ready || preview}
              title="Italic"
              onClick={() => format("*", "*")}
            >
              <i>I</i>
            </button>
            <button
              type="button"
              disabled={!ready || preview}
              title="Heading"
              onClick={() => format("\n## ")}
            >
              Heading
            </button>
            <button
              type="button"
              disabled={!ready || preview}
              title="Quote"
              onClick={() => format("\n> ")}
            >
              Quote
            </button>
            <button
              type="button"
              disabled={!ready || preview}
              title="Link"
              onClick={() => format("[", "](https://)")}
            >
              Link
            </button>
          </div>
          <button
            type="button"
            disabled={!ready}
            aria-pressed={preview}
            onClick={() => void togglePreview()}
          >
            {preview ? "Keep writing" : "Preview"}
          </button>
        </div>
        {preview ? (
          <iframe
            class="desk-preview"
            title="Article preview"
            sandbox=""
            srcDoc={previewDocument}
          />
        ) : (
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
        )}
        <footer class="desk-bottom">
          <span>Saved here, just for you.</span>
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
            <label class="desk-check">
              <input
                type="checkbox"
                checked={post.draft}
                disabled={!ready}
                onChange={(e) => update({ draft: e.currentTarget.checked })}
              />
              Keep as a draft
            </label>
          </div>
          <p>
            Saved to your article files on this Mac. Writing is not currently
            published on the live site. Formatting uses simple text marks;
            Preview shows the result.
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
          </div>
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
