/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  /** Preferred: Dashboard → Settings → API Keys → publishable */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  /** Legacy JWT anon key (still supported) */
  readonly VITE_SUPABASE_ANON_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}