// «Del peón a la corona» en 3D en vivo: un peón que, al bajar la página, gira y se convierte en dama.
// El scroll fija el avance y un bucle se acerca a él poco a poco (la rueda del mouse, que avanza a
// saltos, se ve continua). El cursor gira un poco la pieza; arrastrando con el mouse se gira del todo.
// three.js se descarga solo cuando la persona se acerca a la sección.
const limitar = (v, a, b) => Math.min(b, Math.max(a, v));

export function iniciarPartida() {
  const caja = document.querySelector("[data-partida]");
  const pegada = caja?.querySelector(".partida-pegada");
  const lienzo = caja?.querySelector("canvas");
  if (!caja || !pegada || !lienzo) return;
  const filas = [...caja.querySelectorAll("[data-desde]")];
  const botones = [...caja.querySelectorAll("[data-ir]")];
  const N = 84;
  let tablero = null;
  let actual = 0, objetivo = 0, giro = 0, giroMeta = 0, arrastre = 0, enMarcha = false, visible = false;

  const recorrido = () => {
    const tope = parseFloat(getComputedStyle(pegada).top) || 0;
    const inicio = caja.getBoundingClientRect().top + scrollY - tope;
    return { inicio, largo: Math.max(1, caja.offsetHeight - pegada.offsetHeight) };
  };
  const medir = () => {
    const { inicio, largo } = recorrido();
    objetivo = limitar((scrollY - inicio) / largo, 0, 1) * N;
  };
  const pasos = () => {
    filas.forEach((tr, i) => {
      const desde = Number(tr.dataset.desde), hasta = Number(filas[i + 1]?.dataset.desde ?? Infinity);
      const activa = actual >= desde && actual < hasta;
      tr.classList.toggle("activa", activa);
      tr.classList.toggle("espera", !activa);
    });
    let ultima = -1;
    botones.forEach((b, i) => { if (actual >= Number(b.dataset.fin) - 1.5) ultima = i; });
    botones.forEach((b, i) => {
      b.classList.toggle("jugada-hecha", i <= ultima);
      if (i === ultima) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
    });
  };
  // El acercamiento depende del tiempo y no de los cuadros: en un equipo lento (pocos cuadros por
  // segundo) la escena llega igual de rápido a su lugar, solo que con menos pasos intermedios.
  let antes = 0;
  function cuadro(ahora) {
    const dt = antes ? Math.min(250, ahora - antes) : 16;
    antes = ahora;
    const k = 1 - Math.exp(-dt / 110);
    const d = objetivo - actual;
    actual = Math.abs(d) < 0.02 ? objetivo : actual + d * k;
    giro += (giroMeta + arrastre - giro) * (1 - Math.exp(-dt / 130));
    const quieto = actual === objetivo && Math.abs(giroMeta + arrastre - giro) < 0.0005;
    if (tablero && visible) tablero.dibujar(actual / N, giro);
    pasos();
    if (quieto) { enMarcha = false; antes = 0; }
    else requestAnimationFrame(cuadro);
  }
  const mover = () => {
    if (enMarcha) return;
    enMarcha = true;
    requestAnimationFrame(cuadro);
  };
  addEventListener("scroll", () => { medir(); mover(); }, { passive: true });
  addEventListener("resize", () => { medir(); mover(); });
  medir();
  actual = objetivo;
  pasos();

  // Cursor: la cámara se asoma un poco hacia donde está. Arrastre con mouse: gira el tablero (±45°).
  const vista = lienzo.parentElement;
  let x0 = null, a0 = 0;
  vista.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = vista.getBoundingClientRect();
    if (x0 !== null) arrastre = a0 + ((e.clientX - x0) / r.width) * Math.PI * 2;
    else giroMeta = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
    mover();
  });
  vista.addEventListener("pointerleave", () => { giroMeta = 0; mover(); });
  vista.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button) return;
    x0 = e.clientX;
    a0 = arrastre;
    vista.setPointerCapture(e.pointerId);
    vista.classList.add("arrastrando");
  });
  const soltar = () => { x0 = null; vista.classList.remove("arrastrando"); };
  vista.addEventListener("pointerup", soltar);
  vista.addEventListener("pointercancel", soltar);
  vista.addEventListener("dblclick", () => { arrastre = 0; mover(); });

  // La planilla navega: cada jugada lleva la página al momento en que termina
  botones.forEach((b) => b.addEventListener("click", () => {
    const { inicio, largo } = recorrido();
    scrollTo({ top: inicio + (Number(b.dataset.fin) / N) * largo + 1, behavior: document.documentElement.dataset.mov === "no" ? "auto" : "smooth" });
  }));

  new IntersectionObserver((es) => {
    visible = es.some((e) => e.isIntersecting);
    if (visible) mover();
  }).observe(vista);
  new IntersectionObserver(async (es, ojo) => {
    if (!es.some((e) => e.isIntersecting)) return;
    ojo.disconnect();
    try {
      if (!document.createElement("canvas").getContext("webgl2")) throw new Error("sin WebGL2");
      const { crearPieza } = await import("./pieza3d.js");
      tablero = await crearPieza(lienzo, caja.dataset.partida);
      vista.classList.add("vivo");
      mover();
      tablero.dibujar(actual / N, giro);
    } catch (e) {
      vista.classList.add("sin-3d"); // queda la imagen fija de respaldo
      console.warn("Pieza 3D no disponible:", e.message);
    }
  }, { rootMargin: "900px 0px" }).observe(caja);
}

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
  let vivo = false;
  const cuadro = () => {
    let quieto = true;
    for (const p of piezas) {
      const dx = mx === null ? 0 : mx - p.x;
      const dy = mx === null ? 9999 : my - p.y;
      const cerca = mx === null ? 0 : Math.exp(-(dx * dx + dy * dy) / (2 * (p.r * 0.75) ** 2));
      const meta = -Math.sign(dx || 1) * cerca * 9; // grados: se inclina hacia el lado contrario
      p.v = (p.v + (meta - p.a) * 0.09) * 0.8;
      p.a += p.v;
      p.vh = (p.vh + (cerca * 12 - p.h) * 0.1) * 0.76;
      p.h += p.vh;
      p.el.style.setProperty("--a", `${p.a.toFixed(2)}deg`);
      p.el.style.setProperty("--h", `${(-p.h).toFixed(2)}px`);
      if (p.caballo) {
        // 24 cuadros de 15°: 12 y 0 son los perfiles; el hocico apunta hacia donde está el cursor
        const giro = mx === null ? 0 : limitar(dx / 420, -1, 1);
        p.g += (giro - p.g) * 0.1;
        ponerVuelta(p.caballo, p.g);
        if (Math.abs(giro - p.g) > 0.01) quieto = false;
      }
      if (Math.abs(p.v) > 0.01 || Math.abs(p.vh) > 0.02 || Math.abs(meta - p.a) > 0.05) quieto = false;
    }
    if (quieto) vivo = false;
    else requestAnimationFrame(cuadro);
  };
  const mover = () => {
    if (!vivo) {
      vivo = true;
      requestAnimationFrame(cuadro);
    }
  };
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
