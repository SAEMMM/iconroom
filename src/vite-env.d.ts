/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ICONROOM_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
