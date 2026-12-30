/**
 * PostFx — compositor lookdev "unified3d" (reference/rules/10_unified_3d_lookdev.md).
 * Urutan: render scene (HDR, MSAA) -> UnrealBloom -> ACES + sRGB (OutputPass) -> grain.
 * Bila shot meminta DOF latar, objek di dalam <Foreground> dirender tajam di atas
 * latar yang sudah diburamkan (tanpa depth pass, jadi sprite transparan aman).
 * Deterministik: satu-satunya sumber waktu adalah useCurrentFrame().
 */
import React, { useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { FullScreenQuad, Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";

export interface PostFxConfig {
  bloom?: number;
  bloomRadius?: number;
  bloomThreshold?: number;
  grain?: number;
  /** radius blur latar dalam piksel pada tinggi 1920; 0 = tanpa DOF */
  backgroundBlur?: number;
}

export const LOOKDEV_DEFAULTS: Required<PostFxConfig> = {
  bloom: 0.32,
  bloomRadius: 0.42,
  bloomThreshold: 1.02,
  grain: 0.03,
  backgroundBlur: 0,
};

const FG_LAYER = 1;

/** Tandai subjek utama: tetap tajam saat latar diburamkan */
export const Foreground: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <group userData={{ foreground: true }}>{children}</group>
);

const BLUR_SHADER = {
  uniforms: { tDiffuse: { value: null }, step: { value: new THREE.Vector2() } },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 step;
    varying vec2 vUv;
    void main() {
      vec4 sum = texture2D(tDiffuse, vUv) * 0.2270;
      sum += (texture2D(tDiffuse, vUv + step * 1.385) + texture2D(tDiffuse, vUv - step * 1.385)) * 0.3162;
      sum += (texture2D(tDiffuse, vUv + step * 3.231) + texture2D(tDiffuse, vUv - step * 3.231)) * 0.0703;
      gl_FragColor = sum;
    }`,
};

class ScenePass extends Pass {
  private rtA: THREE.WebGLRenderTarget;
  private rtB: THREE.WebGLRenderTarget;
  private quad: FullScreenQuad;
  private blurMat: THREE.ShaderMaterial;
  private copyMat: THREE.MeshBasicMaterial;

  constructor(
    private scene: THREE.Scene,
    private camera: THREE.Camera,
    private width: number,
    private height: number,
    private blur: number
  ) {
    super();
    this.needsSwap = false;
    const opts = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rtA = new THREE.WebGLRenderTarget(width / 2, height / 2, opts);
    this.rtB = new THREE.WebGLRenderTarget(width / 2, height / 2, opts);
    this.blurMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(BLUR_SHADER.uniforms),
      vertexShader: BLUR_SHADER.vertexShader,
      fragmentShader: BLUR_SHADER.fragmentShader,
      depthTest: false,
      depthWrite: false,
    });
    this.copyMat = new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, toneMapped: false });
    this.quad = new FullScreenQuad(this.blurMat);
  }

  private blurStep(renderer: THREE.WebGLRenderer, from: THREE.Texture, to: THREE.WebGLRenderTarget, x: number, y: number) {
    this.blurMat.uniforms.tDiffuse.value = from;
    (this.blurMat.uniforms.step.value as THREE.Vector2).set(x, y);
    this.quad.material = this.blurMat;
    renderer.setRenderTarget(to);
    this.quad.render(renderer);
  }

  render(renderer: THREE.WebGLRenderer, _write: THREE.WebGLRenderTarget, read: THREE.WebGLRenderTarget) {
    const { scene, camera } = this;
    const autoClear = renderer.autoClear;
    if (this.blur <= 0) {
      renderer.setRenderTarget(read);
      renderer.autoClear = true;
      renderer.render(scene, camera);
      renderer.autoClear = autoClear;
      return;
    }
    // lampu harus menyinari kedua layer; subjek utama dipindah ke layer foreground
    scene.traverse((o) => {
      if ((o as THREE.Light).isLight) o.layers.enableAll();
      if (o.userData.foreground) o.traverse((c) => ((c as THREE.Light).isLight ? c.layers.enableAll() : c.layers.set(FG_LAYER)));
    });
    camera.layers.set(0);
    renderer.autoClear = true;
    renderer.setRenderTarget(read);
    renderer.render(scene, camera);

    const sx = this.blur / this.width / 3;
    const sy = this.blur / this.height / 3;
    this.blurStep(renderer, read.texture, this.rtA, sx, 0);
    this.blurStep(renderer, this.rtA.texture, this.rtB, 0, sy);
    this.blurStep(renderer, this.rtB.texture, this.rtA, sx * 0.6, 0);
    this.blurStep(renderer, this.rtA.texture, this.rtB, 0, sy * 0.6);

    this.copyMat.map = this.rtB.texture;
    this.quad.material = this.copyMat;
    renderer.setRenderTarget(read);
    this.quad.render(renderer);

    const background = scene.background;
    scene.background = null;
    camera.layers.set(FG_LAYER);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(scene, camera);
    scene.background = background;
    camera.layers.set(0);
    renderer.autoClear = autoClear;
  }

  dispose() {
    this.rtA.dispose();
    this.rtB.dispose();
    this.blurMat.dispose();
    this.copyMat.dispose();
    this.quad.dispose();
  }
}

/** Buang firefly/NaN sebelum bloom: satu piksel spekular ekstrem tidak boleh jadi gumpalan putih */
const CLAMP_SHADER = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: BLUR_SHADER.vertexShader,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      vec3 rgb = c.rgb;
      if (!(rgb.r >= 0.0 && rgb.g >= 0.0 && rgb.b >= 0.0)) rgb = vec3(0.0);
      gl_FragColor = vec4(min(rgb, vec3(4.5)), c.a);
    }`,
};

const GRAIN_SHADER = {
  uniforms: { tDiffuse: { value: null }, seed: { value: 0 }, amount: { value: 0.03 } },
  vertexShader: BLUR_SHADER.vertexShader,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float seed;
    uniform float amount;
    varying vec2 vUv;
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      float n = fract(sin(dot(floor(gl_FragCoord.xy / 1.5) + seed * 17.13, vec2(12.9898, 78.233))) * 43758.5453);
      c.rgb += (n - 0.5) * amount;
      gl_FragColor = c;
    }`,
};

export const PostFx: React.FC<{ config: PostFxConfig }> = ({ config }) => {
  const { gl, scene, camera, size } = useThree();
  const frame = useCurrentFrame();
  const cfg = { ...LOOKDEV_DEFAULTS, ...config };

  const stack = useMemo(() => {
    const target = new THREE.WebGLRenderTarget(size.width, size.height, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    const composer = new EffectComposer(gl, target);
    composer.setPixelRatio(1);
    composer.setSize(size.width, size.height);
    const main = new ScenePass(scene, camera, size.width, size.height, cfg.backgroundBlur * (size.height / 1920));
    const clampPass = new ShaderPass(CLAMP_SHADER);
    const bloom = new UnrealBloomPass(
      new THREE.Vector2(size.width / 2, size.height / 2),
      cfg.bloom,
      cfg.bloomRadius,
      cfg.bloomThreshold
    );
    const output = new OutputPass();
    const grain = new ShaderPass(GRAIN_SHADER);
    composer.addPass(main);
    composer.addPass(clampPass);
    composer.addPass(bloom);
    composer.addPass(output);
    composer.addPass(grain);
    return { composer, main, clampPass, bloom, output, grain, target };
  }, [gl, scene, camera, size.width, size.height, cfg.bloom, cfg.bloomRadius, cfg.bloomThreshold, cfg.backgroundBlur]);

  useEffect(
    () => () => {
      stack.main.dispose();
      stack.clampPass.dispose();
      stack.bloom.dispose();
      stack.output.dispose();
      stack.composer.dispose();
      stack.target.dispose();
    },
    [stack]
  );

  stack.grain.uniforms.seed.value = frame % 97;
  stack.grain.uniforms.amount.value = cfg.grain;

  // prioritas > 0: mengambil alih render bawaan r3f
  useFrame(() => {
    stack.composer.render();
  }, 1);

  return null;
};
