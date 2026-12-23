/** The see-through material of the drinks and the glass chess pieces, and its room reflection. */
import * as THREE from "three";
import { applyBallReflection } from "./ball-reflection.js";

const colorVec = (hex) => {
  const k = new THREE.Color(hex);
  return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})`;
};

/**
 * A clear body (drink, ice, glass chess piece): dark in the middle, light and thin at the edges.
 * @param {typeof import("./glasses-constants.js").LIQUID_LOOKS.beer} look
 * @param {string} key one per look (shader program cache)
 * @param {{ value: number }} [time] seconds, for the rising bubbles
 */
export function clearLiquid(look, key, time = { value: 0 }) {
  const material = new THREE.MeshPhysicalMaterial({
    color: look.center,
    transparent: true,
    opacity: look.opacityCenter,
    roughness: look.roughness ?? 0.1,
    clearcoat: 0.6,
    clearcoatRoughness: 0.1,
    vertexColors: look.vertexColors ?? true, // the bright meniscus, the dark middle of the surface (the lathes have them)
  });
  material.onBeforeCompile = (shader) => {
    if (look.sparkle) {
      // fine bubbles: tiny bright points at fixed places in the liquid
      shader.uniforms.uTime = time;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vLiquid;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLiquid = position;");
      shader.fragmentShader = shader.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vLiquid;\nuniform float uTime;");
    }
    // round bubbles that rise: a lattice of cells, one bubble in some of them; each column rises at its own speed
    const sparkle = look.sparkle
      ? `vec2 column = floor( vLiquid.xz * 420.0 );
        float rise = 0.6 + 0.8 * fract( sin( dot( column, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        vec3 bp = vec3( vLiquid.x * 420.0, vLiquid.y * 420.0 - uTime * rise * 4.0, vLiquid.z * 420.0 );
        vec3 cell = floor( bp );
        vec3 h = fract( sin( vec3( dot( cell, vec3( 12.9898, 78.233, 37.719 ) ), dot( cell, vec3( 39.346, 11.135, 83.155 ) ), dot( cell, vec3( 73.156, 52.235, 9.151 ) ) ) ) * 43758.5453 );
        float bubble = h.x < ${look.sparkle.toFixed(3)} ? 1.0 - smoothstep( 0.14, 0.26, length( bp - cell - ( 0.3 + 0.4 * h.yzy ) ) ) : 0.0;
        totalEmissiveRadiance += bubble * ${colorVec(look.bubble ?? 0xbcad7c)};`
      : "";
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_maps>",
      `#include <normal_fragment_maps>
      {
        float depth = pow( clamp( abs( dot( normal, normalize( vViewPosition ) ) ), 0.0, 1.0 ), ${look.power.toFixed(2)} );
        totalEmissiveRadiance += ( 1.0 - depth ) * ${colorVec(look.glow)}; // light shines through the thin edges
        diffuseColor.rgb = mix( ${colorVec(look.edge)}, ${colorVec(look.center)}, depth );
        #ifdef USE_COLOR
          diffuseColor.rgb *= vColor.rgb;
        #endif
        diffuseColor.a = mix( ${look.opacityEdge.toFixed(3)}, ${look.opacityCenter.toFixed(3)}, depth );
        // the glossy streak of a window on the glass wall (a narrow band on the side facing the light)
        totalEmissiveRadiance += vec3( 0.34 ) * ${(look.streak ?? 1).toFixed(2)} * ( smoothstep( 0.10, 0.0, abs( normal.x - 0.5 ) ) + 0.35 * smoothstep( 0.30, 0.0, abs( normal.x - 0.5 ) ) ) * ( 1.0 - abs( normal.y ) );
        ${sparkle}
      }`
    );
  };
  material.customProgramCacheKey = () => `liquid-${key}`;
  return material;
}

/**
 * Let a see-through material reflect the room. The reflection patches the shader too: the material's
 * own patch (the depth of a drink, the wall lamps) stays.
 * @param {THREE.MeshPhysicalMaterial} material
 * @param {{ texture: THREE.Texture, center: THREE.Vector3 }} reflection
 * @param {{ floorY?: number, ceilingY?: number }} [proxy] see applyBallReflection
 */
export function reflectGlass(material, reflection, proxy) {
  const [own, ownKey] = [material.onBeforeCompile, material.customProgramCacheKey.bind(material)];
  applyBallReflection(material, reflection, { ...proxy, clearGlass: true });
  const [patch, patchKey] = [material.onBeforeCompile, material.customProgramCacheKey.bind(material)];
  material.onBeforeCompile = (shader, renderer) => {
    patch.call(material, shader, renderer);
    own.call(material, shader, renderer);
  };
  material.customProgramCacheKey = () => `${patchKey()}|${ownKey()}`;
  material.envMapIntensity = 1.6;
}
