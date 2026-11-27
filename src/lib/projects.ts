import { getCollection, type CollectionEntry } from "astro:content";

export type Project = CollectionEntry<"projects">;

// Projects in display order. External ones (MyUSE, CommPAL) link out and get no page.
export async function projectList() {
  const all = (await getCollection("projects"))
    .filter((p) => !p.data.draft)
    .sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
  return {
    now: all.filter((p) => p.data.group === "now"),
    professional: all.filter((p) => p.data.group === "professional"),
    running: all.filter((p) => p.data.group === "running"),
    before: all.filter((p) => p.data.group === "before"),
    pages: all.filter((p) => !p.data.external),
  };
}
