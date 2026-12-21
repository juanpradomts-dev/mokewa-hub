// Piezas de pie sobre «MOKEWA» y caballos que giran (imágenes hechas en Blender, sin three.js).
import { acercar, crearBucle, enTrozos, limitar } from "./movimiento.js";

// Piezas de pie sobre «MOKEWA»: se apartan del cursor como si lo notaran, y los caballos lo miran.
export function iniciarPiezas() {
  const fila = document.querySelector("[data-piezas]");
  const afiche = fila?.closest(".afiche");
  if (!fila || !afiche) return;
  const piezas = [...fila.querySelectorAll(".pieza3d")].map((el) => ({ el, caballo: el.querySelector("[data-vuelta]"), x: 0, y: 0, a: 0, v: 0, h: 0, vh: 0, g: 0 }));
  const medir = () => piezas.forEach((p) => {
    const r = p.el.getBoundingClientRect();
    p.x = r.left + r.width / 2;
    p.y = r.top + scrollY + r.height * 0.5;
    p.r = r.height;
  });
  let mx = null;
  let my = 0;
  const mover = crearBucle((dt) => {
    let sigue = false;
    for (const p of piezas) {
      const dx = mx === null ? 0 : mx - p.x;
      const dy = mx === null ? 9999 : my - p.y;
      const cerca = mx === null ? 0 : Math.exp(-(dx * dx + dy * dy) / (2 * (p.r * 0.75) ** 2));
      const meta = -Math.sign(dx || 1) * cerca * 9; // grados: se inclina hacia el lado contrario
      enTrozos(dt, (h) => {
        p.v = (p.v + (meta - p.a) * 0.09 * h) * 0.8 ** h;
        p.a += p.v * h;
        p.vh = (p.vh + (cerca * 12 - p.h) * 0.1 * h) * 0.76 ** h;
        p.h += p.vh * h;
      });
      p.el.style.setProperty("--a", `${p.a.toFixed(2)}deg`);
      p.el.style.setProperty("--h", `${(-p.h).toFixed(2)}px`);
      if (p.caballo) {
        // El hocico apunta hacia donde está el cursor
        const giro = mx === null ? 0 : limitar(dx / 420, -1, 1);
        p.g = acercar(p.g, giro, dt, 158, 0.01);
        ponerVuelta(p.caballo, p.g);
        if (p.g !== giro) sigue = true;
      }
      if (Math.abs(p.v) > 0.01 || Math.abs(p.vh) > 0.02 || Math.abs(meta - p.a) > 0.05 || Math.abs(cerca * 12 - p.h) > 0.1) sigue = true;
    }
    return sigue;
  });
  afiche.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    mx = e.clientX;
    my = e.clientY + scrollY;
    mover();
  });
  afiche.addEventListener("pointerleave", () => {
    mx = null;
    mover();
  });
  // En celular no hay cursor: al desplazar, las piezas se mecen un poco y los caballos giran.
  let antes = scrollY;
  addEventListener("scroll", () => {
    if (matchMedia("(hover: hover)").matches || scrollY > innerHeight * 1.5) return;
    const d = limitar(scrollY - antes, -40, 40);
    antes = scrollY;
    for (const p of piezas) p.v += d * 0.02;
    mover();
  }, { passive: true });
  addEventListener("resize", medir);
  addEventListener("load", medir);
  document.fonts?.ready.then(medir);
  medir();
}

// t de −1 (mira a la izquierda) a 1 (mira a la derecha). La tira tiene 24 cuadros en fila.
export function ponerVuelta(el, t) {
  const izq = Number(el.dataset.izq ?? 0);
  const der = Number(el.dataset.der ?? 12);
  const n = Math.round(izq + ((t + 1) / 2) * (der - izq));
  const c = ((n % 24) + 24) % 24;
  el.style.backgroundPosition = `${(c / 23) * 100}% 0`;
}

// El caballo de «Intermedio» gira con el avance de la página.
export function iniciarVueltas() {
  const todos = [...document.querySelectorAll("[data-vuelta-scroll]")];
  if (!todos.length) return;
  let pendiente = false;
  const pintar = () => {
    pendiente = false;
    for (const el of todos) {
      const r = el.getBoundingClientRect();
      if (r.bottom < -50 || r.top > innerHeight + 50) continue;
      ponerVuelta(el, limitar(((r.top + r.height / 2) / innerHeight) * 2 - 1, -1, 1));
    }
  };
  addEventListener("scroll", () => {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(pintar);
  }, { passive: true });
  pintar();
}
