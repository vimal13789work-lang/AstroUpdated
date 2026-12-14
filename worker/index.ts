// Cloudflare Workers entry point.
// Static files (dist/) are served directly by Cloudflare; only /api/* reaches this Worker.
import { httpServerHandler } from 'cloudflare:node';
import { createApiApp } from '../server/app.ts';

const app = createApiApp({ diskCache: false });
app.listen(3000);

export default httpServerHandler({ port: 3000 });
