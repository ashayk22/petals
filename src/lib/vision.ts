import * as THREE from 'three';

export interface FlowerPoint {
  x: number;
  y: number;
  z: number;
  r: number;
  g: number;
  b: number;
  size: number;
  type: number;
  isFace: number;
}

type Poly = Array<[number, number]>;

interface FaceZones {
  faceOval: Poly;
  detail: Poly[];
}

const MP_VER = '0.10.14';
const MP_BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MP_VER}`;

const FACE_OVAL = [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109];
const LEFT_EYE = [33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246];
const RIGHT_EYE = [362,382,381,380,374,373,390,249,263,466,388,387,386,385,384,398];
const LIPS_OUTER = [61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185];
const LEFT_BROW = [70,63,105,66,107,55,65,52,53,46];
const RIGHT_BROW = [300,293,334,296,336,285,295,282,283,276];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let visionPromise: Promise<{ mod: any; vision: any }> | null = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let segmenter: any = null;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
let landmarker: any = null;

async function getVision() {
  if (!visionPromise) {
    visionPromise = (async () => {
      const url = `${MP_BASE}/vision_bundle.mjs`;
      const mod = await import(/* webpackIgnore: true */ url);
      const vision = await mod.FilesetResolver.forVisionTasks(`${MP_BASE}/wasm`);
      return { mod, vision };
    })();
  }
  return visionPromise;
}

async function personMask(canvas: HTMLCanvasElement): Promise<((x: number, y: number) => boolean) | null> {
  try {
    if (!segmenter) {
      const { mod, vision } = await getVision();
      segmenter = await mod.ImageSegmenter.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite',
        },
        runningMode: 'IMAGE',
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      });
    }
    const res = segmenter.segment(canvas);
    const m = res.confidenceMasks[0];
    const data: Float32Array = m.getAsFloat32Array().slice();
    const mw: number = m.width;
    const mh: number = m.height;
    res.close();
    return (x: number, y: number) => {
      const iy = Math.min(mh - 1, Math.max(0, (y / canvas.height) * mh | 0));
      const ix = Math.min(mw - 1, Math.max(0, (x / canvas.width) * mw | 0));
      return data[iy * mw + ix] > 0.5;
    };
  } catch (err) {
    console.warn('Background removal unavailable, using oval crop', err);
    return null;
  }
}

async function detectFaceZones(canvas: HTMLCanvasElement): Promise<FaceZones | null> {
  try {
    if (!landmarker) {
      const { mod, vision } = await getVision();
      landmarker = await mod.FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task',
        },
        runningMode: 'IMAGE',
        numFaces: 1,
      });
    }
    const res = landmarker.detect(canvas);
    if (!res.faceLandmarks || !res.faceLandmarks.length) return null;
    const lm: Array<{ x: number; y: number }> = res.faceLandmarks[0];
    const toPoly = (idx: number[]): Poly => idx.map((i) => [lm[i].x * canvas.width, lm[i].y * canvas.height]);
    const expandPoly = (poly: Poly, f: number): Poly => {
      let cx = 0;
      let cy = 0;
      for (const [px, py] of poly) {
        cx += px;
        cy += py;
      }
      cx /= poly.length;
      cy /= poly.length;
      return poly.map(([px, py]) => [cx + (px - cx) * f, cy + (py - cy) * f]);
    };
    return {
      faceOval: expandPoly(toPoly(FACE_OVAL), 1.05),
      detail: [
        expandPoly(toPoly(LEFT_EYE), 1.48),
        expandPoly(toPoly(RIGHT_EYE), 1.48),
        expandPoly(toPoly(LIPS_OUTER), 1.28),
        expandPoly(toPoly(LEFT_BROW), 1.24),
        expandPoly(toPoly(RIGHT_BROW), 1.24),
      ],
    };
  } catch (err) {
    console.warn('Face landmarks unavailable, using heuristic face zone', err);
    return null;
  }
}

function pointInPoly(x: number, y: number, poly: Poly): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

const JEWEL_ACCENTS: Array<[number, number, number]> = [
  [0.98, 0.18, 0.56], // vivid hot pink
  [0.72, 0.20, 0.96], // rich violet
  [1.0, 0.48, 0.18],  // warm tangerine-coral
  [0.92, 0.12, 0.36], // deep ruby-crimson
  [0.16, 0.56, 1.0],  // electric sapphire blue
  [0.05, 0.80, 0.94], // jewel cyan
  [1.0, 0.74, 0.14],  // marigold gold
];

const FACE_SHADOW_ACCENTS: Array<[number, number, number]> = [
  [0.94, 0.42, 0.66], // soft rose
  [0.78, 0.48, 0.94], // gentle lavender
  [1.0, 0.62, 0.44],  // warm peach-coral
];

function gradePixel(r: number, g: number, b: number, isFace: boolean, hash: number): [number, number, number] {
  let rgb: [number, number, number] = [r / 255, g / 255, b / 255];
  const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];

  const isSkinLike =
    isFace ||
    (rgb[0] > rgb[1] &&
      rgb[1] >= rgb[2] * 0.84 &&
      rgb[0] - rgb[2] > 0.05 &&
      rgb[0] - rgb[2] < 0.52 &&
      lum > 0.2 &&
      lum < 0.94);

  if (isSkinLike) {
    // Recognizable, rich warm peach-rose skin with subtle artistic color depth (never white/grey/flat)
    const sat = 1.08;
    const contrast = 1.1;
    rgb = [
      (lum + (rgb[0] - lum) * sat - 0.5) * contrast + 0.5,
      (lum + (rgb[1] - lum) * sat - 0.5) * contrast + 0.5,
      (lum + (rgb[2] - lum) * sat - 0.5) * contrast + 0.5,
    ];
    rgb[0] *= 0.98;
    rgb[1] *= 0.98;
    rgb[2] *= 1.03;

    // Gentle artistic chromatic tint in deeper shadows (plum/rose/coral) while keeping bright skin natural
    const shadow = Math.max(0, 1 - lum * 2.2);
    const fAcc = FACE_SHADOW_ACCENTS[Math.floor(hash * FACE_SHADOW_ACCENTS.length) % FACE_SHADOW_ACCENTS.length];
    const tintAmt = shadow * 0.18;
    rgb[0] = rgb[0] * (1 - tintAmt) + fAcc[0] * (0.35 + lum * 0.55) * tintAmt;
    rgb[1] = rgb[1] * (1 - tintAmt) + fAcc[1] * (0.30 + lum * 0.55) * tintAmt;
    rgb[2] = rgb[2] * (1 - tintAmt) + fAcc[2] * (0.38 + lum * 0.55) * tintAmt;
  } else {
    // Vibrant, multi-hue floral mosaic on hair & clothes (richer pinks, violets, blues, corals, golds)
    const sat = 1.32;
    const contrast = 1.14;
    rgb = [
      (lum + (rgb[0] - lum) * sat - 0.5) * contrast + 0.5,
      (lum + (rgb[1] - lum) * sat - 0.5) * contrast + 0.5,
      (lum + (rgb[2] - lum) * sat - 0.5) * contrast + 0.5,
    ];
    const accent = JEWEL_ACCENTS[Math.floor(hash * JEWEL_ACCENTS.length) % JEWEL_ACCENTS.length];
    const colorMask = Math.max(0.18, 1 - lum * 1.45);
    const mixAmt = colorMask * (0.38 + (hash % 0.28));
    rgb[0] = rgb[0] * (1 - mixAmt) + accent[0] * (0.48 + lum * 0.45) * mixAmt;
    rgb[1] = rgb[1] * (1 - mixAmt) + accent[1] * (0.42 + lum * 0.45) * mixAmt;
    rgb[2] = rgb[2] * (1 - mixAmt) + accent[2] * (0.52 + lum * 0.45) * mixAmt;
  }

  return [
    THREE.MathUtils.clamp(rgb[0], 0, 0.96),
    THREE.MathUtils.clamp(rgb[1], 0, 0.96),
    THREE.MathUtils.clamp(rgb[2], 0, 0.96),
  ];
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export async function samplePhotoToFlowers(file: File, flowerBudget: number): Promise<FlowerPoint[]> {
  const img = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = 640 / Math.max(img.width, img.height);
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * k);
  c.height = Math.round(img.height * k);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, c.width, c.height);

  const oval = (x: number, y: number) =>
    ((x / c.width - 0.5) / 0.48) ** 2 + ((y / c.height - 0.5) / 0.5) ** 2 < 1;

  const [maskFn, faceZones] = await Promise.all([personMask(c), detectFaceZones(c)]);
  let inside = maskFn || oval;

  const measure = () => {
    let x0 = c.width;
    let x1 = 0;
    let y0 = c.height;
    let y1 = 0;
    let area = 0;
    for (let y = 0; y < c.height; y += 2) {
      for (let x = 0; x < c.width; x += 2) {
        if (inside(x, y)) {
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
          y0 = Math.min(y0, y);
          y1 = Math.max(y1, y);
          area += 4;
        }
      }
    }
    return { x0, x1, y0, y1, area };
  };

  let b = measure();
  if (b.area < c.width * c.height * 0.08) {
    inside = oval;
    b = measure();
  }

  const scale = Math.min(13.2 / Math.max(1, b.x1 - b.x0), 20.4 / Math.max(1, b.y1 - b.y0));
  const px = g.getImageData(0, 0, c.width, c.height).data;

  const fcx = (b.x0 + b.x1) * 0.5;
  const fcy = b.y0 + (b.y1 - b.y0) * 0.36;
  const frx = (b.x1 - b.x0) * 0.28;
  const fry = (b.y1 - b.y0) * 0.25;

  const zoneOf = (x: number, y: number): 0 | 1 | 2 => {
    if (faceZones) {
      for (const poly of faceZones.detail) {
        if (pointInPoly(x, y, poly)) return 2;
      }
      if (pointInPoly(x, y, faceZones.faceOval)) return 1;
      return 0;
    }
    const d = ((x - fcx) / Math.max(1, frx)) ** 2 + ((y - fcy) / Math.max(1, fry)) ** 2;
    return d < 1.0 ? 1 : 0;
  };

  const baseStep = Math.max(3.2, Math.sqrt(b.area / flowerBudget) * 1.12);
  const bodyStep = baseStep * 1.44;
  const faceStep = baseStep * 0.74;
  const detailStep = baseStep * 0.46;

  const pts: FlowerPoint[] = [];
  const sampleAt = (
    x: number,
    y: number,
    step: number,
    sizeMul: number,
    zJit: number,
    isFace: boolean,
    typePool: number[]
  ) => {
    const ix = x | 0;
    const iy = y | 0;
    if (ix < 0 || ix >= c.width || iy < 0 || iy >= c.height) return;
    if (!inside(ix, iy)) return;
    const i = (iy * c.width + ix) * 4;
    const hash = Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1;
    const rgb = gradePixel(px[i], px[i + 1], px[i + 2], isFace, hash);
    const shade = isFace ? rand(0.95, 1.05) : rand(0.84, 1.18);
    pts.push({
      x: (x - (b.x0 + b.x1) / 2) * scale,
      y: -(y - (b.y0 + b.y1) / 2) * scale,
      z: rand(-zJit, zJit) + (isFace ? 0.16 : 0),
      r: rgb[0] * shade,
      g: rgb[1] * shade,
      b: rgb[2] * shade,
      size: step * scale * sizeMul,
      type: typePool[(Math.random() * typePool.length) | 0],
      isFace: isFace ? 1 : 0,
    });
  };

  // Hair & clothes: all 8 rich flower types, clearly visible & colorful
  let row = 0;
  for (let y = b.y0; y <= b.y1; y += bodyStep * 0.86, row++) {
    for (let x = b.x0 + (row % 2) * bodyStep * 0.5; x <= b.x1; x += bodyStep) {
      if (zoneOf(x, y) === 0) sampleAt(x, y, bodyStep, 1.48, 0.25, false, [0, 1, 2, 3, 4, 5, 6, 7]);
    }
  }

  // Face interior: smaller sharper roses, cherry blossoms, hydrangeas, daisies
  row = 0;
  for (let y = b.y0; y <= b.y1; y += faceStep * 0.86, row++) {
    for (let x = b.x0 + (row % 2) * faceStep * 0.5; x <= b.x1; x += faceStep) {
      if (zoneOf(x, y) === 1) sampleAt(x, y, faceStep, 1.24, 0.045, true, [0, 3, 6, 2]);
    }
  }

  // Eyes, brows, lips: ultra-fine micro-petals for razor recognition
  if (faceZones) {
    row = 0;
    for (let y = b.y0; y <= b.y1; y += detailStep * 0.86, row++) {
      for (let x = b.x0 + (row % 2) * detailStep * 0.5; x <= b.x1; x += detailStep) {
        if (zoneOf(x, y) === 2) sampleAt(x, y, detailStep, 1.16, 0.02, true, [0, 3]);
      }
    }
  }

  return pts;
}
