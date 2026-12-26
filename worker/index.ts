// Cloudflare Workers entry point.
// Static files (dist/) are served directly by Cloudflare; only /api/* reaches this Worker.
import { httpServerHandler } from 'cloudflare:node';
import { env } from 'cloudflare:workers';
import { createApiApp, type KvLike } from '../server/app.ts';
import { handlePush } from './push.ts';

export { AlertBox } from './push.ts';

// AI_CACHE = KV namespace (see wrangler.jsonc). If it is missing, the app still works with memory-only cache.
const kv = ((env as Record<string, unknown>).AI_CACHE as KvLike | undefined) ?? null;

const app = createApiApp({ diskCache: false, kv });
app.listen(3000);
const api = httpServerHandler({ port: 3000 });

// फ़ोन की सूचनाएँ Durable Object से चलती हैं, बाकी सब Express से
export default {
  fetch(request: Request, bindings: never, ctx: ExecutionContext) {
    if (new URL(request.url).pathname.startsWith('/api/push/')) return handlePush(request, bindings);
    return api.fetch!(request as never, bindings, ctx);
  },
};
