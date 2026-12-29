/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_APP_TARGET?: 'public' | 'admin' | 'all' | string;
  readonly VITE_PUBLIC_SITE_URL?: string;
  readonly VITE_ADMIN_ALLOWED_HOSTS?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module '@app-entry' {
  import type React from 'react';
  const App: React.FC;
  export default App;
}
