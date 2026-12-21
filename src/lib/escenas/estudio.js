// Lo común a cualquier escena 3D del club: el dibujante, el tamaño del lienzo y las piezas.
// Piezas: «Chess Set» de Riley Queen (Poly Haven, CC0), exportadas desde Blender (piezas.glb, Draco).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export function crearEstudio(lienzo, { fov = 30, ambiente = 0.24 } = {}) {
  const r = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(2, devicePixelRatio));
  r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.localClippingEnabled = true;
  const escena = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(r);
  escena.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = ambiente;
  pmrem.dispose();
  const camara = new THREE.PerspectiveCamera(fov, 1, 0.01, 5);
  let ancho = 0;
  let alto = 0;
  return {
    escena,
    camara,
    pintar() {
      const { clientWidth: w, clientHeight: h } = lienzo;
      if (w !== ancho || h !== alto) {
        ancho = w;
        alto = h;
        r.setSize(w, h, false);
        camara.aspect = w / Math.max(1, h);
        camara.updateProjectionMatrix();
      }
      r.render(escena, camara);
    },
  };
}

// Devuelve pieza(nombre) → copia lista para la escena. Nombres: pawn, rook, knight, bishop, queen, king + _white o _black.
export async function cargarPiezas(recursos) {
  const draco = new DRACOLoader().setDecoderPath(`${recursos}/draco/`);
  const { scene } = await new GLTFLoader().setDRACOLoader(draco).loadAsync(`${recursos}/piezas.glb`);
  draco.dispose();
  return (nombre) => {
    const original = scene.getObjectByName(nombre);
    if (!original) throw new Error(`no existe la pieza ${nombre}`);
    const copia = original.clone(true);
    copia.position.set(0, 0, 0);
    copia.rotation.set(0, 0, 0);
    copia.traverse((x) => {
      if (!x.isMesh) return;
      x.castShadow = x.receiveShadow = true;
      x.material = x.material.clone();
    });
    const grupo = new THREE.Group();
    grupo.add(copia);
    return grupo;
  };
}
