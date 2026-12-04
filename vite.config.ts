import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Serves the pet NFT endpoints (`api/pet.ts`, `api/pet-image.ts`) from the dev
 * server with the same routes as vercel.json, so metadata and card images work
 * locally. The key is read from .env on the server and never bundled.
 */
function petApi(env: Record<string, string>): Plugin {
  return {
    name: 'petto-pet-api',
    configureServer(server) {
      for (const k of ['COINGECKO_API_KEY', 'COINGECKO_PLAN']) if (env[k] && !process.env[k]) process.env[k] = env[k];
      server.middlewares.use('/api/pet', async (req, res, next) => {
        const m = /^\/([^/?]+)(\/image\.svg)?\/?(?:\?.*)?$/.exec(req.url ?? '');
        if (!m) return next();
        try {
          const file = m[2] ? '/api/pet-image.ts' : '/api/pet.ts';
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
