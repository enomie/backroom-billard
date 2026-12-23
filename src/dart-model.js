/** A dart with glitter flights in a player's color; its point is at the origin, it runs along +y. */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { metalMaterial } from "./ball-reflection.js";
import * as C from "./dart-constants.js";

const GRAINS = 64;

/** Square texture of single grains, unsmoothed; `grain` returns [r, g, b]. It repeats every `size` meters. */
function grainTexture(grain, size) {
  const data = new Uint8Array(GRAINS * GRAINS * 4);
  for (let i = 0; i < GRAINS * GRAINS; i++) data.set([...grain(), 255], i * 4);
  const texture = new THREE.DataTexture(data, GRAINS, GRAINS);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.setScalar(1 / size);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Glitter: every grain is tipped its own way, so it catches the light on its own and they twinkle
 * as the eye moves. `size`: the length of the surface's uv range that one texture covers.
 */
function glitterMaterial(color, size) {
  const tilt = () => Math.round(128 + (Math.random() - 0.5) * 150);
  const shade = () => {
    const v = Math.random() < 0.06 ? 255 : Math.round(110 + Math.random() * 100);
    return [v, v, v];
  };
  const map = grainTexture(shade, size);
  map.colorSpace = THREE.SRGBColorSpace;
  return metalMaterial({
    color,
    map,
    normalMap: grainTexture(() => [tilt(), tilt(), 255], size),
    emissive: color,
    emissiveMap: map,
    emissiveIntensity: 0.5, // (the backroom is dark: without it the colors are hard to tell apart)
    roughness: 0.28,
    side: THREE.DoubleSide,
  });
}

let shared = null;
function sharedParts() {
  const tipStart = C.DART_TIP;
  const barrelEnd = tipStart + C.DART_BARREL;
  const R = C.DART_BARREL_RADIUS;
  const lathe = (points) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 16);
  // the barrel with its turned grooves
  const barrel = [[0.0012, tipStart]];
  for (let i = 0; i < 9; i++) {
    const y = tipStart + 0.006 + (i * (C.DART_BARREL - 0.012)) / 9;
    barrel.push([R, y], [R, y + 0.0028], [R * 0.78, y + 0.0032], [R * 0.78, y + 0.0038]);
  }
  barrel.push([R, barrelEnd - 0.006], [0.0022, barrelEnd]);

  const fin = new THREE.Shape([...C.DART_FIN, ...C.DART_FIN.slice(0, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => new THREE.Vector2(x, y)));
  const flat = new THREE.ShapeGeometry(fin);
  const flight = mergeGeometries([flat, flat.clone().rotateY(Math.PI / 2)]); // two crossed leaves: four fins
  flight.translate(0, barrelEnd + C.DART_SHAFT - 0.005, 0);

  const shaft = new THREE.CylinderGeometry(0.0026, 0.0022, C.DART_SHAFT, 12);
  shaft.translate(0, barrelEnd + C.DART_SHAFT / 2, 0);

  return {
    geometries: {
      tip: lathe([[0, 0], [0.0011, 0.012], [0.0012, tipStart]]),
      barrel: lathe(barrel),
      shaft,
      flight,
    },
    steel: metalMaterial({ color: 0xd8d8d8, roughness: 0.25 }),
    brass: metalMaterial({ color: 0xc9a152, roughness: 0.32 }),
    glitter: C.DART_COLORS.map((color) => ({ flight: glitterMaterial(color, 0.045), shaft: glitterMaterial(color, 1) })),
  };
}

/** @param {number} player 0 to 3 */
export function createDart(player) {
  shared ??= sharedParts();
  const { geometries: g, steel, brass, glitter } = shared;
  return new THREE.Group().add(
    new THREE.Mesh(g.tip, steel),
    new THREE.Mesh(g.barrel, brass),
    new THREE.Mesh(g.shaft, glitter[player].shaft),
    new THREE.Mesh(g.flight, glitter[player].flight)
  );
}
