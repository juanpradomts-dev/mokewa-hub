// Escenas 3D que avanzan con el scroll. Para sumar una:
//   1. crear src/lib/escenas/<nombre>.js con `export async function crear(lienzo, recursos)`, que
//      devuelve { dibujar(avance, giro) } (avance de 0 a 1; giro en radianes);
//   2. añadirla a ESCENAS;
//   3. en la página: [data-escena3d="<nombre>"][data-recursos] con .recorrido-fijo, un <canvas>, una
//      imagen .respaldo y, si hay pasos, elementos con [data-desde="0…1"].
// three.js y los modelos se descargan solo cuando la persona se acerca. Cada escena es independiente.
import { acercar, crearBucle, limitar } from "./movimiento.js";

const ESCENAS = {
  "peon-corona": () => import("./escenas/peon-corona.js"),
};

// Qué paso toca con un avance dado (−1 si todavía ninguno).
export const pasoActual = (desdes, avance) => desdes.findLastIndex((d) => avance >= d);

export function iniciarEscenas() {
  document.querySelectorAll("[data-escena3d]").forEach(iniciar);
}

function iniciar(caja) {
  const cargar = ESCENAS[caja.dataset.escena3d];
  const fijo = caja.querySelector(".recorrido-fijo");
  const lienzo = caja.querySelector("canvas");
  if (!cargar || !fijo || !lienzo) return;
  const vista = lienzo.parentElement;
  const pasos = [...caja.querySelectorAll("[data-desde]")];
  const desdes = pasos.map((p) => Number(p.dataset.desde));
  let escena = null;
  let visible = false;
  let avance = 0;
  let meta = 0;
  let giro = 0;
  let asomo = 0; // giro leve hacia el cursor
  let arrastre = 0; // giro que deja la persona al arrastrar

  const medir = () => {
    const tope = parseFloat(getComputedStyle(fijo).top) || 0;
    const largo = Math.max(1, caja.offsetHeight - fijo.offsetHeight);
    meta = limitar((tope - caja.getBoundingClientRect().top) / largo, 0, 1);
  };
  const pintar = () => {
    const i = pasoActual(desdes, avance);
    pasos.forEach((p, k) => {
      p.classList.toggle("activa", k === i);
      p.classList.toggle("espera", k !== i);
    });
    if (escena && visible) escena.dibujar(avance, giro);
  };
  const mover = crearBucle((dt) => {
    avance = acercar(avance, meta, dt, 110, 0.0003);
    giro = acercar(giro, asomo + arrastre, dt, 130);
    pintar();
    return avance !== meta || giro !== asomo + arrastre;
  });
  const alCambiar = () => {
    medir();
    mover();
  };
  medir();
  avance = meta; // al cargar a mitad de página, sin recorrido inicial
  pintar();
  addEventListener("scroll", alCambiar, { passive: true });
  new ResizeObserver(alCambiar).observe(document.body);
  addEventListener("resize", alCambiar);

  // Cursor y arrastre, solo con mouse: en celular el dedo sigue bajando la página
  let x0 = null;
  let a0 = 0;
  vista.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = vista.getBoundingClientRect();
    if (x0 !== null) arrastre = a0 + ((e.clientX - x0) / r.width) * Math.PI * 2;
    else asomo = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
    mover();
  });
  vista.addEventListener("pointerleave", () => {
    asomo = 0;
    mover();
  });
  vista.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button) return;
    x0 = e.clientX;
    a0 = arrastre;
    vista.setPointerCapture(e.pointerId);
    vista.classList.add("arrastrando");
  });
  const soltar = () => {
    x0 = null;
    vista.classList.remove("arrastrando");
  };
  vista.addEventListener("pointerup", soltar);
  vista.addEventListener("pointercancel", soltar);

  // Si no hay 3D, o la tarjeta gráfica lo corta a mitad de uso, queda la imagen de respaldo
  const estado = (vivo) => {
    vista.classList.toggle("vivo", vivo);
    vista.classList.toggle("sin-3d", !vivo);
  };
  lienzo.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    estado(false);
  });
  lienzo.addEventListener("webglcontextrestored", () => {
    estado(true);
    mover();
  });

  new IntersectionObserver((es) => {
    visible = es.at(-1).isIntersecting;
    if (visible) mover();
  }).observe(vista);
  new IntersectionObserver(
    async (es, ojo) => {
      if (!es.some((e) => e.isIntersecting)) return;
      ojo.disconnect();
      try {
        escena = await (await cargar()).crear(lienzo, caja.dataset.recursos);
        escena.dibujar(avance, giro);
        estado(true);
        mover();
      } catch (e) {
        estado(false);
        console.warn(`Escena 3D «${caja.dataset.escena3d}» no disponible:`, e.message);
      }
    },
    { rootMargin: "900px 0px" },
  ).observe(caja);
}
