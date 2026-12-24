import * as THREE from 'three';

// Channel packing for the 4x2 flower atlas:
//   R = sculpted petal lighting / ambient occlusion relief (0..1)
//   G = translucent rim / specular highlight boost (0..1)
//   B = stamen / center glow mask (0..1)
//   A = crisp silhouette alpha

function drawRose(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  // Deep base occlusion disc
  const baseG = ctx.createRadialGradient(cx, cy, r * 0.1, cx, cy, r * 0.92);
  baseG.addColorStop(0, 'rgb(120, 40, 120)');
  baseG.addColorStop(0.7, 'rgb(155, 80, 0)');
  baseG.addColorStop(1, 'rgba(130, 50, 0, 0)');
  ctx.fillStyle = baseG;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.92, 0, Math.PI * 2);
  ctx.fill();

  for (let layer = 0; layer < 5; layer++) {
    const count = layer === 4 ? 4 : layer >= 2 ? 5 : 6;
    const lr = r * (0.94 - layer * 0.165);
    const rot = layer * 0.62;
    for (let i = 0; i < count; i++) {
      const a = rot + (i / count) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx + Math.cos(a) * lr * 0.34, cy + Math.sin(a) * lr * 0.34);
      ctx.rotate(a + Math.PI / 2);
      const grad = ctx.createRadialGradient(0, lr * 0.16, lr * 0.04, 0, -lr * 0.04, lr * 0.62);
      const ao = 0.44 + layer * 0.05;
      grad.addColorStop(0, `rgb(${Math.round(ao * 255)}, ${Math.round(ao * 110)}, ${Math.round((layer >= 3 ? 0.62 : 0.06) * 255)})`);
      grad.addColorStop(0.55, `rgb(${Math.round((0.8 - layer * 0.015) * 255)}, ${Math.round(0.54 * 255)}, 0)`);
      grad.addColorStop(0.88, 'rgb(242, 200, 0)');
      grad.addColorStop(1, 'rgb(168, 128, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, -lr * 0.04, lr * 0.49, lr * 0.33, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(38, 16, 0, 0.48)';
      ctx.lineWidth = r * 0.026;
      ctx.beginPath();
      ctx.arc(0, lr * 0.04, lr * 0.39, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
      ctx.restore();
    }
  }
  const cg = ctx.createRadialGradient(cx, cy, r * 0.02, cx, cy, r * 0.22);
  cg.addColorStop(0, 'rgb(255, 235, 255)');
  cg.addColorStop(0.65, 'rgb(195, 145, 175)');
  cg.addColorStop(1, 'rgba(170, 120, 40, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function drawTulip(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  const backGrad = ctx.createLinearGradient(0, r * 0.78, 0, -r * 0.9);
  backGrad.addColorStop(0, 'rgb(142, 96, 120)');
  backGrad.addColorStop(0.45, 'rgb(218, 185, 10)');
  backGrad.addColorStop(0.88, 'rgb(255, 248, 0)');
  backGrad.addColorStop(1, 'rgb(235, 225, 0)');
  ctx.fillStyle = backGrad;
  ctx.beginPath();
  ctx.moveTo(0, r * 0.8);
  ctx.bezierCurveTo(-r * 0.56, r * 0.48, -r * 0.5, -r * 0.56, 0, -r * 0.92);
  ctx.bezierCurveTo(r * 0.5, -r * 0.56, r * 0.56, r * 0.48, 0, r * 0.8);
  ctx.fill();

  for (const dir of [-1, 1]) {
    const pg = ctx.createLinearGradient(0, r * 0.76, dir * r * 0.72, -r * 0.56);
    pg.addColorStop(0, 'rgb(122, 82, 130)');
    pg.addColorStop(0.4, 'rgb(212, 182, 12)');
    pg.addColorStop(0.86, 'rgb(255, 245, 0)');
    pg.addColorStop(1, 'rgb(225, 200, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.82);
    ctx.bezierCurveTo(dir * r * 0.86, r * 0.64, dir * r * 0.96, -r * 0.2, dir * r * 0.46, -r * 0.78);
    ctx.bezierCurveTo(dir * r * 0.24, -r * 0.36, dir * r * 0.1, r * 0.08, 0, r * 0.82);
    ctx.fill();
    ctx.strokeStyle = 'rgba(65, 38, 0, 0.3)';
    ctx.lineWidth = r * 0.024;
    ctx.stroke();
  }
  const bg = ctx.createRadialGradient(0, r * 0.52, r * 0.02, 0, r * 0.52, r * 0.38);
  bg.addColorStop(0, 'rgb(245, 225, 255)');
  bg.addColorStop(1, 'rgba(170, 150, 0, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.arc(0, r * 0.52, r * 0.38, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDaisy(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const petals = 16;
  for (let pass = 0; pass < 2; pass++) {
    const count = 8;
    for (let i = 0; i < count; i++) {
      const a = ((i * 2 + pass) / petals) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const grad = ctx.createLinearGradient(r * 0.16, 0, r * 0.98, 0);
      grad.addColorStop(0, pass === 0 ? 'rgb(122, 84, 14)' : 'rgb(142, 98, 14)');
      grad.addColorStop(0.32, 'rgb(208, 168, 0)');
      grad.addColorStop(0.84, 'rgb(242, 214, 0)');
      grad.addColorStop(1, 'rgb(192, 168, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(r * 0.16, 0);
      ctx.quadraticCurveTo(r * 0.58, -r * 0.17, r * 0.97, 0);
      ctx.quadraticCurveTo(r * 0.58, r * 0.17, r * 0.16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(65, 38, 0, 0.36)';
      ctx.lineWidth = r * 0.018;
      ctx.beginPath();
      ctx.moveTo(r * 0.22, 0);
      ctx.lineTo(r * 0.86, 0);
      ctx.stroke();
      ctx.restore();
    }
  }
  const cg = ctx.createRadialGradient(cx, cy, r * 0.03, cx, cy, r * 0.3);
  cg.addColorStop(0, 'rgb(255, 235, 255)');
  cg.addColorStop(0.6, 'rgb(230, 195, 255)');
  cg.addColorStop(0.88, 'rgb(175, 135, 195)');
  cg.addColorStop(1, 'rgba(145, 110, 120, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.3, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 24; i++) {
    const da = i * 2.39996;
    const dr = Math.sqrt(i / 24) * r * 0.22;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 240, 255, 0.72)' : 'rgba(120, 80, 255, 0.65)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(da) * dr, cy + Math.sin(da) * dr, r * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCherryBlossom(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    const pg = ctx.createRadialGradient(0, r * 0.28, r * 0.03, 0, r * 0.56, r * 0.56);
    pg.addColorStop(0, 'rgb(152, 108, 130)');
    pg.addColorStop(0.38, 'rgb(228, 206, 15)');
    pg.addColorStop(0.88, 'rgb(255, 252, 0)');
    pg.addColorStop(1, 'rgb(224, 214, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.06);
    ctx.bezierCurveTo(-r * 0.38, r * 0.24, -r * 0.52, r * 0.82, -r * 0.14, r * 0.94);
    ctx.quadraticCurveTo(0, r * 0.74, r * 0.14, r * 0.94);
    ctx.bezierCurveTo(r * 0.52, r * 0.82, r * 0.38, r * 0.24, 0, r * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(110, 72, 0, 0.2)';
    ctx.lineWidth = r * 0.014;
    ctx.beginPath();
    ctx.moveTo(0, r * 0.14);
    ctx.lineTo(0, r * 0.7);
    ctx.moveTo(-r * 0.06, r * 0.24);
    ctx.lineTo(-r * 0.2, r * 0.64);
    ctx.moveTo(r * 0.06, r * 0.24);
    ctx.lineTo(r * 0.2, r * 0.64);
    ctx.stroke();
    ctx.restore();
  }
  // Radiating stamens
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(240, 210, 255, 0.85)';
    ctx.lineWidth = r * 0.016;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * r * 0.24, cy + Math.sin(a) * r * 0.24);
    ctx.stroke();
    ctx.fillStyle = 'rgb(255, 245, 255)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r * 0.26, cy + Math.sin(a) * r * 0.26, r * 0.028, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawOrchid(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.translate(cx, cy);
  // 3 pointed outer sepals
  const sepals = [-Math.PI / 2, Math.PI / 6 + 0.25, Math.PI - Math.PI / 6 - 0.25];
  for (const a of sepals) {
    ctx.save();
    ctx.rotate(a);
    const sg = ctx.createLinearGradient(0, 0, r * 0.9, 0);
    sg.addColorStop(0, 'rgb(165, 118, 60)');
    sg.addColorStop(0.6, 'rgb(235, 212, 0)');
    sg.addColorStop(1, 'rgb(255, 248, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(r * 0.48, -r * 0.26, r * 0.92, 0);
    ctx.quadraticCurveTo(r * 0.48, r * 0.26, 0, 0);
    ctx.fill();
    ctx.restore();
  }
  // 2 broad rounded lateral butterfly petals
  for (const dir of [-1, 1]) {
    const wg = ctx.createRadialGradient(dir * r * 0.24, -r * 0.06, r * 0.04, dir * r * 0.42, -r * 0.06, r * 0.56);
    wg.addColorStop(0, 'rgb(172, 128, 80)');
    wg.addColorStop(0.5, 'rgb(238, 224, 15)');
    wg.addColorStop(0.92, 'rgb(255, 250, 0)');
    wg.addColorStop(1, 'rgb(210, 190, 0)');
    ctx.fillStyle = wg;
    ctx.beginPath();
    ctx.ellipse(dir * r * 0.44, -r * 0.06, r * 0.46, r * 0.34, dir * -0.22, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sculpted glowing labellum throat
  const lg = ctx.createRadialGradient(0, r * 0.18, r * 0.03, 0, r * 0.18, r * 0.34);
  lg.addColorStop(0, 'rgb(255, 245, 255)');
  lg.addColorStop(0.55, 'rgb(210, 170, 255)');
  lg.addColorStop(1, 'rgba(130, 80, 180, 0)');
  ctx.fillStyle = lg;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.16, r * 0.26, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawLily(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    const pg = ctx.createLinearGradient(0, 0, r * 0.96, 0);
    pg.addColorStop(0, 'rgb(160, 118, 120)');
    pg.addColorStop(0.35, 'rgb(232, 212, 10)');
    pg.addColorStop(0.86, 'rgb(255, 252, 0)');
    pg.addColorStop(1, 'rgb(230, 218, 0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(r * 0.36, -r * 0.28, r * 0.72, -r * 0.24, r * 0.98, 0);
    ctx.bezierCurveTo(r * 0.72, r * 0.24, r * 0.36, r * 0.28, 0, 0);
    ctx.fill();
    // Bright luminous midrib
    ctx.strokeStyle = 'rgba(255, 255, 160, 0.72)';
    ctx.lineWidth = r * 0.028;
    ctx.beginPath();
    ctx.moveTo(r * 0.1, 0);
    ctx.lineTo(r * 0.84, 0);
    ctx.stroke();
    ctx.restore();
  }
  const cg = ctx.createRadialGradient(cx, cy, r * 0.02, cx, cy, r * 0.24);
  cg.addColorStop(0, 'rgb(255, 250, 255)');
  cg.addColorStop(0.7, 'rgb(225, 195, 255)');
  cg.addColorStop(1, 'rgba(180, 140, 200, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.24, 0, Math.PI * 2);
  ctx.fill();
}

function drawHydrangea(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  const florets: Array<[number, number, number]> = [
    [0, 0, 0.34],
    [0.42, -0.1, 0.31],
    [-0.42, -0.08, 0.31],
    [0.22, -0.4, 0.3],
    [-0.22, -0.38, 0.3],
    [0.24, 0.38, 0.3],
    [-0.24, 0.38, 0.3],
  ];
  florets.forEach(([ox, oy, fs], idx) => {
    const fx = cx + ox * r;
    const fy = cy + oy * r;
    const fr = r * fs;
    for (let p = 0; p < 4; p++) {
      const a = (p / 4) * Math.PI * 2 + idx * 0.45;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(a);
      const fg = ctx.createRadialGradient(0, fr * 0.38, fr * 0.04, 0, fr * 0.54, fr * 0.56);
      fg.addColorStop(0, 'rgb(155, 118, 45)');
      fg.addColorStop(0.55, 'rgb(235, 218, 12)');
      fg.addColorStop(1, 'rgb(255, 250, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.ellipse(0, fr * 0.48, fr * 0.36, fr * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = 'rgb(255, 240, 255)';
    ctx.beginPath();
    ctx.arc(fx, fy, fr * 0.14, 0, Math.PI * 2);
    ctx.fill();
  });
}

function drawFantasyBloom(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  // Outer star glow halo
  const halo = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r * 0.96);
  halo.addColorStop(0, 'rgba(255, 248, 255, 0.95)');
  halo.addColorStop(0.45, 'rgba(235, 210, 40, 0.35)');
  halo.addColorStop(1, 'rgba(180, 140, 0, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.96, 0, Math.PI * 2);
  ctx.fill();

  for (let pass = 0; pass < 2; pass++) {
    const count = 8;
    const pr = pass === 0 ? r * 0.95 : r * 0.68;
    const rot = pass * (Math.PI / 8);
    for (let i = 0; i < count; i++) {
      const a = rot + (i / count) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const pg = ctx.createLinearGradient(0, 0, pr, 0);
      pg.addColorStop(0, 'rgb(255, 240, 210)');
      pg.addColorStop(0.55, 'rgb(248, 232, 20)');
      pg.addColorStop(1, 'rgb(255, 255, 0)');
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(pr * 0.45, -pr * (pass === 0 ? 0.2 : 0.24), pr, 0);
      ctx.quadraticCurveTo(pr * 0.45, pr * (pass === 0 ? 0.2 : 0.24), 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  const core = ctx.createRadialGradient(cx, cy, r * 0.02, cx, cy, r * 0.25);
  core.addColorStop(0, 'rgb(255, 255, 255)');
  core.addColorStop(0.7, 'rgb(255, 240, 255)');
  core.addColorStop(1, 'rgba(255, 215, 255, 0)');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.25, 0, Math.PI * 2);
  ctx.fill();
}

export function createFlowerAtlas(): THREE.CanvasTexture {
  const cols = 4;
  const rows = 2;
  const cell = 256;
  const c = document.createElement('canvas');
  c.width = cols * cell;
  c.height = rows * cell;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  const drawers = [
    drawRose,
    drawTulip,
    drawDaisy,
    drawCherryBlossom,
    drawOrchid,
    drawLily,
    drawHydrangea,
    drawFantasyBloom,
  ];
  drawers.forEach((draw, i) => {
    const col = i % cols;
    const row = Math.floor(i / cols);
    draw(ctx, (col + 0.5) * cell, (row + 0.5) * cell, cell * 0.455);
  });

  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createButterflyWingTexture(): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(12, 126);
  ctx.bezierCurveTo(22, 38, 152, 6, 232, 38);
  ctx.bezierCurveTo(248, 56, 240, 110, 198, 128);
  ctx.bezierCurveTo(164, 144, 108, 138, 60, 136);
  ctx.bezierCurveTo(122, 146, 182, 168, 168, 218);
  ctx.bezierCurveTo(152, 248, 82, 248, 42, 212);
  ctx.bezierCurveTo(18, 186, 10, 154, 12, 126);
  ctx.closePath();

  const grad = ctx.createRadialGradient(28, 128, 6, 124, 120, 224);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.32, 'rgba(255,255,255,0.95)');
  grad.addColorStop(0.7, 'rgba(240,238,255,0.88)');
  grad.addColorStop(0.92, 'rgba(185,180,220,0.82)');
  grad.addColorStop(1, 'rgba(90,70,120,0.6)');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  ctx.strokeStyle = 'rgba(22, 8, 36, 0.78)';
  ctx.lineWidth = 22;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(25, 10, 44, 0.56)';
  ctx.lineWidth = 3.2;
  const veins: Array<[[number, number], [number, number], [number, number]]> = [
    [[22, 124], [112, 66], [220, 42]],
    [[22, 124], [126, 90], [230, 74]],
    [[22, 124], [130, 112], [216, 112]],
    [[26, 132], [98, 158], [158, 192]],
    [[26, 132], [74, 178], [124, 226]],
    [[26, 132], [46, 184], [68, 230]],
  ];
  for (const [p0, p1, p2] of veins) {
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    ctx.stroke();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  const spots: Array<[number, number, number]> = [
    [214, 48, 5.2], [222, 68, 5.8], [218, 90, 5.2], [204, 110, 4.6],
    [186, 124, 4.2], [152, 188, 4.8], [142, 208, 4.6], [122, 222, 4.2], [96, 228, 3.8],
  ];
  for (const [sx, sy, sr] of spots) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

// Iridescent stained-glass wing texture for the central Hero Butterfly guide
export function createHeroButterflyWingTexture(): THREE.CanvasTexture {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, s, s);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(24, 252);
  ctx.bezierCurveTo(44, 72, 304, 12, 464, 76);
  ctx.bezierCurveTo(498, 112, 480, 220, 396, 256);
  ctx.bezierCurveTo(328, 288, 216, 276, 120, 272);
  ctx.bezierCurveTo(244, 292, 364, 336, 336, 436);
  ctx.bezierCurveTo(304, 496, 164, 496, 84, 424);
  ctx.bezierCurveTo(36, 372, 20, 308, 24, 252);
  ctx.closePath();

  // Electric blue -> cyan -> magenta -> golden-coral stained glass gradient
  const grad = ctx.createLinearGradient(24, 60, 460, 420);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.22, '#7ef9ff');
  grad.addColorStop(0.5, '#4da6ff');
  grad.addColorStop(0.76, '#ff4fd8');
  grad.addColorStop(0.92, '#ffba52');
  grad.addColorStop(1, '#4a1268');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.clip();

  // Luminous upper highlight splash
  const splash = ctx.createRadialGradient(180, 160, 10, 180, 160, 200);
  splash.addColorStop(0, 'rgba(255,255,255,0.85)');
  splash.addColorStop(0.45, 'rgba(130,245,255,0.45)');
  splash.addColorStop(1, 'rgba(130,245,255,0)');
  ctx.fillStyle = splash;
  ctx.fillRect(0, 0, s, s);

  // Dark stained-glass border
  ctx.strokeStyle = 'rgba(24, 8, 44, 0.85)';
  ctx.lineWidth = 38;
  ctx.stroke();

  // Golden-white delicate veins
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.82)';
  ctx.lineWidth = 5;
  const veins: Array<[[number, number], [number, number], [number, number]]> = [
    [[44, 248], [224, 132], [440, 84]],
    [[44, 248], [252, 180], [460, 148]],
    [[44, 248], [260, 224], [432, 224]],
    [[52, 264], [196, 316], [316, 384]],
    [[52, 264], [148, 356], [248, 452]],
    [[52, 264], [92, 368], [136, 460]],
  ];
  for (const [p0, p1, p2] of veins) {
    ctx.beginPath();
    ctx.moveTo(p0[0], p0[1]);
    ctx.quadraticCurveTo(p1[0], p1[1], p2[0], p2[1]);
    ctx.stroke();
  }

  // Glowing outer margin star-spots
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#a8f8ff';
  ctx.shadowBlur = 12;
  const spots: Array<[number, number, number]> = [
    [428, 96, 10], [444, 136, 11], [436, 180, 10], [408, 220, 9],
    [372, 248, 8], [304, 376, 9], [284, 416, 9], [244, 444, 8], [192, 456, 7],
  ];
  for (const [sx, sy, sr] of spots) {
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.28, 'rgba(255,240,255,0.45)');
  g.addColorStop(0.65, 'rgba(255,200,255,0.12)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createLightRayTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0.45)');
  g.addColorStop(0.4, 'rgba(255,220,245,0.2)');
  g.addColorStop(1, 'rgba(255,200,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, 0);
  ctx.lineTo(w * 0.64, 0);
  ctx.lineTo(w * 0.98, h);
  ctx.lineTo(w * 0.02, h);
  ctx.closePath();
  ctx.fill();
  // Soften edges with radial overlay
  ctx.globalCompositeOperation = 'destination-in';
  const hg = ctx.createLinearGradient(0, 0, w, 0);
  hg.addColorStop(0, 'rgba(0,0,0,0)');
  hg.addColorStop(0.35, 'rgba(0,0,0,1)');
  hg.addColorStop(0.65, 'rgba(0,0,0,1)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg;
  ctx.fillRect(0, 0, w, h);
  return new THREE.CanvasTexture(c);
}

export function createPetalTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.save();
  ctx.translate(64, 64);
  const g = ctx.createRadialGradient(-8, -10, 4, 0, 0, 52);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.65, 'rgba(255,245,250,0.9)');
  g.addColorStop(1, 'rgba(255,220,240,0.15)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.bezierCurveTo(38, -28, 42, 26, 0, 48);
  ctx.bezierCurveTo(-42, 26, -38, -28, 0, -48);
  ctx.fill();
  ctx.restore();
  return new THREE.CanvasTexture(c);
}
