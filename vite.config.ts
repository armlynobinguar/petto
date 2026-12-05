import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Dev routes for the edge functions, matching the rewrites in vercel.json. */
const DEV_ROUTES: { prefix: string; match: RegExp; file: (m: RegExpExecArray) => string }[] = [
  { prefix: '/api/pet', match: /^\/([^/?]+)(\/image\.svg)?\/?(?:\?.*)?$/, file: (m) => (m[2] ? '/api/pet-image.ts' : '/api/pet.ts') },
  { prefix: '/api/share', match: /^\/([^/?]+)\/card\.png\/?(?:\?.*)?$/, file: () => '/api/share-image.ts' },
  { prefix: '/s', match: /^\/([^/?]+)\/?(?:\?.*)?$/, file: () => '/api/share.ts' },
];

/**
 * Serves the pet NFT and share endpoints (`api/pet*.ts`, `api/share*.ts`)
 * from the dev server with the same routes as vercel.json, so metadata,
 * card images and share pages work locally. The key is read from .env on
 * the server and never bundled.
 */
function petApi(env: Record<string, string>): Plugin {
  return {
    name: 'petto-pet-api',
    configureServer(server) {
      for (const k of ['COINGECKO_API_KEY', 'COINGECKO_PLAN']) if (env[k] && !process.env[k]) process.env[k] = env[k];
      for (const route of DEV_ROUTES) {
        server.middlewares.use(route.prefix, async (req, res, next) => {
          const m = route.match.exec(req.url ?? '');
          if (!m) return next();
          try {
            const file = route.file(m);
            const mod = (await server.ssrLoadModule(file)) as { default: (r: Request) => Promise<Response> };
            const origin = `http://${req.headers.host ?? 'localhost'}`;
            const out = await mod.default(new Request(`${origin}${file.replace('.ts', '')}?mint=${encodeURIComponent(m[1])}`, { method: req.method }));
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
