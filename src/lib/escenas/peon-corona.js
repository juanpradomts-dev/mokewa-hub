// «Del peón a la corona»: un peón marfil sobre una casilla naranja, en un estudio oscuro. Al avanzar
// gira despacio, se hunde en la casilla y sube convertido en dama.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { limitar } from "../movimiento.js";
import { cargarPiezas, crearEstudio } from "./estudio.js";

const suave = (t) => {
  const x = limitar(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
};

export async function crear(lienzo, recursos) {
  const { escena, camara, pintar } = crearEstudio(lienzo);

  // Una luz principal arriba a la izquierda, un contraluz cálido que dibuja el borde de la pieza
  // contra el fondo oscuro y un relleno muy suave.
  const clave = new THREE.SpotLight(0xfff3e4, 6.5, 0, Math.PI / 7, 0.55, 1.4);
  clave.position.set(-0.32, 0.55, 0.38);
  clave.castShadow = true;
  clave.shadow.mapSize.set(1024, 1024);
  clave.shadow.bias = -0.0003;
  clave.shadow.radius = 6;
  const contra = new THREE.DirectionalLight(0xffb070, 1.8);
  contra.position.set(0.3, 0.25, -0.45);
  const relleno = new THREE.DirectionalLight(0xffffff, 0.35);
  relleno.position.set(0.5, 0.1, 0.4);
  escena.add(clave, clave.target, contra, relleno);

  const grupo = new THREE.Group();
  escena.add(grupo);
  const L = 0.1;
  const bloque = (lado, alto, y, radio, material) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(lado, alto, lado, 3, radio), new THREE.MeshPhysicalMaterial(material));
    m.position.y = y;
    m.receiveShadow = true;
    grupo.add(m);
  };
  // Fuera del ajuste de brillo (toneMapped): si no, la luz lava el naranja del club a salmón
  bloque(L, 0.018, -0.009, 0.002, { color: "#99560f", roughness: 0.8, specularIntensity: 0.1, toneMapped: false });
  bloque(L + 0.018, 0.022, -0.0285, 0.003, { color: "#14110f", roughness: 0.5, clearcoat: 0.3 });

  // La casilla recorta lo que se hunde: el peón baja y la dama sube a través de ella
  const corte = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
  const pieza = await cargarPiezas(recursos);
  const [peon, dama] = ["pawn_white", "queen_white"].map((n) => {
    const p = pieza(n);
    p.scale.setScalar(1.15);
    p.traverse((x) => x.isMesh && (x.material.clippingPlanes = corte));
    grupo.add(p);
    return p;
  });

  return {
    dibujar(t, giro) {
      // La dama empieza a subir apenas el peón termina de hundirse
      const hunde = suave((t - 0.56) / 0.1);
      const sube = suave((t - 0.585) / 0.17);
      peon.position.y = -0.13 * hunde;
      peon.visible = hunde < 1;
      dama.position.y = -0.125 * (1 - sube);
      dama.visible = t > 0.585;
      grupo.rotation.y = t * Math.PI * 1.1 + giro;
      dama.rotation.y = (1 - sube) * 2.4;
      // La cámara sube con la dama, más alta que el peón
      const altura = 0.045 + 0.03 * sube;
      camara.position.set(0, altura + 0.085, 0.33 + 0.04 * sube - 0.03 * t);
      camara.lookAt(0, altura, 0);
      clave.target.position.set(0, altura, 0);
      pintar();
    },
  };
}
