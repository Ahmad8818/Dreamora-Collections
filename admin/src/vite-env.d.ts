/// <reference types="vite/client" />

// Typed access to this app's environment variables via `import.meta.env`.
// Extend this interface (not the code) when a new VITE_* var is introduced.
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
