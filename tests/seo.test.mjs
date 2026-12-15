import { test } from "node:test";
import assert from "node:assert/strict";
import { archivo } from "../src/lib/archivo.js";
import { enlaceContacto } from "../src/lib/contacto.js";
import { eventoDeEnlace } from "../src/lib/conteo.js";
import { presencialesVigentes } from "../src/lib/proximo.js";
import historia from "../src/data/historia.json" with { type: "json" };

test("cada torneo tiene URL propia, fuente y solo nombres públicos", () => {
  assert.equal(new Set(archivo.map((e) => e.slug)).size, historia.torneos.length);
  for (const e of archivo) {
    assert.match(e.slug, /^\d{4}-\d{2}-[a-z0-9-]+$/);
    assert.ok(e.fuentes.length);
    assert.equal(e.fuentes.length, e.categorias.length);
    assert.ok(e.campeones.every((c) => !historia.ocultar.includes(c.nombre)));
  }
});

test("el botón flotante solo ofrece WhatsApp con número válido", () => {
  const canales = { correo: "club@example.org", whatsapp: "987654321", flotante: true };
  assert.equal(enlaceContacto(canales).tipo, "whatsapp");
  assert.equal(enlaceContacto({ ...canales, whatsapp: "123" }).tipo, "correo");
  assert.equal(enlaceContacto({ flotante: true }).href, "https://m.me/ACMokewa");
});

test("el enlace de Gmail se mide como correo", () => {
  assert.equal(eventoDeEnlace(enlaceContacto({ correo: "club@example.org" }).href), "correo");
});

test("la agenda cambia de día a medianoche de Lima y deja al final las fechas por anunciar", () => {
  const lista = [{ fecha: "" }, { fecha: "2026-12-15" }, { fecha: "2026-12-14" },
    { fecha: "2026-12-16", modalidad: "Online" }, { fecha: "2026-12-18", ejemplo: true }];
  const fechas = (hora) => presencialesVigentes(lista, new Date(hora)).map((t) => t.fecha);
  assert.deepEqual(fechas("2026-12-15T04:59:59Z"), ["2026-12-14", "2026-12-15", ""]);
  assert.deepEqual(fechas("2026-12-15T05:00:00Z"), ["2026-12-15", ""]);
});
