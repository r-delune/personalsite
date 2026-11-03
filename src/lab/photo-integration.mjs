import { createReadStream, existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { join } from 'node:path';
const directory = '.photo-pipeline';
const read = (name) => {
  const file = join(directory, `${name}.json`);
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : [];
};
export function photoReview() {
  return { name: 'photo-review', hooks: {
    'astro:config:setup': ({ command, injectRoute }) => {
      if (command === 'dev') injectRoute({ pattern: '/photo-review', entrypoint: './src/lab/photo-review.astro' });
    },
    'astro:server:setup': ({ server }) => {
      server.middlewares.use(async (req, res, next) => {
        const path = new URL(req.url || '/', 'http://localhost').pathname;
        if (!path.startsWith('/__photos/')) return next();
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        const json = (value) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); };
        try {
          if (path === '/__photos/review' && req.method === 'GET') return json({ photos: read('photos'), suggestions: read('suggestions') });
          const image = path.match(/^\/__photos\/image\/([a-f0-9]{24})\.webp$/);
          if (image && req.method === 'GET') {
            if (!read('photos').some(p => p.id === image[1])) { res.statusCode = 404; return res.end(); }
            const file = join(directory, 'web', `${image[1]}.webp`);
            if (!existsSync(file)) { res.statusCode = 404; return res.end(); }
            res.setHeader('Content-Type', 'image/webp');
            return createReadStream(file).on('error', () => res.destroy()).pipe(res);
          }
          if (path === '/__photos/decision' && req.method === 'POST') {
            // JSON plus exact same-origin check prevents cross-site writes to the local server.
            if (req.headers.origin !== `http://${req.headers.host}` || req.headers['content-type'] !== 'application/json') {
              res.statusCode = 403; return res.end('Same-origin JSON required');
            }
            let body = '';
            for await (const chunk of req) { body += chunk; if (body.length > 4096) { res.statusCode = 413; return res.end(); } }
            const { trackId, photoId, status } = JSON.parse(body);
            if (!['approved', 'rejected', 'pending'].includes(status)) { res.statusCode = 422; return res.end(); }
            const suggestions = read('suggestions');
            const suggestion = suggestions.find(s => s.trackId === trackId && s.photoId === photoId);
            if (!suggestion) { res.statusCode = 409; return res.end('Suggestion changed; reload the page.'); }
            suggestion.status = status;
            const file = join(directory, 'suggestions.json');
            writeFileSync(`${file}.tmp`, JSON.stringify(suggestions, null, 2) + '\n');
            renameSync(`${file}.tmp`, file);
            return json({ ok: true });
          }
          res.statusCode = 404; res.end();
        } catch { res.statusCode = 500; res.end('Photo review failed. Check local pipeline files.'); }
      });
    },
  }};
}
