import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

type AppTarget = 'public' | 'admin' | 'all';

function resolveAppTarget(mode: string, envTarget?: string): AppTarget {
  const normalizedEnv = (envTarget || '').trim().toLowerCase();
  if (mode === 'public' || normalizedEnv === 'public') return 'public';
  if (mode === 'admin' || normalizedEnv === 'admin') return 'admin';
  return 'all';
}

function targetHtmlPlugin(target: AppTarget): Plugin {
  return {
    name: 'vnvms-target-html',
    transformIndexHtml(html) {
      if (target !== 'admin') {
        return html;
      }
      return html
        .replace(
          /<title>.*?<\/title>/,
          '<title>Administrator Portal | V. Nalini Vidyalaya Matric Hr. Sec. School</title>'
        )
        .replace(
          '</head>',
          '    <meta name="robots" content="noindex, nofollow" />\n  </head>'
        );
    },
  };
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const appTarget = resolveAppTarget(mode, env.VITE_APP_TARGET);
  if (command === 'build' && !env.VITE_API_BASE_URL?.trim()) {
    console.warn(
      `[vite build (${appTarget})] VITE_API_BASE_URL is not set. Set VITE_API_BASE_URL in deployment environment variables.`
    );
  }
  const entryMap: Record<AppTarget, string> = {
    public: fileURLToPath(new URL('./src/apps/PublicApp.tsx', import.meta.url)),
    admin: fileURLToPath(new URL('./src/apps/AdminApp.tsx', import.meta.url)),
    all: fileURLToPath(new URL('./src/App.tsx', import.meta.url)),
  };
  const outDirMap: Record<AppTarget, string> = {
    public: 'dist-public',
    admin: 'dist-admin',
    all: 'dist',
  };

  const rawTarget = (env.VITE_API_BASE_URL || 'http://127.0.0.1:8000').trim().replace(/\/+$/, '');
  const proxyTarget = rawTarget.replace(/^http:\/\/localhost:/i, 'http://127.0.0.1:');

  return {
    plugins: [react(), targetHtmlPlugin(appTarget)],
    resolve: {
      alias: {
        '@app-entry': entryMap[appTarget],
      },
    },
    build: {
      outDir: outDirMap[appTarget],
      emptyOutDir: true,
    },
    server: {
      port: 5173,
      host: true,
      watch: {
        ignored: ['**/public/**', '**/dist/**', '**/dist-public/**', '**/dist-admin/**'],
      },
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/uploads': {
          target: proxyTarget,
          changeOrigin: true,
        },
        '/health': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
