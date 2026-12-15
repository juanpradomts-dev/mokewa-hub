// El próximo torneo para el inicio: el más cercano con fecha de hoy en adelante, entre los creados en el
// panel. Si no hay ninguno y el club confirmó la fecha del Torneo de Verano, ese. Si no, nada.
// (Se prueba en tests/proximo.test.mjs.)

const fechaPeru = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Lima" });
export const isoHoy = (hoy = new Date()) => fechaPeru.format(new Date(hoy));

export function presencialesVigentes(torneos, hoy = new Date()) {
  const desde = isoHoy(hoy);
  return torneos
    .filter((t) => !t.ejemplo && t.modalidad !== "Online" &&
      (!t.fecha || (/^\d{4}-\d{2}-\d{2}$/.test(t.fecha) && t.fecha >= desde)))
    .sort((a, b) => (a.fecha || "9999").localeCompare(b.fecha || "9999"));
}

export function proximoTorneo(torneos, { veranoFecha = null, hoy = new Date() } = {}) {
  const desde = isoHoy(hoy);
  const conFecha = presencialesVigentes(torneos, hoy).filter((t) => t.fecha);
  if (conFecha.length) return { ...conFecha[0], fechaIso: conFecha[0].fecha };
  const verano = torneos.find((t) => t.id === "verano-2027");
  if (verano && veranoFecha) {
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(veranoFecha) ? veranoFecha : null;
    if (iso && iso < desde) return null; // ya pasó
    return { ...verano, fechaIso: iso, fechaTexto: iso ? "" : veranoFecha };
  }
  return null;
}
