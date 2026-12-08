import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { registerHooks } from 'node:module';

// The dev server runs functions under Node, and web3.js's browser build (which server code imports,
// see src/lib/web3.ts) imports jayson's browser client by its folder, which Node's ESM loader
// refuses. Point that one import at the folder's index so the fan wall and /api/season run locally.
// Vercel bundles functions, so this only matters here.
registerHooks({
  resolve: (specifier, context, next) => next(specifier === 'jayson/lib/client/browser' ? 'jayson/lib/client/browser/index.js' : specifier, context),
});

/** Dev routes for the edge functions, matching the rewrites in vercel.json. */
const DEV_ROUTES: { prefix: string; match: RegExp; file: (m: RegExpExecArray) => string }[] = [
  { prefix: '/api/pet', match: /^\/([^/?]+)\/fans\/?(?:\?.*)?$/, file: () => '/api/fans.ts' },
  { prefix: '/api/pet', match: /^\/([^/?]+)(\/image\.svg)?\/?(?:\?.*)?$/, file: (m) => (m[2] ? '/api/pet-image.ts' : '/api/pet.ts') },
  { prefix: '/api/share', match: /^\/([^/?]+)\/card\.png\/?(?:\?.*)?$/, file: () => '/api/share-image.ts' },
  { prefix: '/api/actions/pet', match: /^\/([^/?]+)\/?(?:\?.*)?$/, file: () => '/api/action.ts' },
  { prefix: '/s', match: /^\/([^/?]+)\/?(?:\?.*)?$/, file: () => '/api/share.ts' },
  { prefix: '/api/rpc', match: /^\/?()(?:\?.*)?$/, file: () => '/api/rpc.ts' },
  { prefix: '/api/season', match: /^\/?()(?:\?.*)?$/, file: () => '/api/season.ts' },
];

type Handler = (r: Request) => Promise<Response> | Response;

/**
 * Serves the edge and Node functions under `api/` from the dev server with
 * the same routes as vercel.json, so metadata, card images, share pages and
 * pet Blinks work locally. A function answers through its default export or,
 * like Vercel's Node functions, one export per HTTP method. Query strings and
 * request bodies pass through. Server-only keys are read from .env and never
 * bundled.
 */
function petApi(env: Record<string, string>): Plugin {
  return {
    name: 'petto-pet-api',
    configureServer(server) {
      for (const k of ['COINGECKO_API_KEY', 'COINGECKO_PLAN', 'PETTO_TIP_JAR', 'SOLANA_DEVNET_RPC', 'SOLANA_RPC'])
        if (env[k] && !process.env[k]) process.env[k] = env[k];
      for (const route of DEV_ROUTES) {
        server.middlewares.use(route.prefix, async (req, res, next) => {
          const m = route.match.exec(req.url ?? '');
          if (!m) return next();
          try {
            const file = route.file(m);
            const mod = (await server.ssrLoadModule(file)) as Record<string, Handler | undefined>;
            const method = req.method ?? 'GET';
            const handler = mod[method] ?? mod.default;
            if (!handler) {
              res.statusCode = 405;
              return res.end();
            }
            const origin = `http://${req.headers.host ?? 'localhost'}`;
            const query = new URLSearchParams((req.url ?? '').split('?')[1] ?? '');
            if (m[1]) query.set('mint', m[1]);
            const body = method === 'GET' || method === 'HEAD' ? undefined : new Uint8Array(await readBody(req));
            const headers = { 'content-type': String(req.headers['content-type'] ?? '') };
            const out = await handler(new Request(`${origin}${file.replace('.ts', '')}?${query.toString()}`, { method, body, headers }));
            res.statusCode = out.status;
            out.headers.forEach((v, k) => res.setHeader(k, v));
            res.end(Buffer.from(await out.arrayBuffer()));
          } catch (e) {
            next(e);
          }
        });
      }
    },
  };
}

function readBody(req: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

export default defineConfig(({ mode }) => {
  // Non-VITE_ variables stay on the dev server and are never bundled.
  const env = loadEnv(mode, process.cwd(), '');
  const plan = env.COINGECKO_PLAN === 'demo' ? 'demo' : 'pro';
  const target = plan === 'demo' ? 'https://api.coingecko.com' : 'https://pro-api.coingecko.com';
  const keyHeader = plan === 'demo' ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key';

  return {
    plugins: [react(), petApi(env)],
    build: {
      rolldownOptions: {
        output: {
          // Long-lived vendor chunks: app deploys don't bust the cached Solana/React code.
          codeSplitting: {
            groups: [
              { name: 'solana', test: /node_modules[\\/](@solana|@wallet-standard|bn\.js|bs58|buffer|borsh|superstruct|rpc-websockets|@noble)/ },
              { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            ],
          },
        },
      },
    },
    server: {
      proxy: {
        '/api/cg': {
          target,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api\/cg/, '/api/v3'),
          headers: env.COINGECKO_API_KEY ? { [keyHeader]: env.COINGECKO_API_KEY } : {},
        },
      },
    },
  };
});
