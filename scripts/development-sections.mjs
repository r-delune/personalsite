// Keep these source pages available locally, but out of every static build.
// To publish a section later, move its routes back into src/pages and update
// the navigation, feed policy and publication checks together.
import { worksheetRedirect } from '../src/lab/dev-navigation.mjs';

export function developmentSections() {
  return {
    name: "personal-site-development-sections",
    hooks: {
      "astro:config:setup": ({ command, injectRoute }) => {
        if (command !== "dev") return;
        injectRoute({ pattern: "/writing", entrypoint: "./src/lab/writing/index.astro" });
        injectRoute({ pattern: "/writing/[slug]", entrypoint: "./src/lab/writing/[slug].astro" });
      },
      "astro:server:setup": ({ server }) => {
        server.middlewares.use((req, res, next) => {
          const target = worksheetRedirect(new URL(req.url || '/', 'http://dev.local'));
          if (!target) return next();
          res.statusCode = 302;
          res.setHeader('Location', target);
          res.setHeader('Cache-Control', 'no-store');
          res.end();
        });
      },
    },
  };
}
