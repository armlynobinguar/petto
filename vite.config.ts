import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  // Non-VITE_ variables stay on the dev server and are never bundled.
  const env = loadEnv(mode, process.cwd(), '');
  const plan = env.COINGECKO_PLAN === 'demo' ? 'demo' : 'pro';
  const target = plan === 'demo' ? 'https://api.coingecko.com' : 'https://pro-api.coingecko.com';
  const keyHeader = plan === 'demo' ? 'x-cg-demo-api-key' : 'x-cg-pro-api-key';

  return {
    plugins: [react()],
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
