declare module 'cloudflare:node' {
  export function httpServerHandler(options: { port: number } | unknown): ExportedHandler;
  // Minimal shape; full types come from `npx wrangler types` if needed.
  type ExportedHandler = { fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> };
}

declare module 'cloudflare:workers' {
  export class DurableObject<E = unknown> {
    constructor(ctx: DurableObjectState, env: E);
    protected ctx: DurableObjectState;
    protected env: E;
  }
  export const env: unknown;
}

/** Durable Object के वे हिस्से जो worker/push.ts में काम आते हैं */
interface DurableObjectState {
  blockConcurrencyWhile<T>(run: () => Promise<T>): Promise<T>;
  storage: {
    get<T>(key: string): Promise<T | undefined>;
    put(key: string, value: unknown): Promise<void>;
    put(entries: Record<string, unknown>): Promise<void>;
    deleteAll(): Promise<void>;
    setAlarm(at: number): Promise<void>;
    deleteAlarm(): Promise<void>;
  };
}
interface DurableObjectNamespace<T> { idFromName(name: string): { toString(): string }; get(id: unknown): T }
interface ExecutionContext { waitUntil(p: Promise<unknown>): void }
