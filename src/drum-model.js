/**
 * The look of the drum kit: shells in turquoise metallic chrome with flakes, played coated heads, chrome hoops,
 * tension rods and lugs, grooved cymbals. Sizes of the kit: drums-constants.js. Frame of a drum: its axis is y.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { metalMaterial } from "./ball-reflection.js";
import * as C from "./drums-constants.js";

function canvasTexture(width, height, draw, color = true) {
  const c = document.createElement("canvas");
  c.width = width;
  c.height = height;
  draw(c.getContext("2d"), width, height);
  const tex = new THREE.CanvasTexture(c);
  if (color) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Random grey speckles between two levels. */
function speckle(ctx, width, height, low, high) {
  const img = ctx.createImageData(width, height);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = low + Math.random() * (high - low);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}

/** A coated head: cream with a fine grain, grey marks of the strokes in the middle, a shadow along the hoop. */
function headTexture(wear, logo) {
  return canvasTexture(256, 256, (ctx, size) => {
    const mid = size / 2;
    ctx.fillStyle = C.DRUMS_COLOR_HEAD;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 6000; i++) {
      ctx.fillStyle = Math.random() < 0.5 ? "rgba(255,255,255,0.35)" : "rgba(90,80,60,0.12)";
      ctx.fillRect(Math.random() * size, Math.random() * size, 1, 1);
    }
    for (let i = 0; i < 260 * wear; i++) {
      const r = Math.random() ** 0.8 * size * 0.24;
      const a = Math.random() * Math.PI * 2;
      const from = Math.random() * Math.PI * 2;
      ctx.strokeStyle = "rgba(70,66,60,0.09)";
      ctx.lineWidth = 0.5 + Math.random() * 2;
      ctx.beginPath();
      ctx.arc(mid + Math.cos(a) * r, mid + Math.sin(a) * r, 3 + Math.random() * 16, from, from + 0.7);
      ctx.stroke();
    }
    const edge = ctx.createRadialGradient(mid, mid, mid * 0.82, mid, mid, mid);
    edge.addColorStop(0, "rgba(0,0,0,0)");
    edge.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, size, size);
    if (logo) {
      ctx.fillStyle = "#14201f";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "italic 700 36px Georgia, serif";
      ctx.fillText("Bad Habits", mid, mid - 6);
      ctx.fillRect(mid - 58, mid + 20, 116, 3);
    }
  });
}

export function drumMaterials() {
  const flakes = canvasTexture(256, 128, (ctx, w, h) => speckle(ctx, w, h, 150, 255));
  flakes.wrapS = flakes.wrapT = THREE.RepeatWrapping;
  flakes.repeat.set(4, 1);
  // cymbals: the rings of the lathe (v runs from the middle to the edge)
  const grooves = canvasTexture(4, 256, (ctx, w, h) => {
    for (let y = 0; y < h; y += 2) {
      const v = 222 + Math.random() * 33;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, w, 2);
    }
  });
  return {
    shell: metalMaterial({ color: C.DRUMS_COLOR_SHELL, roughness: 0.2, map: flakes, bumpMap: flakes, bumpScale: 0.8 }),
    lacquer: new THREE.MeshPhysicalMaterial({ color: 0x0b0b0b, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 }),
    chrome: metalMaterial({ color: C.DRUMS_COLOR_CHROME, roughness: 0.1 }),
    brass: metalMaterial({ color: C.DRUMS_COLOR_BRASS, roughness: 0.3, side: THREE.DoubleSide, map: grooves, bumpMap: grooves, bumpScale: 0.5 }),
  };
}

/** A head that stays light in the dim room. */
function headMaterial(wear, logo = false) {
  const map = headTexture(wear, logo);
  return new THREE.MeshStandardMaterial({ map, roughness: 0.85, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: C.DRUMS_HEAD_GLOW });
}

/** A flat ring around the y axis. */
function bandGeometry(inner, outer, height) {
  const h = height / 2;
  const corners = [[inner, -h], [outer, -h], [outer, h], [inner, h], [inner, -h]];
  // every face gets its own two points, so the edges stay sharp
  const faces = corners.slice(1).map((to, i) => new THREE.LatheGeometry([new THREE.Vector2(...corners[i]), new THREE.Vector2(...to)], 56));
  return mergeGeometries(faces);
}

/** One drum into `body`: centred on y = 0 for the kick, otherwise the top head at y = 0. */
export function addDrum(body, name, radius, depth, materials) {
  const { shell, chrome } = materials;
  const kick = name === "kick";
  const top = kick ? depth / 2 : 0;
  const bottom = top - depth;
  const add = (geometry, material, y = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.y = y;
    body.add(m);
    return m;
  };
  add(new THREE.CylinderGeometry(radius, radius, depth, 48, 1, true), shell, (top + bottom) / 2);

  for (const [y, up] of [[top, 1], [bottom, -1]]) {
    // the kick's front head (up) carries the name, its back head is the one the beater hits
    const material = headMaterial(C.DRUMS_HEAD_WEAR[name] * (up > 0 || kick ? 1 : 0), kick && up > 0);
    add(new THREE.CircleGeometry(radius - 0.004, 48), material, y - up * 0.004).rotation.x = (-up * Math.PI) / 2;
    if (kick) {
      // a flat wooden hoop, black lacquer with an inlay in the colour of the shell
      add(bandGeometry(radius - 0.004, radius + 0.014, 0.036), materials.lacquer, y + up * 0.002);
      add(new THREE.CylinderGeometry(radius + 0.0148, radius + 0.0148, 0.018, 56, 1, true), shell, y + up * 0.002);
      add(new THREE.RingGeometry(radius - 0.001, radius + 0.011, 56), shell, y + up * 0.0206).rotation.x = (-up * Math.PI) / 2;
    } else {
      add(new THREE.TorusGeometry(radius + 0.003, 0.008, 10, 56), chrome, y + up * 0.003).rotation.x = Math.PI / 2;
    }
  }

  // tension rods from the hoops into the lugs
  const parts = [];
  const lugs = C.DRUMS_LUGS[name];
  const deep = depth > 0.25;
  const out = radius + (kick ? 0.026 : 0.014);
  for (let i = 0; i < lugs; i++) {
    const angle = ((i + 0.5) / lugs) * Math.PI * 2;
    const put = (geometry, y, r) => parts.push(geometry.translate(0, y, r).rotateY(angle));
    const lugLength = deep ? 0.055 : depth * 0.55;
    const centres = deep ? [top - 0.07, bottom + 0.07] : [(top + bottom) / 2];
    for (const y of centres) put(new THREE.CapsuleGeometry(0.009, lugLength, 4, 8), y, radius + 0.006);
    for (const [hoopY, lugY] of deep ? [[top, centres[0]], [bottom, centres[1]]] : [[top, centres[0]], [bottom, centres[0]]]) {
      put(new THREE.CylinderGeometry(0.0032, 0.0032, Math.abs(hoopY - lugY), 6), (hoopY + lugY) / 2, out);
      if (kick) {
        // the claw that grips the hoop, and the T handle of the rod behind it
        const up = hoopY === top ? 1 : -1;
        put(new THREE.BoxGeometry(0.022, 0.008, 0.028), hoopY + up * 0.023, radius + 0.016);
        put(new THREE.BoxGeometry(0.022, 0.024, 0.008), hoopY + up * 0.013, out);
        put(new THREE.CylinderGeometry(0.004, 0.004, 0.04, 8).rotateZ(Math.PI / 2), hoopY + up * 0.033, out);
      } else {
        put(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 8), hoopY, out);
      }
    }
  }
  // the lever of the snare wires
  if (name === "snare") {
    parts.push(new THREE.BoxGeometry(0.014, 0.06, 0.025).translate(radius + 0.008, (top + bottom) / 2, 0));
    parts.push(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 8).rotateZ(-0.5).translate(radius + 0.03, (top + bottom) / 2 + 0.02, 0));
  }
  add(mergeGeometries(parts), chrome);
}

/** A cymbal: a round bell, a flat bow that falls a little to the edge. */
export function cymbalGeometry(radius) {
  const bell = radius * 0.24;
  const points = [];
  for (let i = 0; i <= 32; i++) {
    const r = Math.max(0.001, (radius * i) / 32);
    const h = r < bell ? 0.012 + 0.018 * Math.sqrt(1 - (r / bell) ** 2) : 0.012 * (1 - (r - bell) / (radius - bell));
    points.push(new THREE.Vector2(r, h));
  }
  return new THREE.LatheGeometry(points, 48);
}
