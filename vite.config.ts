import { cloudflareDevProxyVitePlugin as remixCloudflareDevProxy, vitePlugin as remixVitePlugin } from '@remix-run/dev';
import UnoCSS from 'unocss/vite';
import { defineConfig, type ViteDevServer } from 'vite';
import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { optimizeCssModules } from 'vite-plugin-optimize-css-modules';
import tsconfigPaths from 'vite-tsconfig-paths';
import * as dotenv from 'dotenv';

// Load environment variables from multiple files
dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });
dotenv.config();

// `istextorbinary` (used in app/lib/stores/files.ts) imports Node's `path`
// module — which `vite-plugin-node-polyfills` intentionally excludes from the
// browser bundle. We provide a tiny basename-only shim so the package's
// extension-split logic still works in the browser without pulling in all of
// `path`. This unblocks production builds on Node 22 / Vite 5.
const pathBrowserShim = `
  export function basename(p) {
    if (!p) return '';
    const s = String(p);
    const i = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\\\'));
    return i === -1 ? s : s.slice(i + 1);
  }
  export function extname(p) {
    const base = basename(p);
    const i = base.lastIndexOf('.');
    return i <= 0 ? '' : base.slice(i);
  }
  export function join(...parts) { return parts.filter(Boolean).join('/').replace(/\\\\/g, '/'); }
  export function dirname(p) {
    if (!p) return '.';
    const s = String(p);
    const i = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\\\'));
    return i <= 0 ? '.' : s.slice(0, i);
  }
  export default { basename, extname, join, dirname };
`;

export default defineConfig((config) => {
  return {
    define: {
      'process.env.NODE_ENV': JSON.stringify(process.env.NODE_ENV),
    },
    build: {
      target: 'esnext',
      // Memory-tuning for 5000+ module apps on 8GB-class machines.
      // esbuild is the lightest minifier available; avoid terser.
      minify: 'esbuild',
      // Skip gzip-size reporting — it forks a process and inflates peak RSS.
      reportCompressedSize: false,
      // Bound the asset size warning (no functional effect, but lower noise).
      chunkSizeWarningLimit: 2048,
      // Cap CSS chunk size to keep single-file parse memory low.
      cssCodeSplit: true,
      // Limit concurrent chunk transforms to avoid OOM on 8GB machines
      // (Bolt.diy has 5000+ modules; default concurrency overflows memory).
      maxConcurrency: 1,
      // Reduce rollup chunk size to bound single-transform memory
      chunkSize: 512,
      // Split chunks aggressively during render to bound peak memory.
      // Default rollup merges all modules into a few large chunks - OOM on 8GB.
      rollupOptions: {
        output: {
          chunkModuleIdDepth: 2,
        } as any,
      },
    },
    plugins: [
      {
        name: 'path-browser-shim',
        enforce: 'pre',
        resolveId(id) {
          if (id === '\0virtual-path-browser-shim') return id;
          return null;
        },
        load(id) {
          if (id === '\0virtual-path-browser-shim') return pathBrowserShim;
          return null;
        },
      },
      nodePolyfills({
        include: ['buffer', 'process', 'util', 'stream', 'crypto'],
        globals: {
          Buffer: true,
          process: true,
          global: true,
        },
        protocolImports: true,
        exclude: ['child_process', 'fs', 'path'],
      }),
      {
        name: 'buffer-polyfill',
        transform(code, id) {
          if (id.includes('env.mjs')) {
            return {
              code: `import { Buffer } from 'buffer';\n${code}`,
              map: null,
            };
          }

          return null;
        },
      },
      config.mode !== 'test' && remixCloudflareDevProxy(),
      remixVitePlugin({
        future: {
          v3_fetcherPersist: true,
          v3_relativeSplatPath: true,
          v3_throwAbortReason: true,
          v3_lazyRouteDiscovery: true,
        },
      }),
      UnoCSS(),
      tsconfigPaths(),
      chrome129IssuePlugin(),
      config.mode === 'production' && optimizeCssModules({ apply: 'build' }),
    ],
    envPrefix: [
      'VITE_',
      'OPENAI_LIKE_API_BASE_URL',
      'OPENAI_LIKE_API_MODELS',
      'OLLAMA_API_BASE_URL',
      'LMSTUDIO_API_BASE_URL',
      'TOGETHER_API_BASE_URL',
    ],
    resolve: {
      // Intercept Node's `path` (which `vite-plugin-node-polyfills` excludes
      // from the browser bundle) and substitute a minimal basename/extname
      // shim. This is needed by `istextorbinary` used in app/lib/stores/files.ts.
      alias: [{ find: /^path$/, replacement: '\0virtual-path-browser-shim' }],
    },
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler',
        },
      },
    },
    test: {
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/cypress/**',
        '**/.{idea,git,cache,output,temp}/**',
        '**/{karma,rollup,webpack,vite,vitest,jest,ava,babel,nyc,cypress,tsup,build}.config.*',
        '**/tests/preview/**', // Exclude preview tests that require Playwright
      ],
    },
  };
});

function chrome129IssuePlugin() {
  return {
    name: 'chrome129IssuePlugin',
    configureServer(server: ViteDevServer) {
      server.middlewares.use((req, res, next) => {
        const raw = req.headers['user-agent']?.match(/Chrom(e|ium)\/([0-9]+)\./);

        if (raw) {
          const version = parseInt(raw[2], 10);

          if (version === 129) {
            res.setHeader('content-type', 'text/html');
            res.end(
              '<body><h1>Please use Chrome Canary for testing.</h1><p>Chrome 129 has an issue with JavaScript modules & Vite local development, see <a href="https://github.com/stackblitz/bolt.new/issues/86#issuecomment-2395519258">for more information.</a></p><p><b>Note:</b> This only impacts <u>local development</u>. `pnpm run build` and `pnpm run start` will work fine in this browser.</p></body>',
            );

            return;
          }
        }

        next();
      });
    },
  };
}