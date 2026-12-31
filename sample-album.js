// Synthetic sample album: every scene is drawn locally on a canvas. No network, no dependencies.

const freeze = (o) => Object.freeze({ ...o, palette: Object.freeze([...o.palette]) });

export const SAMPLE_ALBUM_META = Object.freeze([
  freeze({
    id: 'summer-1995-beach', title: 'Daytona Beach Sunset',
    caption: 'Summer 1995: the whole family on the boardwalk watching the sunset melt into the ocean.',
    sourceName: 'sample-daytona-sunset.jpg', pageLabel: 'Page 1', width: 960, height: 640,
    sceneKind: 'sunset', palette: ['#ffb36b', '#ff7a59', '#c0476b', '#4a3768', '#1f2548'],
  }),
  freeze({
    id: 'peach-cobbler-recipe', title: "Grandma's Peach Cobbler",
    caption: 'A handwritten recipe card smelling of cinnamon and warm sugar, stained with love.',
    sourceName: 'sample-peach-cobbler.jpg', pageLabel: 'Page 2', width: 960, height: 720,
    sceneKind: 'recipe', palette: ['#fbf3df', '#e9d9ae', '#d9776a', '#f2a65a', '#5b3a29'],
  }),
  freeze({
    id: 'rainbow-house-drawing', title: "Maezie's Rainbow House",
    caption: 'A crayon drawing saved from the fridge: a wobbly house under a giant rainbow and sun.',
    sourceName: 'sample-rainbow-house.jpg', pageLabel: 'Page 3', width: 960, height: 720,
    sceneKind: 'drawing', palette: ['#fffdf5', '#e63946', '#f4a259', '#ffd23f', '#4caf50', '#3a86ff', '#9b5de5'],
  }),
  freeze({
    id: 'mountain-road-trip', title: 'Blue Ridge Overlook 1988',
    caption: 'The station wagon road trip, with autumn leaves glowing along the winding mountain road.',
    sourceName: 'sample-blue-ridge.jpg', pageLabel: 'Page 4', width: 960, height: 640,
    sceneKind: 'mountain', palette: ['#f6d7a7', '#e08e45', '#a6502d', '#5a4a6a', '#2f3a52'],
  }),
  freeze({
    id: 'birthday-polaroid', title: 'Backyard Birthday Cake',
    caption: 'Seven candles, paper hats, and one slightly crooked Polaroid snapshot of the party.',
    sourceName: 'sample-birthday-polaroid.jpg', pageLabel: 'Page 5', width: 760, height: 880,
    sceneKind: 'polaroid', palette: ['#f3ead8', '#ffd6a5', '#ff8fab', '#7bb6e0', '#6b4a3a'],
  }),
  freeze({
    id: 'old-town-postcard', title: 'Harbor Town Postcard 1974',
    caption: 'A sepia harbor postcard stamped July 1974, lighthouse standing guard over the boats.',
    sourceName: 'sample-harbor-postcard.jpg', pageLabel: 'Page 6', width: 960, height: 640,
    sceneKind: 'postcard', palette: ['#f1e2c0', '#d8bf8c', '#a98557', '#6e4e31', '#3e2c1c']
  }),
]);

function rngFrom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  throw new Error('Sample album needs a browser canvas.');
}

function toJpeg(canvas) {
  if (typeof canvas.convertToBlob === 'function') {
    return canvas.convertToBlob({ type: 'image/jpeg', quality: 0.88 });
  }
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('JPEG encoding failed.'))), 'image/jpeg', 0.88);
  });
}

function grain(ctx, w, h, seed, amount = 0.05, dark = '60,40,20') {
  const r = rngFrom(seed);
  const n = Math.floor((w * h) / 90);
  for (let i = 0; i < n; i++) {
    ctx.fillStyle = `rgba(${dark},${(r() * amount).toFixed(3)})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 1.6, 1 + r() * 1.6);
  }
}

function vignette(ctx, w, h, strength = 0.35) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(20,10,0,${strength})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function vGradient(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, x, y, radius, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawSunset(ctx, w, h) {
  const r = rngFrom(1995);
  const horizon = h * 0.58;
  vGradient(ctx, w, horizon, [[0, '#2b2a5e'], [0.35, '#8a3f7a'], [0.65, '#ff7a59'], [1, '#ffd08a']]);
  glow(ctx, w * 0.62, horizon, 360, 'rgba(255,230,160,0.85)');
  ctx.fillStyle = '#fff1c4';
  ctx.beginPath();
  ctx.arc(w * 0.62, horizon - 6, 58, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = `rgba(255,190,150,${0.25 + r() * 0.2})`;
    const y = 70 + i * 48 + r() * 20;
    roundRect(ctx, r() * w * 0.6, y, 220 + r() * 260, 12 + r() * 8, 8);
    ctx.fill();
  }
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, '#f08a6a');
  sea.addColorStop(0.3, '#7a4a7e');
  sea.addColorStop(1, '#1f2548');
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, w, h - horizon);
  for (let i = 0; i < 40; i++) {
    const y = horizon + 6 + i * ((h - horizon) / 40);
    const len = 140 * (1 - i / 55) + r() * 30;
    ctx.fillStyle = `rgba(255,225,160,${0.5 - i / 90})`;
    ctx.fillRect(w * 0.62 - len / 2 + (r() - 0.5) * 30, y, len, 2 + i / 14);
  }
  // boardwalk and silhouettes
  const deck = h * 0.84;
  ctx.fillStyle = '#1a1a33';
  ctx.fillRect(0, deck, w, h - deck);
  ctx.fillStyle = '#2a2447';
  for (let x = 0; x < w; x += 46) ctx.fillRect(x, deck + 14, 3, h - deck);
  ctx.fillRect(0, deck - 34, w, 5);
  for (let x = 0; x <= w; x += 92) ctx.fillRect(x, deck - 34, 5, 34);
  const people = [[0.2, 74, 0], [0.26, 108, 1], [0.32, 58, 2], [0.38, 96, 1]];
  ctx.fillStyle = '#120f26';
  people.forEach(([px, ph]) => {
    const x = w * px;
    const base = deck - 4;
    ctx.beginPath();
    ctx.arc(x, base - ph - 12, ph * 0.13, 0, Math.PI * 2);
    ctx.fill();
    roundRect(ctx, x - ph * 0.14, base - ph, ph * 0.28, ph * 0.62, ph * 0.1);
    ctx.fill();
    ctx.fillRect(x - ph * 0.12, base - ph * 0.4, ph * 0.1, ph * 0.4);
    ctx.fillRect(x + ph * 0.02, base - ph * 0.4, ph * 0.1, ph * 0.4);
  });
  for (let i = 0; i < 7; i++) {
    const bx = 60 + r() * (w - 120);
    const by = 40 + r() * 120;
    ctx.strokeStyle = 'rgba(30,20,50,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(bx - 10, by);
    ctx.quadraticCurveTo(bx - 4, by - 8, bx, by);
    ctx.quadraticCurveTo(bx + 4, by - 8, bx + 10, by);
    ctx.stroke();
  }
  grain(ctx, w, h, 11, 0.07, '255,220,180');
  vignette(ctx, w, h, 0.4);
}

function drawRecipe(ctx, w, h) {
  vGradient(ctx, w, h, [[0, '#a9835c'], [1, '#8a6542']]);
  grain(ctx, w, h, 21, 0.12);
  // card
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.012);
  ctx.shadowColor = 'rgba(30,15,0,0.45)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 12;
  const cw = w - 120;
  const ch = h - 100;
  const paper = ctx.createLinearGradient(-cw / 2, -ch / 2, cw / 2, ch / 2);
  paper.addColorStop(0, '#fffaea');
  paper.addColorStop(1, '#f1e3bd');
  ctx.fillStyle = paper;
  roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 14);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 14);
  ctx.clip();
  ctx.translate(-cw / 2, -ch / 2);
  grain(ctx, cw, ch, 22, 0.08);
  // ruled lines + margin
  ctx.strokeStyle = 'rgba(80,140,190,0.35)';
  ctx.lineWidth = 1.5;
  for (let y = 112; y < ch - 20; y += 38) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(cw, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(220,90,90,0.45)';
  ctx.beginPath();
  ctx.moveTo(76, 0);
  ctx.lineTo(76, ch);
  ctx.stroke();
  ctx.fillStyle = '#4b2e1f';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'italic 700 46px "Segoe Script","Brush Script MT",cursive,serif';
  ctx.fillText("Grandma Rose's Peach Cobbler", 96, 76);
  ctx.fillStyle = '#5b3a29';
  ctx.font = 'italic 25px "Segoe Script","Brush Script MT",cursive,serif';
  const lines = [
    '6 ripe peaches, sliced thick',
    '1 cup sugar (warm, not packed)',
    '1 tsp cinnamon + pinch of nutmeg',
    '1 stick butter, melted in the pan',
    '3/4 cup flour, 3/4 cup milk',
    'Bake 350\u00b0 till golden, ~45 min.',
  ];
  lines.forEach((t, i) => ctx.fillText(t, 96, 146 + i * 38 - 4));
  ctx.fillStyle = '#b8503f';
  ctx.font = 'italic 26px "Segoe Script","Brush Script MT",cursive,serif';
  ctx.fillText('Serve warm. Always with ice cream!', 96, 146 + 6 * 38 + 10);
  ctx.restore();
  // peach doodle
  const px = cw - 120;
  const py = 160;
  const pg = ctx.createRadialGradient(px - 12, py - 12, 6, px, py, 56);
  pg.addColorStop(0, '#ffd9a0');
  pg.addColorStop(1, '#ec7b5c');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(px, py, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#a2412f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(px, py - 48);
  ctx.quadraticCurveTo(px - 14, py, px, py + 50);
  ctx.stroke();
  ctx.fillStyle = '#5f9b4a';
  ctx.beginPath();
  ctx.ellipse(px + 22, py - 56, 28, 12, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // tape + butter stain
  ctx.save();
  ctx.translate(w / 2, 54);
  ctx.rotate(0.04);
  ctx.fillStyle = 'rgba(255,235,170,0.7)';
  ctx.fillRect(-60, -16, 120, 32);
  ctx.restore();
  glow(ctx, w * 0.78, h * 0.78, 90, 'rgba(210,150,60,0.22)');
  vignette(ctx, w, h, 0.25);
}

function crayon(ctx, pts, color, width, seed) {
  const r = rngFrom(seed);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let pass = 0; pass < 3; pass++) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55 + pass * 0.12;
    ctx.lineWidth = width * (1 - pass * 0.15);
    ctx.beginPath();
    pts.forEach(([x, y], i) => {
      const jx = x + (r() - 0.5) * 4;
      const jy = y + (r() - 0.5) * 4;
      if (i === 0) ctx.moveTo(jx, jy);
      else ctx.lineTo(jx, jy);
    });
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function scribbleFill(ctx, x, y, w, h, color, seed, gap = 9, width = 8) {
  const r = rngFrom(seed);
  const pts = [];
  for (let yy = y, i = 0; yy <= y + h; yy += gap, i++) {
    pts.push(i % 2 ? [x + w - r() * 6, yy] : [x + r() * 6, yy]);
    pts.push(i % 2 ? [x + r() * 6, yy + gap / 2] : [x + w - r() * 6, yy + gap / 2]);
  }
  crayon(ctx, pts, color, width, seed + 1);
}

function arcPts(cx, cy, rad, a0, a1, steps = 40) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
  }
  return pts;
}

function drawDrawing(ctx, w, h) {
  ctx.fillStyle = '#fffdf3';
  ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 31, 0.06, '120,100,60');
  // sky tint, ground
  ctx.fillStyle = 'rgba(190,225,255,0.25)';
  ctx.fillRect(0, 0, w, h * 0.7);
  scribbleFill(ctx, 20, h * 0.78, w - 40, h * 0.18, '#58b84e', 32, 11, 10);
  // rainbow
  const colors = ['#e63946', '#f4a259', '#ffd23f', '#4caf50', '#3a86ff', '#9b5de5'];
  colors.forEach((c, i) => crayon(ctx, arcPts(w * 0.5, h * 0.62, 330 - i * 20, Math.PI, Math.PI * 2), c, 18, 40 + i));
  // sun
  const sx = w - 130;
  const sy = 110;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    crayon(ctx, [[sx + Math.cos(a) * 52, sy + Math.sin(a) * 52], [sx + Math.cos(a) * 84, sy + Math.sin(a) * 84]], '#ffb703', 7, 60 + i);
  }
  scribbleFill(ctx, sx - 40, sy - 40, 80, 80, '#ffd23f', 70, 8, 9);
  crayon(ctx, arcPts(sx, sy, 44, 0, Math.PI * 2, 30), '#f4a259', 6, 71);
  crayon(ctx, arcPts(sx, sy + 6, 22, 0.2, Math.PI - 0.2, 12), '#c1440e', 4, 72);
  crayon(ctx, [[sx - 16, sy - 8], [sx - 16, sy - 6]], '#3b2a1a', 6, 73);
  crayon(ctx, [[sx + 16, sy - 8], [sx + 16, sy - 6]], '#3b2a1a', 6, 74);
  // house
  const hx = w * 0.5 - 130;
  const hy = h * 0.5;
  scribbleFill(ctx, hx, hy, 260, 190, '#f4a259', 80, 10, 10);
  crayon(ctx, [[hx, hy], [hx + 260, hy], [hx + 262, hy + 192], [hx, hy + 190], [hx, hy]], '#c1440e', 6, 81);
  scribbleFill(ctx, hx - 20, hy - 90, 300, 90, '#e63946', 82, 9, 9);
  crayon(ctx, [[hx - 24, hy], [hx + 130, hy - 100], [hx + 284, hy], [hx - 24, hy]], '#8c1c1c', 7, 83);
  scribbleFill(ctx, hx + 105, hy + 90, 54, 100, '#8d5a2b', 84, 8, 8);
  crayon(ctx, [[hx + 105, hy + 190], [hx + 105, hy + 90], [hx + 159, hy + 90], [hx + 159, hy + 190]], '#4a2c12', 5, 85);
  crayon(ctx, arcPts(hx + 148, hy + 142, 3, 0, 6.3, 6), '#ffd23f', 7, 86);
  [[hx + 30, hy + 40], [hx + 190, hy + 40]].forEach(([wx, wy], i) => {
    scribbleFill(ctx, wx, wy, 48, 48, '#bde0fe', 90 + i, 9, 8);
    crayon(ctx, [[wx, wy], [wx + 48, wy], [wx + 48, wy + 48], [wx, wy + 48], [wx, wy]], '#3a86ff', 5, 92 + i);
    crayon(ctx, [[wx + 24, wy], [wx + 24, wy + 48]], '#3a86ff', 4, 94 + i);
    crayon(ctx, [[wx, wy + 24], [wx + 48, wy + 24]], '#3a86ff', 4, 96 + i);
  });
  // chimney smoke, flowers, birds
  scribbleFill(ctx, hx + 200, hy - 150, 30, 60, '#b5651d', 100, 9, 8);
  crayon(ctx, arcPts(hx + 215, hy - 170, 14, 0, 6.3, 12), '#b8b8c8', 5, 101);
  crayon(ctx, arcPts(hx + 232, hy - 196, 18, 0, 6.3, 12), '#b8b8c8', 5, 102);
  const fl = ['#ff5d8f', '#9b5de5', '#ff8c42', '#ff5d8f'];
  [90, 170, w - 210, w - 120].forEach((fx, i) => {
    const fy = h * 0.8 + (i % 2) * 14;
    crayon(ctx, [[fx, fy + 70], [fx + 3, fy]], '#2e8b2e', 6, 110 + i);
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      crayon(ctx, arcPts(fx + 3 + Math.cos(a) * 14, fy + Math.sin(a) * 14, 8, 0, 6.3, 8), fl[i], 6, 120 + i * 7 + p);
    }
    crayon(ctx, arcPts(fx + 3, fy, 6, 0, 6.3, 8), '#ffd23f', 7, 150 + i);
  });
  // signature
  ctx.fillStyle = '#3a86ff';
  ctx.font = '700 40px "Comic Sans MS","Chalkboard SE","Marker Felt",cursive,sans-serif';
  ctx.fillText('by MAEZIE age 6', 40, h - 28);
  // fridge magnet tape marks + fold crease
  ctx.fillStyle = 'rgba(255,235,170,0.65)';
  ctx.fillRect(w / 2 - 50, 6, 100, 26);
  ctx.strokeStyle = 'rgba(120,100,60,0.12)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.stroke();
  vignette(ctx, w, h, 0.12);
}

function ridge(ctx, w, baseY, amp, color, seed, rough = 0.5) {
  const r = rngFrom(seed);
  const ph = r() * 6;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, ctx.canvas ? ctx.canvas.height : baseY + 999);
  for (let x = 0; x <= w; x += 8) {
    const y = baseY - amp * (0.55 * Math.sin(x / 150 + ph) + 0.3 * Math.sin(x / 61 + ph * 2) + rough * (r() - 0.5) * 0.3);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, ctx.canvas ? ctx.canvas.height : baseY + 999);
  ctx.closePath();
  ctx.fill();
}

function tree(ctx, x, y, s, color) {
  ctx.fillStyle = '#4a3322';
  ctx.fillRect(x - s * 0.04, y - s * 0.3, s * 0.08, s * 0.3);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y - s * 0.5, s * 0.28, 0, Math.PI * 2);
  ctx.arc(x - s * 0.18, y - s * 0.38, s * 0.2, 0, Math.PI * 2);
  ctx.arc(x + s * 0.18, y - s * 0.38, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawMountain(ctx, w, h) {
  const r = rngFrom(1988);
  vGradient(ctx, w, h, [[0, '#7fa7c9'], [0.45, '#f6d7a7'], [0.7, '#f3b48a'], [1, '#e08e45']]);
  glow(ctx, w * 0.3, h * 0.3, 280, 'rgba(255,245,210,0.8)');
  ridge(ctx, w, h * 0.46, 110, '#a9a3c4', 3, 0.3);
  ridge(ctx, w, h * 0.55, 120, '#8a7fa6', 4, 0.5);
  ridge(ctx, w, h * 0.66, 110, '#6c5f85', 5, 0.7);
  ridge(ctx, w, h * 0.78, 90, '#a6502d', 6, 1);
  ridge(ctx, w, h * 0.9, 70, '#6b3a22', 7, 1);
  // winding road
  ctx.save();
  ctx.lineCap = 'round';
  const road = new Path2D();
  road.moveTo(w * 0.72, h * 0.62);
  road.bezierCurveTo(w * 0.4, h * 0.68, w * 0.85, h * 0.78, w * 0.45, h * 0.86);
  road.bezierCurveTo(w * 0.25, h * 0.9, w * 0.3, h * 0.96, w * 0.2, h * 1.05);
  ctx.strokeStyle = '#2f2a33';
  ctx.lineWidth = 36;
  ctx.stroke(road);
  ctx.strokeStyle = '#f2d36b';
  ctx.lineWidth = 3;
  ctx.setLineDash([16, 14]);
  ctx.stroke(road);
  ctx.restore();
  // autumn trees
  const leaf = ['#d9531e', '#e8a33d', '#b8321f', '#f2c14e', '#8c4a1c'];
  for (let i = 0; i < 46; i++) {
    const x = r() * w;
    const y = h * 0.7 + r() * h * 0.3;
    if (Math.abs(x - w * 0.5) < 60 && y > h * 0.75) continue;
    tree(ctx, x, y, 40 + (y / h) * 70, leaf[Math.floor(r() * leaf.length)]);
  }
  // station wagon
  const cx = w * 0.46;
  const cy = h * 0.84;
  ctx.fillStyle = '#7b3f2a';
  roundRect(ctx, cx - 44, cy - 16, 88, 22, 5);
  ctx.fill();
  ctx.fillStyle = '#a24f35';
  roundRect(ctx, cx - 32, cy - 30, 64, 18, 5);
  ctx.fill();
  ctx.fillStyle = '#cfe3ee';
  ctx.fillRect(cx - 26, cy - 27, 24, 12);
  ctx.fillRect(cx + 2, cy - 27, 24, 12);
  ctx.fillStyle = '#c9a15a';
  ctx.fillRect(cx - 44, cy - 6, 88, 4);
  ctx.fillStyle = '#1a1a1a';
  [-26, 26].forEach((dx) => {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + 6, 8, 0, Math.PI * 2);
    ctx.fill();
  });
  // falling leaves
  for (let i = 0; i < 40; i++) {
    ctx.save();
    ctx.translate(r() * w, r() * h * 0.9);
    ctx.rotate(r() * 6);
    ctx.fillStyle = leaf[Math.floor(r() * leaf.length)];
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // mist
  const mist = ctx.createLinearGradient(0, h * 0.5, 0, h * 0.7);
  mist.addColorStop(0, 'rgba(255,255,255,0)');
  mist.addColorStop(0.5, 'rgba(255,240,220,0.2)');
  mist.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, h * 0.5, w, h * 0.2);
  // vintage film tint + date stamp
  ctx.fillStyle = 'rgba(255,170,60,0.07)';
  ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 41, 0.09, '255,230,200');
  ctx.fillStyle = '#ff9a2e';
  ctx.font = '700 26px "Courier New",monospace';
  ctx.textAlign = 'right';
  ctx.fillText("OCT 14 '88", w - 30, h - 26);
  ctx.textAlign = 'left';
  vignette(ctx, w, h, 0.35);
}

function drawPolaroid(ctx, w, h) {
  vGradient(ctx, w, h, [[0, '#b7916a'], [1, '#8f6b48']]);
  grain(ctx, w, h, 51, 0.12);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.035);
  ctx.shadowColor = 'rgba(30,15,0,0.5)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  const fw = w - 90;
  const fh = h - 90;
  ctx.fillStyle = '#f7f0e0';
  roundRect(ctx, -fw / 2, -fh / 2, fw, fh, 8);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  // photo area
  const px = -fw / 2 + 32;
  const py = -fh / 2 + 32;
  const pw = fw - 64;
  const ph = fh - 170;
  ctx.save();
  ctx.beginPath();
  ctx.rect(px, py, pw, ph);
  ctx.clip();
  ctx.translate(px, py);
  vGradient(ctx, pw, ph, [[0, '#8cc3e8'], [0.55, '#cfe8f2'], [0.56, '#7fb35c'], [1, '#5f9444']]);
  // bunting
  ctx.strokeStyle = '#6b4a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.quadraticCurveTo(pw / 2, 110, pw, 30);
  ctx.stroke();
  const flags = ['#ff8fab', '#ffd166', '#7bb6e0', '#a0d995'];
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = pw * t;
    const y = (1 - t) * (1 - t) * 30 + 2 * t * (1 - t) * 110 + t * t * 30;
    ctx.fillStyle = flags[i % 4];
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x + 14, y);
    ctx.lineTo(x, y + 30);
    ctx.fill();
  }
  // table
  ctx.fillStyle = '#fff6e5';
  ctx.fillRect(0, ph * 0.62, pw, ph * 0.38);
  ctx.fillStyle = '#e46f8c';
  for (let x = 0; x < pw; x += 40) ctx.fillRect(x, ph * 0.62, 20, ph * 0.38);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(0, ph * 0.62, pw, ph * 0.38);
  // cake
  const cx = pw / 2;
  const cb = ph * 0.86;
  ctx.fillStyle = 'rgba(60,30,20,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, cb + 8, 150, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a4b2d';
  roundRect(ctx, cx - 130, cb - 110, 260, 110, 14);
  ctx.fill();
  ctx.fillStyle = '#ffd6e0';
  roundRect(ctx, cx - 130, cb - 150, 260, 60, 22);
  ctx.fill();
  ctx.fillStyle = '#ffd6e0';
  for (let i = 0; i < 7; i++) {
    ctx.beginPath();
    ctx.ellipse(cx - 108 + i * 36, cb - 92, 12, 18 + (i % 3) * 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const sprinkles = ['#7bb6e0', '#ffd166', '#a0d995', '#c77dff'];
  const sr = rngFrom(77);
  for (let i = 0; i < 40; i++) {
    ctx.save();
    ctx.translate(cx - 115 + sr() * 230, cb - 142 + sr() * 38);
    ctx.rotate(sr() * 3);
    ctx.fillStyle = sprinkles[i % 4];
    ctx.fillRect(-4, -1.5, 8, 3);
    ctx.restore();
  }
  // seven candles with glow
  for (let i = 0; i < 7; i++) {
    const x = cx - 108 + i * 36;
    const top = cb - 215 - (i % 2) * 6;
    glow(ctx, x, top - 12, 50, 'rgba(255,210,100,0.7)');
    ctx.fillStyle = flags[i % 4];
    ctx.fillRect(x - 5, top, 10, 68);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let s = 0; s < 3; s++) ctx.fillRect(x - 5, top + 8 + s * 18, 10, 4);
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.ellipse(x, top - 12, 7, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff4b0';
    ctx.beginPath();
    ctx.ellipse(x, top - 9, 3.5, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // party hats
  [[60, '#ff8fab'], [pw - 60, '#7bb6e0']].forEach(([hx, c], i) => {
    const hy = ph * 0.45;
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(hx, hy - 70);
    ctx.lineTo(hx + 34, hy + 10);
    ctx.lineTo(hx - 34, hy + 10);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(hx, hy - 72, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe6c7';
    ctx.beginPath();
    ctx.arc(hx, hy + 44 - i * 4, 36, 0, Math.PI * 2);
    ctx.fill();
  });
  // warm faded Polaroid wash
  ctx.fillStyle = 'rgba(255,190,110,0.14)';
  ctx.fillRect(0, 0, pw, ph);
  vignette(ctx, pw, ph, 0.3);
  grain(ctx, pw, ph, 52, 0.08, '255,230,200');
  ctx.restore();
  // inner edge + caption
  ctx.strokeStyle = 'rgba(90,60,30,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(px, py, pw, ph);
  ctx.fillStyle = '#4b3a2e';
  ctx.font = 'italic 40px "Segoe Script","Brush Script MT",cursive,serif';
  ctx.textAlign = 'center';
  ctx.fillText('Maezie turns 7!', 0, fh / 2 - 46);
  ctx.restore();
  vignette(ctx, w, h, 0.2);
}

function stamp(ctx, x, y, rad, text, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.22);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.8;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, rad, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, rad - 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '700 17px "Courier New",monospace';
  ctx.fillText(text, 0, -6);
  ctx.fillText('JUL 14', 0, 16);
  ctx.fillText('1974', 0, 36);
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.7;
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x - rad - 150, y - 24 + i * 16);
    ctx.bezierCurveTo(x - rad - 100, y - 40 + i * 16, x - rad - 50, y - 8 + i * 16, x - rad + 4, y - 20 + i * 16);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPostcard(ctx, w, h) {
  ctx.fillStyle = '#e9d6a8';
  ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 61, 0.14);
  const m = 34;
  const iw = w - m * 2;
  const ih = h - m * 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(m, m, iw, ih);
  ctx.clip();
  ctx.translate(m, m);
  vGradient(ctx, iw, ih, [[0, '#ead9b3'], [0.5, '#d8bf8c'], [0.6, '#b99763'], [1, '#6e4e31']]);
  glow(ctx, iw * 0.25, ih * 0.22, 200, 'rgba(255,245,215,0.8)');
  ctx.fillStyle = 'rgba(255,248,225,0.8)';
  ctx.beginPath();
  ctx.arc(iw * 0.25, ih * 0.22, 36, 0, Math.PI * 2);
  ctx.fill();
  // clouds
  ctx.fillStyle = 'rgba(255,250,235,0.55)';
  [[iw * 0.6, 70, 1], [iw * 0.8, 120, 0.7], [iw * 0.45, 140, 0.6]].forEach(([x, y, s]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, 80 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 30 * s, y - 8 * s, 40 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  // far hills + water
  const wl = ih * 0.58;
  ridge(ctx, iw, wl, 60, '#a98557', 8, 0.4);
  const water = ctx.createLinearGradient(0, wl, 0, ih);
  water.addColorStop(0, '#b99763');
  water.addColorStop(1, '#7a5a3a');
  ctx.fillStyle = water;
  ctx.fillRect(0, wl, iw, ih - wl);
  ctx.strokeStyle = 'rgba(255,240,210,0.35)';
  ctx.lineWidth = 2;
  const wr = rngFrom(62);
  for (let i = 0; i < 30; i++) {
    const x = wr() * iw;
    const y = wl + 14 + wr() * (ih - wl - 20);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 14, y - 5, x + 28, y);
    ctx.stroke();
  }
  // headland + lighthouse
  ctx.fillStyle = '#5a3f27';
  ctx.beginPath();
  ctx.moveTo(iw * 0.55, wl + 6);
  ctx.quadraticCurveTo(iw * 0.72, wl - 70, iw, wl - 40);
  ctx.lineTo(iw, wl + 40);
  ctx.lineTo(iw * 0.5, wl + 40);
  ctx.fill();
  const lx = iw * 0.78;
  const lb = wl - 30;
  ctx.fillStyle = '#f3e7c8';
  ctx.beginPath();
  ctx.moveTo(lx - 26, lb);
  ctx.lineTo(lx + 26, lb);
  ctx.lineTo(lx + 16, lb - 170);
  ctx.lineTo(lx - 16, lb - 170);
  ctx.fill();
  ctx.fillStyle = '#8c5a3a';
  [0.25, 0.6].forEach((t) => {
    ctx.beginPath();
    ctx.moveTo(lx - 26 + 10 * t, lb - 170 * t - 20);
    ctx.lineTo(lx + 26 - 10 * t, lb - 170 * t - 20);
    ctx.lineTo(lx + 26 - 10 * t - 2, lb - 170 * t);
    ctx.lineTo(lx - 26 + 10 * t + 2, lb - 170 * t);
    ctx.fill();
  });
  ctx.fillStyle = '#3e2c1c';
  ctx.fillRect(lx - 20, lb - 190, 40, 20);
  ctx.beginPath();
  ctx.moveTo(lx - 24, lb - 190);
  ctx.lineTo(lx, lb - 214);
  ctx.lineTo(lx + 24, lb - 190);
  ctx.fill();
  glow(ctx, lx, lb - 180, 90, 'rgba(255,245,200,0.8)');
  ctx.fillStyle = '#fff6cc';
  ctx.fillRect(lx - 10, lb - 186, 20, 12);
  // boats
  [[iw * 0.2, 0.9], [iw * 0.38, 0.65], [iw * 0.5, 1.1]].forEach(([bx, s]) => {
    const by = wl + 50 + s * 40;
    ctx.fillStyle = '#3e2c1c';
    ctx.beginPath();
    ctx.moveTo(bx - 44 * s, by);
    ctx.lineTo(bx + 44 * s, by);
    ctx.lineTo(bx + 30 * s, by + 16 * s);
    ctx.lineTo(bx - 30 * s, by + 16 * s);
    ctx.fill();
    ctx.fillRect(bx - 2, by - 70 * s, 3, 70 * s);
    ctx.fillStyle = '#f3e7c8';
    ctx.beginPath();
    ctx.moveTo(bx + 6, by - 66 * s);
    ctx.lineTo(bx + 40 * s, by - 6);
    ctx.lineTo(bx + 6, by - 6);
    ctx.fill();
  });
  // sepia wash and fading
  ctx.fillStyle = 'rgba(150,105,55,0.12)';
  ctx.fillRect(0, 0, iw, ih);
  grain(ctx, iw, ih, 63, 0.1);
  ctx.restore();
  // greeting lettering
  ctx.save();
  ctx.fillStyle = '#fbf1d2';
  ctx.strokeStyle = '#4a3320';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  ctx.font = 'italic 700 64px Georgia,"Times New Roman",serif';
  ctx.textAlign = 'left';
  ctx.strokeText('Greetings from', m + 28, m + 80);
  ctx.fillText('Greetings from', m + 28, m + 80);
  ctx.font = '700 80px Georgia,"Times New Roman",serif';
  ctx.strokeText('HARBOR TOWN', m + 28, m + 160);
  ctx.fillText('HARBOR TOWN', m + 28, m + 160);
  ctx.restore();
  // scalloped border, inner rule, postmark
  ctx.strokeStyle = '#7a5a3a';
  ctx.lineWidth = 2;
  ctx.strokeRect(m, m, iw, ih);
  ctx.fillStyle = '#fbf1d2';
  const sc = 20;
  for (let x = sc; x < w; x += sc * 2) {
    [0, h].forEach((y) => {
      ctx.beginPath();
      ctx.arc(x, y, sc * 0.55, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  for (let y = sc; y < h; y += sc * 2) {
    [0, w].forEach((x) => {
      ctx.beginPath();
      ctx.arc(x, y, sc * 0.55, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  stamp(ctx, w - 150, h - 120, 62, 'HARBOR', '#3a2616');
  vignette(ctx, w, h, 0.3);
}

const SCENES = {
  sunset: drawSunset,
  recipe: drawRecipe,
  drawing: drawDrawing,
  mountain: drawMountain,
  polaroid: drawPolaroid,
  postcard: drawPostcard,
};

function drawCover(ctx, w, h) {
  vGradient(ctx, w, h, [[0, '#2f5d46'], [0.6, '#3b7358'], [1, '#234a38']]);
  // cloth texture
  ctx.strokeStyle = 'rgba(255,255,255,0.05)';
  ctx.lineWidth = 1;
  for (let x = 0; x < w; x += 4) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let y = 0; y < h; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  grain(ctx, w, h, 71, 0.12, '0,0,0');
  // gold frame
  ctx.strokeStyle = '#d9b45f';
  ctx.lineWidth = 5;
  roundRect(ctx, 40, 40, w - 80, h - 80, 18);
  ctx.stroke();
  ctx.lineWidth = 2;
  roundRect(ctx, 56, 56, w - 112, h - 112, 12);
  ctx.stroke();
  // garden vines + blossoms
  const r = rngFrom(72);
  ctx.strokeStyle = '#8fcf8a';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  [[70, h - 70, 1], [w - 70, h - 70, -1]].forEach(([sx, sy, d]) => {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx + d * 10, sy - 200, sx + d * 120, sy - 260, sx + d * 90, sy - 420);
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const t = i / 9;
      const x = sx + d * (20 + 90 * t) + (r() - 0.5) * 20;
      const y = sy - 40 - t * 380;
      ctx.fillStyle = '#6fbf73';
      ctx.beginPath();
      ctx.ellipse(x + d * 14, y, 22, 9, d * -0.6, 0, Math.PI * 2);
      ctx.fill();
      if (i % 3 === 1) {
        ctx.fillStyle = ['#ffb3c6', '#ffd166', '#f7f0ff'][i % 3 === 1 ? Math.floor(r() * 3) : 0];
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * Math.PI * 2;
          ctx.beginPath();
          ctx.arc(x - d * 16 + Math.cos(a) * 11, y + Math.sin(a) * 11, 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#ffe28a';
        ctx.beginPath();
        ctx.arc(x - d * 16, y, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  });
  // label plate
  const pw = w - 260;
  const ph = 220;
  const px = (w - pw) / 2;
  const py = h * 0.3;
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#f6ecd0';
  roundRect(ctx, px, py, pw, ph, 14);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#b8903f';
  ctx.lineWidth = 3;
  roundRect(ctx, px + 10, py + 10, pw - 20, ph - 20, 8);
  ctx.stroke();
  ctx.fillStyle = '#2f4a38';
  ctx.textAlign = 'center';
  ctx.font = '700 58px Georgia,"Times New Roman",serif';
  ctx.fillText('Sample Keepsake', w / 2, py + 100);
  ctx.fillText('Album', w / 2, py + 166);
  ctx.fillStyle = '#d9b45f';
  ctx.font = 'italic 30px Georgia,serif';
  ctx.fillText('sunsets \u00b7 recipes \u00b7 crayons \u00b7 memories', w / 2, py + ph + 70);
  // emblem
  ctx.fillStyle = '#d9b45f';
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.72, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2f5d46';
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.72, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb3c6';
  for (let p = 0; p < 6; p++) {
    const a = (p / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(w / 2 + Math.cos(a) * 17, h * 0.72 + Math.sin(a) * 17, 13, 9, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffe28a';
  ctx.beginPath();
  ctx.arc(w / 2, h * 0.72, 9, 0, Math.PI * 2);
  ctx.fill();
  // hardcover edge shading
  const spine = ctx.createLinearGradient(0, 0, 70, 0);
  spine.addColorStop(0, 'rgba(0,0,0,0.45)');
  spine.addColorStop(0.5, 'rgba(255,255,255,0.08)');
  spine.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spine;
  ctx.fillRect(0, 0, 70, h);
  vignette(ctx, w, h, 0.35);
}

async function renderToBlob(width, height, draw) {
  const canvas = makeCanvas(width, height);
  try {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas is unavailable.');
    draw(ctx, width, height);
    return await toJpeg(canvas);
  } finally {
    canvas.width = 0;
    canvas.height = 0;
  }
}

export async function createSampleAlbumBlobs() {
  const coverTitle = 'Sample Keepsake Album';
  const coverSource = 'sample-album-cover.jpg';
  const coverWidth = 900;
  const coverHeight = 1200;
  const coverBlob = await renderToBlob(coverWidth, coverHeight, drawCover);
  const items = [];
  for (const meta of SAMPLE_ALBUM_META) {
    const blob = await renderToBlob(meta.width, meta.height, SCENES[meta.sceneKind]);
    items.push({
      id: meta.id,
      title: meta.title,
      caption: meta.caption,
      pageLabel: meta.pageLabel,
      sourceName: meta.sourceName,
      width: meta.width,
      height: meta.height,
      blob,
    });
  }
  return {
    title: coverTitle,
    templateId: 'garden',
    cover: { blob: coverBlob, width: coverWidth, height: coverHeight, title: coverTitle, sourceName: coverSource },
    items,
  };
}
