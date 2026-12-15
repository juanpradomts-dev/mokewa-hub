import historia from "../data/historia.json" with { type: "json" };

const ocultos = new Set(historia.ocultar);
export const RITMOS = [
  { id: "clasico", nombre: "Clásico", re: /cl[aá]sic/i },
  { id: "rapidas", nombre: "Rápidas", re: /r[aá]pidas?/i },
  { id: "blitz", nombre: "Blitz", re: /blitz/i },
];

// La fecha diferencia las ediciones de un mismo torneo. No usamos nombres de jugadores en la URL.
export function slugTorneo(e) {
  const nombre = e.torneo.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return `${e.fecha}-${nombre.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

export const archivo = [...historia.torneos]
  .sort((x, y) => y.fecha.localeCompare(x.fecha))
  .map((e) => {
    const texto = [e.torneo, ...e.campeones.map((c) => c.categoria)].join(" ");
    return {
      slug: slugTorneo(e),
      anio: e.fecha.slice(0, 4),
      mes: e.fecha_texto.replace(/ de \d{4}$/, ""),
      fecha: e.fecha_texto,
      torneo: e.torneo,
      rating: /\bIRT\b|FIDE/.test(e.torneo),
      campeones: e.campeones.filter((c) => !ocultos.has(c.nombre)),
      // Orden de los 33 cuadros contrastado con Chess-Results. Ocultar a un campeón no desplaza los enlaces.
      categorias: e.campeones.map((c) => c.categoria),
      fuentes: e.fuentes.filter((f) => f.startsWith("https://chess-results.com/")),
      ritmos: RITMOS.filter((r) => r.re.test(texto)).map(({ id, nombre }) => ({ id, nombre })),
    };
  });
