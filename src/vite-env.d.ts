/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SOLANA_RPC?: string;
  readonly VITE_SOLANA_RPC_FALLBACKS?: string;
  readonly VITE_USE_MOCK?: string;
  readonly VITE_SOLANA_DEVNET_RPC?: string;
  readonly VITE_METADATA_ORIGIN?: string;
  readonly VITE_EXT_CHROME_URL?: string;
  readonly VITE_EXT_EDGE_URL?: string;
  readonly VITE_EXT_FIREFOX_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
