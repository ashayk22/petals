import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  createButterflyWingTexture,
  createFlowerAtlas,
  createGlowTexture,
  createHeroButterflyWingTexture,
  createLightRayTexture,
  createPetalTexture,
} from './petal-textures';
import type { FlowerPoint } from './vision';

export const CANVAS_W = 1080;
export const CANVAS_H = 1920;
export const DURATION = 17.8;

// Rich, deeply saturated garden palette (no washed-out white flood)
const PALETTE = [
  '#ff1a75', // vivid hot pink
  '#e62ad4', // deep magenta
  '#7b32f0', // royal purple
  '#1d72f2', // electric sapphire blue
  '#00b8e6', // rich cyan-teal
  '#f5b301', // warm marigold gold
  '#ff621a', // vibrant tangerine orange
  '#ff495e', // coral-rose
  '#c90e3c', // deep crimson red
  '#a64dff', // electric violet
  '#ff85b3', // saturated blush pink
].map((c) => new THREE.Color(c));

// Rich blush-rose & lavender heart border ring (avoids flat pure white)
const HEART_RING_PALETTE = ['#ff9ed0', '#f76cb4', '#d88aff', '#ffc49b'].map(
  (c) => new THREE.Color(c)
);

const BUTTERFLY_COLORS = [
  '#ff4db8', '#ff85d5', '#ffd15c', '#5ce6ff', '#529eff', '#b36bff', '#ff6e7f', '#ffffff',
].map((c) => new THREE.Color(c));

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const ease = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b);

// Clustered garden distribution (avoids uniform procedural grid)
const CLUSTER_CENTERS = Array.from({ length: 14 }, () => {
  for (;;) {
    const x = rand(-1.05, 1.05);
    const y = rand(-0.95, 1.15);
    if ((x * x + y * y - 1) ** 3 - x * x * y * y * y <= -0.05) return [x * 10.5, -y * 10.5] as [number, number];
  }
});

function heartPointClustered(): [number, number] {
  if (Math.random() < 0.72) {
    const c = CLUSTER_CENTERS[(Math.random() * CLUSTER_CENTERS.length) | 0];
    const r = rand(0.4, 3.8) * Math.sqrt(Math.random());
    const a = rand(0, Math.PI * 2);
    const x = c[0] + Math.cos(a) * r;
    const z = c[1] + Math.sin(a) * r;
    const nx = x / 11.2;
    const ny = -z / 11.2;
    if ((nx * nx + ny * ny - 1) ** 3 - nx * nx * ny * ny * ny <= 0.08) return [x, z];
  }
  for (;;) {
    const x = rand(-1.25, 1.25);
    const y = rand(-1.15, 1.35);
    if ((x * x + y * y - 1) ** 3 - x * x * y * y * y <= 0) return [x * 10.8, -y * 10.8];
  }
}

function heartEdgeThick(): [number, number] {
  const t = Math.random() * Math.PI * 2;
  const spread = rand(-0.85, 0.85);
  const bx = 16 * Math.sin(t) ** 3 * 0.78;
  const bz = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.78 - 1.1;
  const len = Math.hypot(bx, bz) || 1;
  return [bx + (bx / len) * spread, bz + (bz / len) * spread];
}

export function detectIsMobile(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & { deviceMemory?: number };
  return (
    /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent) ||
    (Boolean(nav.hardwareConcurrency) && nav.hardwareConcurrency <= 4) ||
    (Boolean(nav.deviceMemory) && (nav.deviceMemory ?? 8) <= 4)
  );
}

interface ButterflyEntry {
  group: THREE.Group;
  l: THREE.Mesh;
  r: THREE.Mesh;
  halo: THREE.Sprite;
  radius: number;
  y: number;
  phase: number;
  speed: number;
  liftDelay: number;
}

export interface PetalEngine {
  isMobile: boolean;
  flowerBudget: number;
  setFlowers: (points: FlowerPoint[]) => void;
  play: () => void;
  setRecordingActive: (active: boolean, onComplete?: () => void) => void;
  setCaptions: (cap1: string, cap2: string) => void;
  dispose: () => void;
}

export function createPetalEngine(outCanvas: HTMLCanvasElement): PetalEngine {
  const isMobile = detectIsMobile();
  const flowerBudget = isMobile ? 6800 : 11200;
  const butterflyCount = isMobile ? 28 : 44;
  const starCount = isMobile ? 1600 : 3400;
  const petalCount = isMobile ? 220 : 420;
  const dustCount = isMobile ? 450 : 900;

  THREE.ColorManagement.enabled = false;

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    powerPreference: 'high-performance',
  });
  renderer.setSize(CANVAS_W, CANVAS_H, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090314');
  scene.fog = new THREE.FogExp2('#120624', 0.0085);

  const camera = new THREE.PerspectiveCamera(52, CANVAS_W / CANVAS_H, 0.1, 320);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomRes = isMobile
    ? new THREE.Vector2(CANVAS_W / 2, CANVAS_H / 2)
    : new THREE.Vector2(CANVAS_W, CANVAS_H);
  const bloom = new UnrealBloomPass(bloomRes, 0.2, 0.36, 0.86);
  composer.addPass(bloom);

  const out = outCanvas.getContext('2d')!;
  const flowerAtlas = createFlowerAtlas();
  const wingTex = createButterflyWingTexture();
  const heroWingTex = createHeroButterflyWingTexture();
  const glowTex = createGlowTexture();
  const rayTex = createLightRayTexture();
  const petalTex = createPetalTexture();

  // ---- 4x2 flower atlas shader with proximity bloom, twinkle, and helical vortex transition ----
  const flowerMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMix: { value: 0 },
      uRipple: { value: 0 },
      uAtlas: { value: flowerAtlas },
      uScale: { value: CANVAS_H / (2 * Math.tan(THREE.MathUtils.degToRad(26))) },
    },
    transparent: true,
    depthWrite: true,
    alphaTest: 0.14,
    vertexShader: `
      attribute vec3 garden, face, gColor, fColor;
      attribute float seed, gSize, fSize, fType, isFace;
      uniform float uTime, uMix, uRipple, uScale;
      varying vec3 vColor;
      varying float vSpin, vGlow, vMix, vType, vIsFace;
      void main(){
        float m = smoothstep(0., 1., clamp(uMix*1.65 - seed*.65, 0., 1.));
        // Helical swirling vortex lift-off between garden and portrait
        float swirl = sin(m * 3.14159);
        float ang = swirl * (2.6 + seed * 3.2);
        vec3 basePos = mix(garden, face, m);
        float rad = swirl * (3.2 + seed * 5.8);
        vec3 p = basePos + vec3(
          cos(ang + seed * 19.0) * rad,
          swirl * (2.8 + sin(seed * 31.0) * 3.6),
          sin(ang + seed * 17.0) * rad
        );
        // Gentle ripple wave across the heart garden
        float dist = length(garden.xz);
        p.y += sin(dist * 0.65 - uTime * 3.8) * uRipple * (1.0 - m) * 0.9;
        // Organic breeze & breathing
        p.y += sin(uTime * 1.45 + seed * 24.0) * mix(0.11, isFace > 0.5 ? 0.015 : 0.04, m);
        p.x += cos(uTime * 0.9 + seed * 18.0) * mix(0.04, 0.015, m);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;

        float dCam = max(0.8, -mv.z);
        // Flowers bloom slightly larger as the camera approaches closely in the garden
        float proxBloom = mix(1.0 + 0.55 * smoothstep(14.0, 2.5, dCam), 1.0, m);
        float ptSize = mix(gSize, fSize, m) * proxBloom * uScale / dCam;
        gl_PointSize = clamp(ptSize, 2.8, 220.0);

        vColor = mix(gColor, fColor, m);
        // Slow varied rotation in garden, calm slight variation in portrait
        float spinSpeed = (seed - 0.5) * 0.7;
        vSpin = seed * 6.283 + uTime * spinSpeed * (1.0 - m * 0.92);
        // Controlled fairy-light twinkle without blowing colours out to white
        float flicker = 0.5 + 0.5 * sin(uTime * (3.2 + seed * 6.2) + seed * 57.0);
        vGlow = mix(0.76 + 0.22 * flicker, 0.90 + 0.12 * flicker, m);
        vMix = m;
        vType = fType;
        vIsFace = isFace;
      }`,
    fragmentShader: `
      uniform sampler2D uAtlas;
      varying vec3 vColor;
      varying float vSpin, vGlow, vMix, vType, vIsFace;
      void main(){
        vec2 uv = gl_PointCoord - 0.5;
        // Keep tulips upright when settled
        float rot = mix(vSpin, vType == 1.0 ? (vSpin - 3.14159) * 0.14 : vSpin, vMix);
        float cs = cos(rot), sn = sin(rot);
        vec2 ruv = vec2(uv.x * cs - uv.y * sn, uv.x * sn + uv.y * cs) + 0.5;
        if (ruv.x < 0.0 || ruv.x > 1.0 || ruv.y < 0.0 || ruv.y > 1.0) discard;

        // 4x2 atlas cell lookup
        float idx = floor(vType + 0.5);
        float col = mod(idx, 4.0);
        float row = 1.0 - floor(idx / 4.0);
        vec2 atlasUv = vec2((col + clamp(ruv.x, 0.02, 0.98)) / 4.0, (row + clamp(ruv.y, 0.02, 0.98)) / 2.0);
        vec4 tex = texture2D(uAtlas, atlasUv);
        if (tex.a < 0.2) discard;

        // Sculpted petal relief with rich intra-flower tonal depth (never washed-out white)
        float relief = mix(0.42, 0.98, tex.r);
        vec3 deepCore = pow(max(vColor, vec3(0.001)), vec3(1.26)) * 0.78;
        vec3 vividTip = vColor * 1.04;
        vec3 petalGrad = mix(deepCore, vividTip, smoothstep(0.32, 0.92, tex.r));
        vec3 rimTint = mix(vColor, vec3(1.0, 0.82, 0.92), 0.16) * tex.g * mix(0.14, 0.05, vMix);
        vec3 baseCol = petalGrad * relief + rimTint;

        // Rich amber-gold stamen center in garden; clean natural center on face
        float centerAmt = tex.b * mix(0.78, vIsFace > 0.5 ? 0.10 : 0.36, vMix);
        vec3 gardenCenter = mix(vec3(0.96, 0.62, 0.12), vec3(0.72, 0.14, 0.42), step(0.5, mod(idx, 2.0)));
        vec3 portraitCenter = vColor * mix(0.76, 1.02, tex.g);
        vec3 finalCol = mix(baseCol, mix(gardenCenter, portraitCenter, vMix), centerAmt);

        gl_FragColor = vec4(finalCol * vGlow, tex.a);
      }`,
  });

  // ---- Twinkling multi-size starfield & bokeh dust ----
  const starPos: number[] = [];
  const starCol: number[] = [];
  const starSizes: number[] = [];
  const starSeeds: number[] = [];
  for (let i = 0; i < starCount; i++) {
    const dir = new THREE.Vector3().randomDirection().multiplyScalar(rand(45, 145));
    starPos.push(dir.x, dir.y, dir.z);
    const tint = PALETTE[Math.random() < 0.65 ? 9 : (Math.random() * PALETTE.length) | 0];
    starCol.push(
      THREE.MathUtils.lerp(1, tint.r, 0.35),
      THREE.MathUtils.lerp(1, tint.g, 0.35),
      THREE.MathUtils.lerp(1, tint.b, 0.35)
    );
    starSizes.push(Math.random() < 0.12 ? rand(1.1, 2.2) : rand(0.32, 0.82));
    starSeeds.push(Math.random());
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  starGeo.setAttribute('aColor', new THREE.Float32BufferAttribute(starCol, 3));
  starGeo.setAttribute('aSize', new THREE.Float32BufferAttribute(starSizes, 1));
  starGeo.setAttribute('aSeed', new THREE.Float32BufferAttribute(starSeeds, 1));
  const starMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uGlow: { value: glowTex } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize, aSeed;
      uniform float uTime;
      varying vec3 vColor;
      varying float vAlpha;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        float tw = 0.45 + 0.55 * sin(uTime * (1.8 + aSeed * 4.5) + aSeed * 60.0);
        gl_PointSize = clamp(aSize * 240.0 / max(1.0, -mv.z), 1.5, 22.0);
        vColor = aColor;
        vAlpha = 0.25 + 0.75 * tw;
      }`,
    fragmentShader: `
      uniform sampler2D uGlow;
      varying vec3 vColor;
      varying float vAlpha;
      void main(){
        vec4 g = texture2D(uGlow, gl_PointCoord);
        gl_FragColor = vec4(vColor, g.a * vAlpha);
      }`,
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // ---- Volumetric atmospheric horizon glow & diagonal light rays ----
  const horizonGroup = new THREE.Group();
  const rayMat = new THREE.MeshBasicMaterial({
    map: rayTex,
    color: '#ff90dc',
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const rayGeo = new THREE.PlaneGeometry(14, 34);
  const rays: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(rayGeo, rayMat.clone());
    (r.material as THREE.MeshBasicMaterial).color.set(
      ['#ff88d6', '#ffd27f', '#72e8ff', '#c28aff'][i]
    );
    r.position.set(-10 + i * 6.8, 6, -18 - i * 2);
    r.rotation.z = -0.35 + i * 0.22;
    horizonGroup.add(r);
    rays.push(r);
  }
  const hazeGeo = new THREE.PlaneGeometry(70, 22);
  const hazeMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: '#ff5eb8',
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const horizonGlow = new THREE.Sprite(hazeMat);
  horizonGlow.scale.set(42, 18, 1);
  horizonGlow.position.set(0, -1, -18);
  horizonGroup.add(horizonGlow);
  scene.add(horizonGroup);

  // ---- Floating & swirling loose flower petals (depth parallax & transitions) ----
  const pPos = new Float32Array(petalCount * 3);
  const pCol = new Float32Array(petalCount * 3);
  const pData = Array.from({ length: petalCount }, (_, i) => {
    const c = PALETTE[(Math.random() * PALETTE.length) | 0];
    pCol[i * 3] = c.r;
    pCol[i * 3 + 1] = c.g;
    pCol[i * 3 + 2] = c.b;
    return {
      angle: rand(0, Math.PI * 2),
      radius: rand(2.5, 16),
      y: rand(-6, 14),
      speed: rand(0.35, 1.1),
      drift: rand(0.6, 1.9),
      phase: rand(0, Math.PI * 2),
    };
  });
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  petalGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const petalMat = new THREE.PointsMaterial({
    map: petalTex,
    size: isMobile ? 0.58 : 0.66,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  const floatingPetals = new THREE.Points(petalGeo, petalMat);
  scene.add(floatingPetals);

  // ---- Central HERO BUTTERFLY guide + curved flight path + glowing sparkle trail ----
  const heroPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-8.5, 8.0, 9.0),
    new THREE.Vector3(-3.2, 2.2, 5.5),
    new THREE.Vector3(0.4, 0.4, 1.8),
    new THREE.Vector3(2.8, 0.9, -2.6),
    new THREE.Vector3(-0.8, 2.6, -5.2),
    new THREE.Vector3(0.2, 6.8, -1.5),
    new THREE.Vector3(4.5, 9.5, 4.0),
    new THREE.Vector3(8.5, 5.0, 1.5),
  ]);

  const heroGroup = new THREE.Group();
  const heroWingGeo = new THREE.PlaneGeometry(1.55, 1.55);
  heroWingGeo.translate(0.73, 0, 0);
  const heroWingMat = new THREE.MeshBasicMaterial({
    map: heroWingTex,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.98,
    alphaTest: 0.05,
    depthWrite: false,
  });
  const heroHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: '#80f4ff',
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const heroBodyGeo = new THREE.CapsuleGeometry(0.05, 0.58, 4, 8);
  const heroBodyMat = new THREE.MeshBasicMaterial({ color: '#1b0d2c' });
  const heroL = new THREE.Mesh(heroWingGeo, heroWingMat);
  const heroR = new THREE.Mesh(heroWingGeo, heroWingMat);
  heroL.scale.x = -1;
  const heroBody = new THREE.Mesh(heroBodyGeo, heroBodyMat);
  heroBody.rotation.z = Math.PI / 2;
  heroBody.rotation.y = Math.PI / 2;
  const heroHalo = new THREE.Sprite(heroHaloMat);
  heroHalo.scale.set(4.2, 4.2, 1);
  heroGroup.add(heroHalo, heroBody, heroL, heroR);
  heroGroup.scale.setScalar(1.35);
  scene.add(heroGroup);

  // Live glowing sparkle trail behind the Hero Butterfly
  const trailCount = 160;
  const trailPos = new Float32Array(trailCount * 3);
  const trailCol = new Float32Array(trailCount * 3);
  const trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPos, 3));
  trailGeo.setAttribute('color', new THREE.BufferAttribute(trailCol, 3));
  const trailMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.52,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const heroTrail = new THREE.Points(trailGeo, trailMat);
  scene.add(heroTrail);

  // ---- Ambient swirling fairy dust particles ----
  const dPos = new Float32Array(dustCount * 3);
  const dCol = new Float32Array(dustCount * 3);
  for (let i = 0; i < dustCount; i++) {
    const r = rand(2, 18);
    const a = rand(0, Math.PI * 2);
    dPos[i * 3] = Math.cos(a) * r;
    dPos[i * 3 + 1] = rand(-5.5, 11);
    dPos[i * 3 + 2] = Math.sin(a) * r;
    const c = PALETTE[(Math.random() * PALETTE.length) | 0];
    dCol[i * 3] = THREE.MathUtils.lerp(1, c.r, 0.55);
    dCol[i * 3 + 1] = THREE.MathUtils.lerp(1, c.g, 0.55);
    dCol[i * 3 + 2] = THREE.MathUtils.lerp(1, c.b, 0.55);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
  dustGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
  const dustMat = new THREE.PointsMaterial({
    map: glowTex,
    size: 0.34,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const fairyDust = new THREE.Points(dustGeo, dustMat);
  scene.add(fairyDust);

  // ---- Colorful swarm of detailed glowing butterflies ----
  const wingGeo = new THREE.PlaneGeometry(1.18, 1.18);
  wingGeo.translate(0.55, 0, 0);
  const bodyGeo = new THREE.CapsuleGeometry(0.036, 0.44, 4, 8);
  const bodyMat = new THREE.MeshBasicMaterial({ color: '#1b0d2a' });

  const butterflies: ButterflyEntry[] = Array.from({ length: butterflyCount }, () => {
    const group = new THREE.Group();
    const col = BUTTERFLY_COLORS[(Math.random() * BUTTERFLY_COLORS.length) | 0];
    const mat = new THREE.MeshBasicMaterial({
      map: wingTex,
      color: col,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.96,
      alphaTest: 0.05,
      depthWrite: false,
    });
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: col,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    const l = new THREE.Mesh(wingGeo, mat);
    const r = new THREE.Mesh(wingGeo, mat);
    l.scale.x = -1;
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.rotation.z = Math.PI / 2;
    body.rotation.y = Math.PI / 2;
    const halo = new THREE.Sprite(glowMat);
    halo.scale.set(2.5, 2.5, 1);
    group.add(halo, body, l, r);
    group.scale.setScalar(rand(0.58, 1.26));
    scene.add(group);
    return {
      group,
      l,
      r,
      halo,
      radius: rand(4.5, 12.2),
      y: rand(-4.8, 8.6),
      phase: rand(0, 6.28),
      speed: rand(0.2, 0.55),
      liftDelay: rand(0, 0.35),
    };
  });

  // ---- Moon ----
  const moonGeo = new THREE.SphereGeometry(2.4, 32, 16);
  const moonMat = new THREE.MeshBasicMaterial({ color: '#f0e8ff' });
  const moon = new THREE.Mesh(moonGeo, moonMat);
  moon.position.set(10, 12, -55);
  scene.add(moon);

  let flowers: THREE.Points | null = null;
  let start: number | null = null;
  let isRecording = false;
  let onRecordComplete: (() => void) | undefined;
  let cap1 = 'you said you wanted flowers.';
  let cap2 = 'every flower led me to you';
  let rafId = 0;
  let disposed = false;

  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();
  const tmpV = new THREE.Vector3();
  const tmpAhead = new THREE.Vector3();

  const renderCaption = (text: string, alpha: number, y: number) => {
    if (alpha <= 0 || !text.trim()) return;
    out.globalAlpha = alpha;
    out.font = 'italic 500 58px "Cormorant Garamond", Georgia, serif';
    out.textAlign = 'center';
    out.shadowColor = 'rgba(0,0,0,0.92)';
    out.shadowBlur = 24;
    out.fillStyle = '#fff2f8';
    out.fillText(text, CANVAS_W / 2, y, CANVAS_W - 96);
    out.globalAlpha = 1;
    out.shadowBlur = 0;
  };

  const renderFrame = (t: number) => {
    // 5-act cinematic timing matching the reference video (17.8s):
    const dive = ease(0.0, 3.0, t);         // Act 1 -> Act 2: overhead heart -> low canopy horizon
    const trackHero = ease(2.2, 6.2, t);    // Act 2: follow the Hero Butterfly through blooms
    const liftOff = ease(6.0, 8.6, t);      // Act 3: vortex lift & petal explosion
    const gather = ease(8.2, 12.6, t);      // Act 4: swirling assembly into portrait
    const hold = ease(12.6, DURATION, t);   // Act 5: emotional slow push-in reveal

    // Update Hero Butterfly position & orientation along its smooth curved path
    const heroU = THREE.MathUtils.clamp((t - 0.6) / 7.8, 0, 1);
    heroPath.getPointAt(heroU, tmpV);
    heroPath.getPointAt(Math.min(1, heroU + 0.03), tmpAhead);
    // Subtle organic bobbing
    tmpV.y += Math.sin(t * 2.8) * 0.28;
    heroGroup.position.copy(tmpV);
    heroGroup.lookAt(tmpAhead);
    heroGroup.rotation.z += Math.sin(t * 2.2) * 0.18;
    const heroFlap = Math.sin(t * 14.0) * 1.08;
    heroL.rotation.y = heroFlap;
    heroR.rotation.y = -heroFlap;
    heroGroup.visible = t < 9.8;
    heroHaloMat.opacity = (0.55 + 0.25 * Math.sin(t * 6.0)) * (1 - ease(7.8, 9.6, t));

    // Update Hero Butterfly sparkling particle trail
    const tp = trailGeo.attributes.position as THREE.BufferAttribute;
    const tc = trailGeo.attributes.color as THREE.BufferAttribute;
    for (let i = 0; i < trailCount; i++) {
      const lag = (i / trailCount) * 0.22;
      const u = THREE.MathUtils.clamp(heroU - lag, 0, 1);
      const p = heroPath.getPointAt(u);
      const spread = (i / trailCount) * 0.65;
      tp.setXYZ(
        i,
        p.x + Math.sin(i * 12.3 + t * 2.1) * spread,
        p.y + Math.cos(i * 9.7 + t * 1.8) * spread,
        p.z + Math.sin(i * 7.1 + t * 2.3) * spread
      );
      const fade = (1 - i / trailCount) * (1 - ease(7.8, 9.6, t));
      const c = i % 3 === 0 ? new THREE.Color('#7ef9ff') : i % 3 === 1 ? new THREE.Color('#ff73df') : new THREE.Color('#ffe07a');
      tc.setXYZ(i, c.r * fade, c.g * fade, c.b * fade);
    }
    tp.needsUpdate = true;
    tc.needsUpdate = true;
    heroTrail.visible = t < 9.8;

    // ---- 5-act CAMERA CHOREOGRAPHY ----
    // Act 1: Overhead heart garden spiral
    const a1 = (1 - dive) * Math.PI * 0.85;
    const overheadPos = new THREE.Vector3(Math.sin(a1) * THREE.MathUtils.lerp(4.0, 9.5, dive), THREE.MathUtils.lerp(33.0, 1.8, dive), Math.cos(a1) * THREE.MathUtils.lerp(13.5, 11.2, dive));
    const overheadLook = new THREE.Vector3(0, THREE.MathUtils.lerp(-5.0, -2.5, dive), 0);

    // Act 2: Low-angle magical horizon tracking the Hero Butterfly
    const lowPos = new THREE.Vector3(
      THREE.MathUtils.lerp(tmpV.x * 0.35 - 1.2, tmpV.x * 0.55 + 1.4, trackHero),
      -2.2 + Math.sin(t * 0.9) * 0.35,
      THREE.MathUtils.lerp(9.8, 6.8, trackHero)
    );
    const lowLook = new THREE.Vector3(
      tmpV.x * 0.72,
      Math.max(-0.4, tmpV.y * 0.65 + 0.6),
      tmpV.z * 0.4 - 4.0
    );

    // Act 3: Vortex pull-up & sweeping tilt back
    const vortexAngle = liftOff * Math.PI * 0.85;
    const vortexPos = new THREE.Vector3(
      Math.sin(vortexAngle) * 14.5,
      THREE.MathUtils.lerp(-1.2, 12.5, liftOff),
      Math.cos(vortexAngle) * 16.5 + 8.0
    );
    const vortexLook = new THREE.Vector3(0, THREE.MathUtils.lerp(0.8, 0.0, liftOff), 0);

    // Act 5: Emotional slow push-in portrait reveal
    const portraitDist = THREE.MathUtils.lerp(28.5, 24.4, hold);
    const portraitPos = new THREE.Vector3(Math.sin(t * 0.42) * 0.75, Math.sin(t * 0.28) * 0.3, portraitDist);
    const portraitLook = new THREE.Vector3(0, 0.15, 0);

    camPos.copy(overheadPos).lerp(lowPos, ease(1.8, 3.6, t));
    camTarget.copy(overheadLook).lerp(lowLook, ease(1.8, 3.6, t));

    camPos.lerp(vortexPos, liftOff);
    camTarget.lerp(vortexLook, liftOff);

    camPos.lerp(portraitPos, gather);
    camTarget.lerp(portraitLook, gather);

    camera.position.copy(camPos);
    camera.lookAt(camTarget);

    // Shader & post-processing uniforms
    flowerMat.uniforms.uTime.value = t;
    flowerMat.uniforms.uMix.value = gather;
    flowerMat.uniforms.uRipple.value = ease(4.2, 6.4, t) * (1 - ease(7.8, 9.8, t));
    starMat.uniforms.uTime.value = t;

    // Controlled bloom so flowers keep rich saturated colours while sparkles still glow
    const gardenBloom = THREE.MathUtils.lerp(0.18, 0.25, ease(2.5, 5.8, t) * (1 - ease(7.5, 9.5, t)));
    bloom.strength = THREE.MathUtils.lerp(gardenBloom, 0.08, gather);

    // Volumetric atmospheric light rays & horizon glow (strongest during low-angle garden shot)
    const rayVis = ease(1.6, 3.8, t) * (1 - ease(7.4, 9.8, t));
    horizonGroup.visible = rayVis > 0.01;
    horizonGlow.material.opacity = 0.34 * rayVis;
    rays.forEach((r, i) => {
      (r.material as THREE.MeshBasicMaterial).opacity = (0.14 + 0.08 * Math.sin(t * 1.4 + i)) * rayVis;
      r.rotation.z = -0.35 + i * 0.22 + Math.sin(t * 0.5 + i) * 0.05;
    });

    // Floating petals swirl rapidly during vortex lift-off
    const pArr = petalGeo.attributes.position as THREE.BufferAttribute;
    const vortexBoost = ease(5.6, 9.5, t) * (1 - ease(11.5, 14.0, t));
    for (let i = 0; i < petalCount; i++) {
      const d = pData[i];
      const ang = d.angle + t * d.speed * (0.4 + vortexBoost * 1.8);
      const rad = d.radius * (1 - gather * 0.18);
      const y = ((d.y + t * (d.drift + vortexBoost * 3.8)) % 22) - 6;
      pArr.setXYZ(i, Math.cos(ang) * rad, y, Math.sin(ang) * rad * (1 - gather * 0.45));
    }
    pArr.needsUpdate = true;

    // Gentle swirl on fairy dust
    fairyDust.rotation.y = t * 0.08;
    fairyDust.rotation.x = Math.sin(t * 0.2) * 0.05;
    moon.visible = t < 9.5;

    // Colorful butterfly swarm: soar across low-angle sky, then frame portrait edges gently
    for (const bf of butterflies) {
      const a = bf.phase + t * bf.speed;
      const lift = ease(2.0 + bf.liftDelay, 6.2 + bf.liftDelay, t);
      const gR = THREE.MathUtils.lerp(bf.radius, Math.max(7.2, bf.radius * 0.65 + 3.8), gather);
      const yGarden = THREE.MathUtils.lerp(-3.5, bf.y + 1.8, lift) + Math.sin(t * 2.1 + bf.phase) * 0.6;
      bf.group.position.set(
        Math.cos(a) * gR,
        yGarden,
        Math.sin(a) * gR * (1 - gather * 0.78) + gather * 0.9
      );
      bf.group.rotation.x = -0.4 + Math.sin(t * 1.4 + bf.phase) * 0.18;
      bf.group.rotation.z = Math.sin(a) * 0.25;
      const flap = Math.sin(t * 12.5 + bf.phase) * 1.08;
      bf.l.rotation.y = flap;
      bf.r.rotation.y = -flap;
      (bf.halo.material as THREE.SpriteMaterial).opacity = 0.36 + 0.18 * Math.sin(t * 5.2 + bf.phase);
    }

    composer.render();
    out.drawImage(renderer.domElement, 0, 0, CANVAS_W, CANVAS_H);

    renderCaption(cap1, ease(0.25, 1.1, t) * (1 - ease(6.4, 7.8, t)), CANVAS_H * 0.84);
    renderCaption(cap2, ease(13.0, 14.5, t), CANVAS_H * 0.92);
  };

  const loop = (now: number) => {
    if (disposed) return;
    if (flowers && start !== null) {
      const rawT = (now - start) / 1000;
      const t = isRecording ? Math.min(rawT, DURATION) : rawT;
      renderFrame(t);
      if (isRecording && rawT >= DURATION) {
        isRecording = false;
        const cb = onRecordComplete;
        onRecordComplete = undefined;
        cb?.();
      }
    }
    rafId = requestAnimationFrame(loop);
  };
  rafId = requestAnimationFrame(loop);

  const setFlowers = (points: FlowerPoint[]) => {
    const n = points.length;
    const garden: number[] = [];
    const face: number[] = [];
    const gColor: number[] = [];
    const fColor: number[] = [];
    const seed: number[] = [];
    const gSize: number[] = [];
    const fSize: number[] = [];
    const fType: number[] = [];
    const isFace: number[] = [];

    points.forEach((f, i) => {
      // 28% form the lush, bold white/blush/lavender heart border ring (matching reference 00:00)
      const isRing = i % 7 === 0 || i % 11 === 0;
      const [x, z] = isRing ? heartEdgeThick() : heartPointClustered();
      const c = isRing
        ? HEART_RING_PALETTE[(Math.random() * HEART_RING_PALETTE.length) | 0]
        : PALETTE[(Math.random() * PALETTE.length) | 0];
      // Multi-layer vertical canopy depth so close-up flowers rush dramatically past the lens
      const layerY = isRing
        ? rand(-4.8, -3.1)
        : Math.random() < 0.14
        ? rand(-2.8, -1.6) // tall hero foreground blooms
        : rand(-5.2, -3.4);
      garden.push(x, layerY, z);
      face.push(f.x, f.y, f.z);
      gColor.push(c.r, c.g, c.b);
      fColor.push(f.r, f.g, f.b);
      seed.push(Math.random());
      // Larger varied flowers inside the garden so daisies, roses, tulips, lilies shine in close-up
      gSize.push(isRing ? rand(0.65, 1.35) : Math.random() < 0.12 ? rand(1.4, 2.35) : rand(0.55, 1.28));
      fSize.push(f.size);
      fType.push(f.type);
      isFace.push(f.isFace);
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    geo.setAttribute('garden', new THREE.Float32BufferAttribute(garden, 3));
    geo.setAttribute('face', new THREE.Float32BufferAttribute(face, 3));
    geo.setAttribute('gColor', new THREE.Float32BufferAttribute(gColor, 3));
    geo.setAttribute('fColor', new THREE.Float32BufferAttribute(fColor, 3));
    geo.setAttribute('seed', new THREE.Float32BufferAttribute(seed, 1));
    geo.setAttribute('gSize', new THREE.Float32BufferAttribute(gSize, 1));
    geo.setAttribute('fSize', new THREE.Float32BufferAttribute(fSize, 1));
    geo.setAttribute('fType', new THREE.Float32BufferAttribute(fType, 1));
    geo.setAttribute('isFace', new THREE.Float32BufferAttribute(isFace, 1));

    if (flowers) {
      scene.remove(flowers);
      flowers.geometry.dispose();
    }
    flowers = new THREE.Points(geo, flowerMat);
    flowers.frustumCulled = false;
    scene.add(flowers);
  };

  return {
    isMobile,
    flowerBudget,
    setFlowers,
    play: () => {
      start = performance.now();
    },
    setRecordingActive: (active, onComplete) => {
      isRecording = active;
      onRecordComplete = onComplete;
    },
    setCaptions: (c1, c2) => {
      cap1 = c1;
      cap2 = c2;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (flowers) {
        scene.remove(flowers);
        flowers.geometry.dispose();
      }
      starGeo.dispose();
      starMat.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      rayGeo.dispose();
      rayMat.dispose();
      hazeGeo.dispose();
      hazeMat.dispose();
      moonGeo.dispose();
      moonMat.dispose();
      wingGeo.dispose();
      bodyGeo.dispose();
      bodyMat.dispose();
      heroWingGeo.dispose();
      heroWingMat.dispose();
      heroHaloMat.dispose();
      heroBodyGeo.dispose();
      heroBodyMat.dispose();
      flowerMat.dispose();
      flowerAtlas.dispose();
      wingTex.dispose();
      heroWingTex.dispose();
      glowTex.dispose();
      rayTex.dispose();
      petalTex.dispose();
      rays.forEach((r) => (r.material as THREE.Material).dispose());
      butterflies.forEach((b) => {
        (b.l.material as THREE.Material).dispose();
        (b.halo.material as THREE.Material).dispose();
      });
      composer.dispose();
      renderer.dispose();
    },
  };
}
