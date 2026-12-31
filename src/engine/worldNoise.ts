/**
 * Procedural noise fbm(worldPos) (rules/10 §2.1) untuk semua material padat: set, prop,
 * maupun InkShape. Noise hidup di ruang dunia sehingga menyambung antar-objek dan
 * tidak meregang mengikuti UV. Standee karakter, layar, emisif, dan transparan dilewati.
 */
import * as THREE from "three";

const NOISE_GLSL = /* glsl */ `
  varying vec3 vWfbmPos;
  float wfbmHash(vec3 p) {
    p = fract(p * 0.3183099 + vec3(0.71, 0.113, 0.419));
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float wfbmNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(wfbmHash(i), wfbmHash(i + vec3(1, 0, 0)), f.x),
          mix(wfbmHash(i + vec3(0, 1, 0)), wfbmHash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(wfbmHash(i + vec3(0, 0, 1)), wfbmHash(i + vec3(1, 0, 1)), f.x),
          mix(wfbmHash(i + vec3(0, 1, 1)), wfbmHash(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float wfbm(vec3 p) {
    return 0.571 * wfbmNoise(p) + 0.286 * wfbmNoise(p * 2.03) + 0.143 * wfbmNoise(p * 4.01);
  }
`;

type Patchable = THREE.Material & {
  map?: THREE.Texture | null;
  color?: THREE.Color;
  isMeshStandardMaterial?: boolean;
  isMeshBasicMaterial?: boolean;
};

function eligible(m: Patchable): boolean {
  if (m.transparent || m.alphaTest > 0) return false;
  if (m.isMeshStandardMaterial) return true;
  if (!m.isMeshBasicMaterial || m.map || m.toneMapped === false) return false;
  const c = m.color;
  return !c || Math.max(c.r, c.g, c.b) <= 1;
}

function patch(m: Patchable): void {
  if (m.userData.wfbm !== undefined) return;
  m.userData.wfbm = eligible(m);
  if (!m.userData.wfbm) return;
  const previous = m.onBeforeCompile;
  const key = m.customProgramCacheKey();
  m.onBeforeCompile = (shader, renderer) => {
    previous.call(m, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWfbmPos;")
      .replace(
        "#include <fog_vertex>",
        `#include <fog_vertex>
        vec4 wfbmP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          wfbmP = instanceMatrix * wfbmP;
        #endif
        vWfbmPos = (modelMatrix * wfbmP).xyz;`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${NOISE_GLSL}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        diffuseColor.rgb *= 1.0 + (wfbm(vWfbmPos * 7.0) - 0.5) * 0.34 + (wfbm(vWfbmPos * 29.0) - 0.5) * 0.14;`
      )
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + (wfbm(vWfbmPos * 4.0 + 7.3) - 0.5) * 0.3, 0.04, 1.0);`
      );
  };
  m.customProgramCacheKey = () => `${key}|wfbm`;
  m.needsUpdate = true;
}

export function applyWorldNoise(scene: THREE.Scene): void {
  scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => patch(m as Patchable));
  });
}
