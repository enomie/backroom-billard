/**
 * The framed pictures on the walls (public-domain works, files in ./pictures).
 * The large ones stand clear of the paneling's cap rail on a dark backing board; the small photographs of
 * the gallery hang flat on the paneling.
 */
import * as THREE from "three";
import { RADIO_WALL_SIDE, RADIO_WALL_Z } from "./radio-constants.js";
import { ROOM_WIDTH, WAINSCOT_THICKNESS, WAINSCOT_PROTRUSION } from "./room-constants.js";
import { PICTURES, PICTURE_TOP, PICTURE_SHADOW_BLUR, PICTURE_SHADOW_DROP, PICTURE_SHADOW_OPACITY, PICTURE_GLOW, GALLERY, GALLERY_Z, GALLERY_Y, GALLERY_FRAME, GALLERY_DEPTH } from "./pictures-constants.js";
import { woodTexture, glossyWoodMaterial } from "./wood.js";
import { receiveWallLampsDeep } from "./wall-lamp-light.js";
import klimt from "./pictures/klimt-prince.jpg";
import schiele from "./pictures/schiele-nude.jpg";
import mucha from "./pictures/mucha-hyacinth.jpg";

import basinStreet from "./pictures/gallery/basin-street.jpg";
import frenchBalls from "./pictures/gallery/french-balls.jpg";
import jackson from "./pictures/gallery/tony-jackson.jpg";
import whisky from "./pictures/gallery/whisky.jpg";
import morton from "./pictures/gallery/jelly-roll-morton.jpg";
import mascot from "./pictures/gallery/mascot-robinson.jpg";
import bolden from "./pictures/gallery/buddy-bolden.jpg";

const IMAGES = { klimt, schiele, mucha, basinStreet, frenchBalls, jackson, whisky, morton, mascot, bolden };

const rect = (path, w, h) => path.moveTo(-w / 2, -h / 2).lineTo(w / 2, -h / 2).lineTo(w / 2, h / 2).lineTo(-w / 2, h / 2).closePath();
const ellipse = (path, w, h) => path.absellipse(0, 0, w / 2, h / 2, 0, Math.PI * 2);

/** A rectangular or oval ring (frame member) with a rounded profile; its back lies at z = 0. */
function ring(width, height, border, depth, material, outline = rect) {
  const bevel = Math.min(border, depth) * 0.3;
  const shape = new THREE.Shape();
  outline(shape, width - 2 * bevel, height - 2 * bevel);
  const hole = new THREE.Path();
  outline(hole, width - 2 * border + 2 * bevel, height - 2 * border + 2 * bevel);
  shape.holes.push(hole);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: depth - 2 * bevel, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 48 });
  geometry.translate(0, 0, bevel);
  return new THREE.Mesh(geometry, material);
}

/** The image itself, glowing faintly in its own colors. */
const pictureMaterial = (map) => new THREE.MeshStandardMaterial({ map, roughness: 0.8, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: PICTURE_GLOW });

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

/** The soft shadow a frame throws on the wall (the wall lamps cast no real shadows): darkest below, as they shine from above. */
function shadow(width, height, oval = false, out = WAINSCOT_PROTRUSION) {
  const scale = 256; // canvas px per meter
  const margin = PICTURE_SHADOW_BLUR * 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round((width + 2 * margin) * scale);
  canvas.height = Math.round((height + 2 * margin) * scale);
  const ctx = canvas.getContext("2d");
  // only the blurred shadow of a rectangle drawn outside the canvas
  ctx.shadowColor = "#000";
  ctx.shadowBlur = PICTURE_SHADOW_BLUR * scale;
  ctx.shadowOffsetX = canvas.width;
  const [x, y, w, h] = [margin * scale - canvas.width, margin * scale, width * scale, height * scale];
  ctx.beginPath();
  if (oval) ctx.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  else ctx.rect(x, y, w, h);
  ctx.fill();
  const material = new THREE.MeshBasicMaterial({ color: 0x000000, map: new THREE.CanvasTexture(canvas), transparent: true, opacity: PICTURE_SHADOW_OPACITY, depthWrite: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width + 2 * margin, height + 2 * margin), material);
  mesh.position.set(0, -PICTURE_SHADOW_DROP, out - 0.001);
  return mesh;
}

const FRAMES = {
  gold(width, height, border, depth) {
    const gold = new THREE.MeshStandardMaterial({ color: 0xc79b48, metalness: 0.4, roughness: 0.32 });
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
    pictureMaterial(map)
  );
  canvas.position.z = 0.008;
  face.add(canvas);

  group.add(shadow(outerWidth, outerHeight), backing, face);
  return group;
}

/** The oval variants of the frames: the same colors, one molding and an inlay. */
const OVAL_FRAMES = {
  gold: [0xc79b48, 0.4, 0.32],
  black: [0x0c0b0a, 0, 0.45],
  walnut: [0x4a2715, 0, 0.35],
};

function ovalFrame(width, height, border, depth, style) {
  const [color, metalness, roughness] = OVAL_FRAMES[style];
  const wood = new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const brass = new THREE.MeshStandardMaterial({ color: 0xb08d4a, metalness: 0.5, roughness: 0.3 });
  return [
    ring(width, height, border * 0.82, depth, wood, ellipse),
    ring(width - border * 1.6, height - border * 1.6, border * 0.2, depth * 0.7, brass, ellipse),
  ];
}

/** An image with its frame, flat against the paneling. */
function createPhoto({ image, right, up, width, aspect, tilt, style, oval }, loader) {
  const height = width / aspect;
  const outerWidth = width + 2 * GALLERY_FRAME;
  const outerHeight = height + 2 * GALLERY_FRAME;
  const group = new THREE.Group();
  group.position.set(right, up, 0);
  group.rotation.z = tilt;

  const face = new THREE.Group();
  face.position.z = WAINSCOT_THICKNESS;
  face.add(...(oval ? ovalFrame(outerWidth, outerHeight, GALLERY_FRAME, GALLERY_DEPTH, style) : FRAMES[style](outerWidth, outerHeight, GALLERY_FRAME, GALLERY_DEPTH)));

  const map = loader.load(IMAGES[image]);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const geometry = oval ? new THREE.CircleGeometry(0.5, 48).scale(width, height, 1) : new THREE.PlaneGeometry(width, height);
  const canvas = new THREE.Mesh(geometry, pictureMaterial(map));
  canvas.position.z = 0.004;
  face.add(canvas);

  const cast = shadow(outerWidth, outerHeight, oval, WAINSCOT_THICKNESS + 0.002);
  group.add(cast, face);
  return group;
}

function createGallery(loader) {
  const group = new THREE.Group();
  group.position.set((RADIO_WALL_SIDE * ROOM_WIDTH) / 2, GALLERY_Y, RADIO_WALL_Z + GALLERY_Z);
  group.rotation.y = (-RADIO_WALL_SIDE * Math.PI) / 2; // local +x is "right" seen from the room
  group.add(...GALLERY.map((photo) => createPhoto(photo, loader)));
  return group;
}

export function createPictures(scene) {
  const loader = new THREE.TextureLoader();
  const root = new THREE.Group();
  root.name = "pictures";
  root.add(...PICTURES.map((picture) => createPicture(picture, loader)), createGallery(loader));
  receiveWallLampsDeep(root);
  scene.add(root);
}
