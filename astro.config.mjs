// @ts-check
import { cp } from "node:fs/promises";
import { basename } from "node:path";
import fotos from "./src/data/fotos-club.json" with { type: "json" };
import { defineConfig } from "astro/config";

// SITE y BASE se ajustan al publicar (p. ej. GitHub Pages: BASE=/mokewa-hub).
// OUT_DIR permite construir la copia de demostración dentro de la web oficial (dist/demo).
export default defineConfig({
  site: process.env.SITE ?? "https://juanpradomts-dev.github.io",
  base: process.env.BASE ?? "/",
  outDir: process.env.OUT_DIR ?? "./dist",
  trailingSlash: "ignore",
  build: { format: "directory" },
  // No distribuir por URL directa las imágenes pendientes, tampoco en la demo.
  integrations: [{
    name: "fotos-autorizadas",
    hooks: {
      "astro:config:setup": ({ command, updateConfig }) => {
        if (command === "build") updateConfig({ publicDir: new URL("./.astro/public-vacio/", import.meta.url) });
      },
      "astro:build:done": async ({ dir }) => {
        const autorizadas = new Set([fotos.portada, ...fotos.fotos, ...fotos.aperturas].filter((f) => f.autorizada).map((f) => f.id));
        await cp(new URL("./public/", import.meta.url), dir, {
          recursive: true,
          filter: (ruta) => {
            const nombre = basename(ruta);
            const id = /^club-(.+)-\d+\.webp$/.exec(nombre)?.[1];
            return !nombre.startsWith("club-") || (!!id && autorizadas.has(id));
          },
        });
      },
    },
  }],
  devToolbar: { enabled: false },
});
