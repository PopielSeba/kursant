
/// <reference types="vite/client" />

declare global {
  const __BASE_PATH__: string;
  const __IS_PREVIEW__: boolean;
}

interface ImportMetaEnv {
  readonly VITE_PUBLIC_SUPABASE_URL: string;
  readonly VITE_PUBLIC_SUPABASE_ANON_KEY: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
