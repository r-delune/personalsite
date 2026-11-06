// Keep these source pages available locally, but out of every static build.
// To publish a section later, move its routes back into src/pages and update
// the navigation, feed policy and publication checks together.
export function developmentSections() {
  return {
    name: "personal-site-development-sections",
    hooks: {
      "astro:config:setup": ({ command, injectRoute }) => {
        if (command !== "dev") return;
        injectRoute({ pattern: "/projects", entrypoint: "./src/lab/projects/index.astro" });
        injectRoute({ pattern: "/writing", entrypoint: "./src/lab/writing/index.astro" });
        injectRoute({ pattern: "/writing/[slug]", entrypoint: "./src/lab/writing/[slug].astro" });
      },
    },
  };
}
