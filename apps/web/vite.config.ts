import { defineConfig, type UserConfig } from "vite";
import { extname } from "node:path";
import { readFile } from "node:fs/promises";
import { loadCatalog } from "../../packages/catalog-tools/registry.ts";

const mime: Record<string, string> = {
  ".json": "application/json",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".md": "text/plain; charset=utf-8",
};
export default defineConfig(async (): Promise<UserConfig> => {
  const { files } = await loadCatalog();
  const app = JSON.parse(await readFile(new URL("./install/manifest.webmanifest", import.meta.url), "utf8"));
  return {
    base: "./",
    build: { manifest: true, license: { fileName: "THIRD-PARTY-LICENSES.md" } },
    publicDir: "install",
    define: {
      "import.meta.env.VITE_APP_NAME": JSON.stringify(app.name),
      "import.meta.env.VITE_APP_SHORT_NAME": JSON.stringify(app.short_name),
      "import.meta.env.VITE_THEME_COLOR": JSON.stringify(app.theme_color),
    },
    plugins: [
      {
        name: "production-content-policy",
        apply: "build",
        transformIndexHtml() {
          return [
            {
              tag: "meta",
              injectTo: "head-prepend",
              attrs: {
                "http-equiv": "Content-Security-Policy",
                content:
                  "default-src 'self'; script-src 'self' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' blob:; connect-src 'self'; worker-src 'self'; object-src 'none'; frame-src 'self'; base-uri 'none'; form-action 'none'",
              },
            },
          ];
        },
      },
      {
        name: "validated-device-files",
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const path = (req.url ?? "").split("?")[0]!.slice(1);
            const bytes = files.get(path);
            if (!bytes) return next();
            res.setHeader("Content-Type", mime[extname(path)]!);
            res.end(bytes);
          });
        },
        generateBundle() {
          for (const [fileName, source] of files)
            this.emitFile({ type: "asset", fileName, source });
        },
      },
    ],
  };
});
