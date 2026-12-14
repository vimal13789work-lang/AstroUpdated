// Cloudflare Workers entry point.
// Static files (dist/) are served directly by Cloudflare; only /api/* reaches this Worker.
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import { createApiApp, type KvLike } from '../server/app.ts';

// AI_CACHE = KV namespace (see wrangler.jsonc). If it is missing, the app still works with memory-only cache.
const kv = ((env as Record<string, unknown>).AI_CACHE as KvLike | undefined) ?? null;

const app = createApiApp({ diskCache: false, kv });
app.listen(3000);

export default httpServerHandler({ port: 3000 });
