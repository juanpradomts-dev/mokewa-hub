// «Del peón a la corona»: un solo peón marfil sobre una casilla naranja, en un estudio oscuro.
// Al bajar la página gira despacio, se hunde en la casilla y sube convertido en dama (three.js + WebGL2).
// Piezas: «Chess Set» de Riley Queen (Poly Haven, CC0), exportadas desde Blender (piezas.glb, Draco).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const sat = (t) => Math.min(1, Math.max(0, t));
const suave = (t) => { const x = sat(t); return x * x * x * (x * (x * 6 - 15) + 10); };

export async function crearPieza(lienzo, base) {
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: "high-performance" });
  r.setPixelRatio(Math.min(2, devicePixelRatio));
  r.outputColorSpace = THREE.SRGBColorSpace;
  r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;

  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(r);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.24;

  // Luz de estudio: una principal arriba a la izquierda, un contraluz cálido que dibuja el borde
  // de la pieza contra el fondo oscuro y un relleno muy suave.
  const clave = new THREE.SpotLight(0xfff3e4, 6.5, 0, Math.PI / 7, 0.55, 1.4);
  clave.position.set(-0.32, 0.55, 0.38);
  clave.castShadow = true;
  clave.shadow.mapSize.set(1024, 1024);
  clave.shadow.bias = -0.0003;
  clave.shadow.radius = 6;
  escena.add(clave, clave.target);
  const contra = new THREE.DirectionalLight(0xffb070, 1.8);
  contra.position.set(0.3, 0.25, -0.45);
  escena.add(contra);
  const relleno = new THREE.DirectionalLight(0xffffff, 0.35);
  relleno.position.set(0.5, 0.1, 0.4);
  escena.add(relleno);

  // La casilla: un bloque lacado naranja sobre un zócalo negro
  const L = 0.1;
  const casilla = new THREE.Mesh(
    new RoundedBoxGeometry(L, 0.018, L, 3, 0.002),
    new THREE.MeshPhysicalMaterial({ color: "#d45c04", roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
  );
  casilla.position.y = -0.009;
  casilla.receiveShadow = true;
  const zocalo = new THREE.Mesh(
    new RoundedBoxGeometry(L + 0.018, 0.022, L + 0.018, 3, 0.003),
    new THREE.MeshPhysicalMaterial({ color: "#14110f", roughness: 0.5, clearcoat: 0.3 }),
  );
  zocalo.position.y = -0.0285;
  zocalo.receiveShadow = true;
  const grupo = new THREE.Group();
  grupo.add(casilla, zocalo);
  escena.add(grupo);

  const draco = new DRACOLoader().setDecoderPath(`${base}/draco/`);
  const gltf = await new GLTFLoader().setDRACOLoader(draco).loadAsync(`${base}/piezas.glb`);
  draco.dispose();
  const molde = (n) => {
    let o = null;
    gltf.scene.traverse((x) => { if (!o && x.name === n) o = x; });
    const c = o.clone(true);
    c.position.set(0, 0, 0);
    c.rotation.set(0, 0, 0);
    c.traverse((x) => { if (x.isMesh) { x.castShadow = true; x.receiveShadow = true; } });
    const g = new THREE.Group();
    g.add(c);
    g.scale.setScalar(1.15);
    grupo.add(g);
    return g;
  };
  const peon = molde("pawn_white");
  const dama = molde("queen_white");
  // La casilla recorta lo que se hunde: el peón baja y la dama sube a través de ella
  const corte = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  for (const p of [peon, dama]) p.traverse((x) => {
    if (!x.isMesh) return;
    x.material = x.material.clone();
    x.material.clippingPlanes = [corte];
  });
  r.localClippingEnabled = true;

  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 5);
  let ancho = 0, alto = 0;
  const medir = () => {
    const rc = lienzo.getBoundingClientRect();
    if (rc.width === ancho && rc.height === alto) return;
    ancho = rc.width;
    alto = rc.height;
    r.setSize(ancho, alto, false);
    cam.aspect = ancho / Math.max(1, alto);
    cam.updateProjectionMatrix();
  };

  // t de 0 a 1 = avance de la sección. giro = radianes extra (arrastre o cursor).
  function dibujar(t, giro) {
    medir();
    // El peón se hunde mientras la dama ya sube: la casilla nunca queda vacía
    const hunde = suave((t - 0.56) / 0.1);
    const sube = suave((t - 0.585) / 0.17);
    peon.position.y = -0.13 * hunde;
    peon.visible = hunde < 1;
    dama.position.y = -0.125 * (1 - sube);
    dama.visible = t > 0.585;
    // Giro lento todo el recorrido y un medio giro extra de la dama al coronar
    grupo.rotation.y = t * Math.PI * 1.1 + giro;
    dama.rotation.y = (1 - sube) * 2.4;
    // La cámara se acerca un poco y sube con la dama, más alta que el peón
    const altura = 0.045 + 0.03 * sube;
    const dist = 0.33 + 0.04 * sube - 0.03 * t;
    cam.position.set(0, altura + 0.085, dist);
    cam.lookAt(0, altura, 0);
    clave.target.position.set(0, altura, 0);
    r.render(escena, cam);
  }
  return { dibujar };
}
