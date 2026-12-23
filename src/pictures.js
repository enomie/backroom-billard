/**
 * The framed pictures on the walls (public-domain works, files in ./pictures).
 * Each one stands clear of the paneling's cap rail on a dark backing board.
 */
import * as THREE from "three";
import { ROOM_WIDTH, WAINSCOT_THICKNESS, WAINSCOT_PROTRUSION } from "./room-constants.js";
import { PICTURES, PICTURE_TOP, PICTURE_GLOW } from "./pictures-constants.js";
import { woodTexture, glossyWoodMaterial } from "./wood.js";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";
import klimt from "./pictures/klimt-prince.jpg";
import schiele from "./pictures/schiele-nude.jpg";
import mucha from "./pictures/mucha-hyacinth.jpg";

const IMAGES = { klimt, schiele, mucha };

/** A rectangular ring (frame member) with a rounded profile; its back lies at z = 0. */
function ring(width, height, border, depth, material) {
  const rect = (path, w, h) => path.moveTo(-w / 2, -h / 2).lineTo(w / 2, -h / 2).lineTo(w / 2, h / 2).lineTo(-w / 2, h / 2).closePath();
  const bevel = Math.min(border, depth) * 0.3;
  const shape = rect(new THREE.Shape(), width - 2 * bevel, height - 2 * bevel);
  shape.holes.push(rect(new THREE.Path(), width - 2 * border + 2 * bevel, height - 2 * border + 2 * bevel));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3 });
  geometry.translate(0, 0, bevel);
  return new THREE.Mesh(geometry, material);
}

/** A row of small beads around a rectangle: the ornament of the gold frame. */
function beads(width, height, radius, material) {
  const points = [];
  const edge = (length, place) => {
    const count = Math.round(length / (radius * 2.2));
    for (let i = 0; i < count; i++) points.push(place((i / count - 0.5) * length));
  };
  edge(width, (t) => [t, -height / 2]);
  edge(height, (t) => [width / 2, t]);
  edge(width, (t) => [-t, height / 2]);
  edge(height, (t) => [-width / 2, -t]);
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(radius, 8, 6), material, points.length);
  const matrix = new THREE.Matrix4();
  points.forEach(([x, y], i) => mesh.setMatrixAt(i, matrix.makeTranslation(x, y, 0)));
  return mesh;
}

const FRAMES = {
  gold(width, height, border, depth) {
    const gold = new THREE.MeshStandardMaterial({ color: 0xc79b48, metalness: 0.4, roughness: 0.32, emissive: 0x2a1c06 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x24160a, roughness: 0.6 });
    const outer = beads(width - border * 0.45, height - border * 0.45, border * 0.11, gold);
    const inner = beads(width - border * 1.55, height - border * 1.55, border * 0.07, gold);
    outer.position.z = depth;
    inner.position.z = depth * 0.8;
    return [
      ring(width, height, border * 0.55, depth, gold),
      ring(width - border, height - border, border * 0.35, depth * 0.75, gold),
      ring(width - border * 1.7, height - border * 1.7, border * 0.15, depth * 0.5, dark),
      outer,
      inner,
    ];
  },
  black(width, height, border, depth) {
    const black = new THREE.MeshPhysicalMaterial({ color: 0x0c0b0a, roughness: 0.55, clearcoat: 0.4 });
    return [ring(width, height, border, depth, black)];
  },
  walnut(width, height, border, depth) {
    const walnut = glossyWoodMaterial(woodTexture({ base: "#3d2012", dark: "20,8,3", light: "120,70,40" }));
    const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4a, metalness: 0.5, roughness: 0.3 });
    return [
      ring(width, height, border * 0.82, depth, walnut),
      ring(width - border * 1.6, height - border * 1.6, border * 0.2, depth * 0.7, brass),
    ];
  },
};

function createPicture({ image, side, z, width, height, mat, frame, depth, style }, loader) {
  const outerWidth = width + 2 * (mat + frame);
  const outerHeight = height + 2 * (mat + frame);
  const group = new THREE.Group();
  group.position.set((side * ROOM_WIDTH) / 2, PICTURE_TOP - outerHeight / 2, z);
  group.rotation.y = (-side * Math.PI) / 2; // local +z points into the room

  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(outerWidth - frame, outerHeight - frame, WAINSCOT_PROTRUSION - WAINSCOT_THICKNESS),
    new THREE.MeshStandardMaterial({ color: 0x120c08, roughness: 1 })
  );
  backing.position.z = (WAINSCOT_PROTRUSION + WAINSCOT_THICKNESS) / 2;

  const face = new THREE.Group();
  face.position.z = WAINSCOT_PROTRUSION;
  face.add(...FRAMES[style](outerWidth, outerHeight, frame, depth));

  if (mat) {
    const card = new THREE.Mesh(new THREE.PlaneGeometry(width + 2 * mat, height + 2 * mat), new THREE.MeshStandardMaterial({ color: 0xd8ccb0, roughness: 0.95 }));
    card.position.z = 0.006;
    face.add(card);
  }

  const map = loader.load(IMAGES[image]);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const canvas = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: PICTURE_GLOW, roughness: 0.8 })
  );
  canvas.position.z = 0.008;
  face.add(canvas);

  group.add(backing, face);
  return group;
}

export function createPictures(scene) {
  const loader = new THREE.TextureLoader();
  const root = new THREE.Group();
  root.name = "pictures";
  root.add(...PICTURES.map((picture) => createPicture(picture, loader)));
  receiveWallLampsDeep(root);
  scene.add(root);
}
