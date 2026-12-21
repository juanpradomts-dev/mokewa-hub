// Reglas de movimiento de la web (src/lib/movimiento.js) y registro de escenas 3D.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { acercar, enTrozos, nivelInicial } from "../src/lib/movimiento.js";
import { pasoActual } from "../src/lib/escenas3d.js";

test("«reducir animaciones» del sistema no apaga lo que mueve la persona; el botón del pie sí", () => {
  assert.equal(nivelInicial(null, null, true), "suave");
  assert.equal(nivelInicial(null, null, false), "si");
  assert.equal(nivelInicial(null, "no", false), "no");
  assert.equal(nivelInicial("si", "no", true), "si");
  assert.equal(nivelInicial("cualquiera", "raro", true), "suave");
});

test("el movimiento tarda lo mismo a 15, 60 y 120 cuadros por segundo", () => {
  const tras = (fps) => {
    let v = 0;
    for (let t = 0; t < fps * 0.4; t++) v = acercar(v, 1, 1000 / fps, 130);
    return v;
  };
  assert.ok(Math.abs(tras(15) - tras(60)) < 0.01 && Math.abs(tras(120) - tras(60)) < 0.01);
  assert.equal(acercar(0.9999, 1, 16, 130), 1);
  let suma = 0;
  enTrozos(100, (h) => { assert.ok(h <= 1); suma += h; });
  assert.ok(Math.abs(suma - 6) < 1e-9);
});

test("cada paso se enciende en su tramo", () => {
  assert.deepEqual([0, 0.31, 0.32, 0.66, 0.7, 1].map((a) => pasoActual([0, 0.32, 0.665], a)), [0, 0, 1, 1, 2, 2]);
});

test("la preferencia de movimiento se consulta en un solo lugar y cada escena de las páginas existe", () => {
  const archivos = readdirSync("src", { recursive: true }).map((f) => `src/${String(f).replaceAll("\\", "/")}`).filter((f) => /\.(astro|js|ts|css)$/.test(f));
  const permitidos = new Set(["src/lib/movimiento.js", "src/layouts/Base.astro"]);
  const registro = readFileSync("src/lib/escenas3d.js", "utf8");
  for (const f of archivos) {
    const s = readFileSync(f, "utf8");
    if (!permitidos.has(f)) assert.ok(!/dataset\.mov|prefers-reduced-motion/.test(s), `${f}: usar src/lib/movimiento.js`);
    for (const [, n] of f.endsWith(".astro") ? s.matchAll(/data-escena3d="([^"]+)"/g) : []) {
      assert.ok(registro.includes(`"${n}"`), `escena sin registrar: ${n}`);
      assert.ok(existsSync(`src/lib/escenas/${n}.js`));
    }
  }
});
