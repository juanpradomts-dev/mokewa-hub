// Movimiento de toda la web: una sola decisión y un solo tipo de bucle.
//
// Tres niveles (atributo data-mov en <html>, lo fija Base.astro antes de pintar):
//   "si"     todo.
//   "suave"  el sistema pide reducir animaciones: queda lo que mueve la persona (bajar, cursor, tocar),
//            los fundidos y el balanceo leve de la moneda; se quita lo grande que arranca solo.
//   "no"     la persona pulsó «Quitar animaciones» en el pie: nada se mueve.
//
// En código nuevo: `responde()` para lo que mueve la persona y `arrancaSolo()` para lo automático.
// En CSS: html:not([data-mov="no"]) y html[data-mov="si"], respectivamente.

// Se incrusta como texto en Base.astro: no puede usar nada de fuera de la función.
export function nivelInicial(pedido, guardado, sistemaReduce) {
  for (const v of [pedido, guardado]) if (v === "si" || v === "no") return v;
  return sistemaReduce ? "suave" : "si";
}

const nivel = () => document.documentElement.dataset.mov ?? "si";
export const responde = () => nivel() !== "no";
export const arrancaSolo = () => nivel() === "si";

export const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

const CUADRO = 1000 / 60;

// Acerca `actual` a `meta` según el tiempo (ms), no según los cuadros: se siente igual en una laptop
// lenta y en una pantalla de 120 Hz. `tau`: cuanto más alto, más suave. Al llegar devuelve la meta exacta.
export function acercar(actual, meta, dt, tau, tolerancia = 0.0005) {
  const d = meta - actual;
  return Math.abs(d) <= tolerancia ? meta : actual + d * (1 - Math.exp(-dt / tau));
}

// Para resortes: reparte el tiempo en trozos de un cuadro (1/60 s) o menos. fn recibe la fracción de cuadro.
export function enTrozos(dt, fn) {
  const cuadros = dt / CUADRO;
  const n = Math.max(1, Math.ceil(cuadros));
  for (let i = 0; i < n; i++) fn(cuadros / n);
}

// Bucle que solo gasta mientras algo se mueve. `paso(dt)` devuelve true si falta camino.
// Devuelve la función que lo despierta (se puede llamar cuantas veces se quiera).
export function crearBucle(paso) {
  let antes = 0;
  let vivo = false;
  const cuadro = (ahora) => {
    const dt = antes ? limitar(ahora - antes, 1, 250) : CUADRO;
    antes = ahora;
    if (paso(dt)) requestAnimationFrame(cuadro);
    else {
      vivo = false;
      antes = 0;
    }
  };
  return () => {
    if (vivo) return;
    vivo = true;
    requestAnimationFrame(cuadro);
  };
}
