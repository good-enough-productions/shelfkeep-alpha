// Pure zero-dependency client-side print auto-cropper for album flip-through videos.
// Operates strictly on raw RGBA Uint8ClampedArray / Uint8Array pixel buffers so it works
// identically in the browser (Canvas 2D getImageData) and in Node unit tests.

function pixelLuma(r, g, b) {
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function pixelSaturation(r, g, b) {
  const max = Math.max(r, g, b);
  if (max === 0) return 0;
  const min = Math.min(r, g, b);
  return (max - min) / max;
}

export function isBlankAlbumPage(rgba, width, height) {
  if (!rgba || !width || !height || rgba.length < width * height * 4) return true;
  const x0 = Math.floor(width * 0.08);
  const x1 = Math.max(x0 + 1, Math.floor(width * 0.92));
  const y0 = Math.floor(height * 0.08);
  const y1 = Math.max(y0 + 1, Math.floor(height * 0.92));

  let count = 0;
  let darkOrSatCount = 0;
  let sum = 0;
  let sumSq = 0;

  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const luma = pixelLuma(r, g, b);
      const sat = pixelSaturation(r, g, b);
      count += 1;
      sum += luma;
      sumSq += luma * luma;
      if (luma < 145 || sat > 0.25) darkOrSatCount += 1;
    }
  }
  if (!count) return true;
  const mean = sum / count;
  const variance = Math.max(0, sumSq / count - mean * mean);
  const stdLuma = Math.sqrt(variance);
  const darkOrSat = darkOrSatCount / count;
  return darkOrSat < 0.06 && stdLuma < 26;
}

function erodeSquare(src, width, height, radius) {
  const out = new Uint8Array(width * height);
  // Separable 1D horizontal then vertical min pass for O(W*H) speed.
  const tmp = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      const start = Math.max(0, x - radius);
      const end = Math.min(width - 1, x + radius);
      let ok = 1;
      for (let kx = start; kx <= end; kx += 1) {
        if (src[rowOffset + kx] === 0) {
          ok = 0;
          break;
        }
      }
      tmp[rowOffset + x] = ok;
    }
  }
  for (let y = 0; y < height; y += 1) {
    const start = Math.max(0, y - radius);
    const end = Math.min(height - 1, y + radius);
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      let ok = 1;
      for (let ky = start; ky <= end; ky += 1) {
        if (tmp[ky * width + x] === 0) {
          ok = 0;
          break;
        }
      }
      out[rowOffset + x] = ok;
    }
  }
  return out;
}

function dilateSquare(src, width, height, radius) {
  const out = new Uint8Array(width * height);
  const tmp = new Uint8Array(width * height);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      const start = Math.max(0, x - radius);
      const end = Math.min(width - 1, x + radius);
      let hit = 0;
      for (let kx = start; kx <= end; kx += 1) {
        if (src[rowOffset + kx] !== 0) {
          hit = 1;
          break;
        }
      }
      tmp[rowOffset + x] = hit;
    }
  }
  for (let y = 0; y < height; y += 1) {
    const start = Math.max(0, y - radius);
    const end = Math.min(height - 1, y + radius);
    const rowOffset = y * width;
    for (let x = 0; x < width; x += 1) {
      let hit = 0;
      for (let ky = start; ky <= end; ky += 1) {
        if (tmp[ky * width + x] !== 0) {
          hit = 1;
          break;
        }
      }
      out[rowOffset + x] = hit;
    }
  }
  return out;
}

function morphOpen(mask, width, height, radius = 2) {
  return dilateSquare(erodeSquare(mask, width, height, radius), width, height, radius);
}

function extractComponents(mask, width, height) {
  const total = width * height;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  const components = [];

  for (let start = 0; start < total; start += 1) {
    if (mask[start] === 0 || visited[start] !== 0) continue;
    let head = 0;
    let tail = 0;
    queue[tail++] = start;
    visited[start] = 1;

    let minX = width;
    let maxX = 0;
    let minY = height;
    let maxY = 0;
    let count = 0;

    while (head < tail) {
      const idx = queue[head++];
      const y = Math.floor(idx / width);
      const x = idx - y * width;
      count += 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      if (x > 0 && mask[idx - 1] && !visited[idx - 1]) {
        visited[idx - 1] = 1;
        queue[tail++] = idx - 1;
      }
      if (x + 1 < width && mask[idx + 1] && !visited[idx + 1]) {
        visited[idx + 1] = 1;
        queue[tail++] = idx + 1;
      }
      if (y > 0 && mask[idx - width] && !visited[idx - width]) {
        visited[idx - width] = 1;
        queue[tail++] = idx - width;
      }
      if (y + 1 < height && mask[idx + width] && !visited[idx + width]) {
        visited[idx + width] = 1;
        queue[tail++] = idx + width;
      }
    }

    components.push({
      x: minX,
      y: minY,
      w: maxX - minX + 1,
      h: maxY - minY + 1,
      pixels: count,
    });
  }

  return components;
}

function nonMaxSuppress(boxes, maxCount = 8) {
  const sorted = [...boxes].sort((a, b) => b.area - a.area);
  const kept = [];
  for (const box of sorted) {
    let overlaps = false;
    for (const k of kept) {
      const ix1 = Math.max(box.x, k.x);
      const iy1 = Math.max(box.y, k.y);
      const ix2 = Math.min(box.x + box.w, k.x + k.w);
      const iy2 = Math.min(box.y + box.h, k.y + k.h);
      if (ix2 > ix1 && iy2 > iy1) {
        const inter = (ix2 - ix1) * (iy2 - iy1);
        if (inter > 0.3 * Math.min(box.area, k.area)) {
          overlaps = true;
          break;
        }
      }
    }
    if (!overlaps) kept.push(box);
    if (kept.length >= maxCount) break;
  }
  return kept;
}

export function detectPrintBoxes(rgba, width, height) {
  if (!rgba || !width || !height || rgba.length < width * height * 4) return [];
  const total = width * height;
  const x0 = Math.floor(width * 0.08);
  const x1 = Math.max(x0 + 1, Math.floor(width * 0.92));
  const y0 = Math.floor(height * 0.08);
  const y1 = Math.max(y0 + 1, Math.floor(height * 0.92));

  const lumas = new Float32Array(total);
  const sats = new Float32Array(total);
  const hist = new Int32Array(256);
  let innerCount = 0;

  for (let y = 0; y < height; y += 1) {
    const inY = y >= y0 && y < y1;
    for (let x = 0; x < width; x += 1) {
      const p = y * width + x;
      const idx = p * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      const luma = pixelLuma(r, g, b);
      const sat = pixelSaturation(r, g, b);
      lumas[p] = luma;
      sats[p] = sat;
      if (inY && x >= x0 && x < x1) {
        const bin = Math.max(0, Math.min(255, Math.round(luma)));
        hist[bin] += 1;
        innerCount += 1;
      }
    }
  }

  if (!innerCount) return [];
  const percentile = (frac) => {
    const target = innerCount * frac;
    let running = 0;
    for (let i = 0; i < 256; i += 1) {
      running += hist[i];
      if (running >= target) return i;
    }
    return 255;
  };
  const p20 = percentile(0.2);
  const p80 = percentile(0.8);
  const p85 = percentile(0.85);
  const radius = Math.max(1, Math.min(2, Math.round(Math.min(width, height) / 140)));

  let candidates = [];

  // Strategy A: cream/light magnetic album page containing darker or saturated prints
  if (p80 >= 145) {
    const fg = new Uint8Array(total);
    const lumaThresh = p80 - 26;
    for (let i = 0; i < total; i += 1) {
      if (lumas[i] < lumaThresh || sats[i] > 0.24) fg[i] = 1;
    }
    const clean = morphOpen(fg, width, height, radius);
    const comps = extractComponents(clean, width, height);
    for (const c of comps) {
      const areaFrac = c.pixels / total;
      const boxArea = c.w * c.h;
      if (areaFrac < 0.018 || areaFrac > 0.48 || boxArea <= 0) continue;
      const fill = c.pixels / boxArea;
      const aspect = Math.max(c.w, c.h) / Math.max(Math.min(c.w, c.h), 1);
      const touchesEdges = Number(c.x <= 2) + Number(c.y <= 2) + Number(c.x + c.w >= width - 2) + Number(c.y + c.h >= height - 2);
      if (touchesEdges >= 2 || fill < 0.58 || aspect > 2.6) continue;
      candidates.push({ x: c.x, y: c.y, w: c.w, h: c.h, area: boxArea });
    }
  }

  // Strategy B fallback: single bright rectangular print/card on a darker tabletop
  if (!candidates.length && p85 - p20 >= 40) {
    const fg = new Uint8Array(total);
    const brightThresh = (p20 + p85) * 0.5;
    for (let i = 0; i < total; i += 1) {
      if (lumas[i] > brightThresh) fg[i] = 1;
    }
    const clean = morphOpen(fg, width, height, radius);
    const comps = extractComponents(clean, width, height);
    for (const c of comps) {
      const areaFrac = c.pixels / total;
      const boxArea = c.w * c.h;
      if (areaFrac < 0.15 || areaFrac > 0.88 || boxArea <= 0) continue;
      const fill = c.pixels / boxArea;
      const aspect = Math.max(c.w, c.h) / Math.max(Math.min(c.w, c.h), 1);
      const touchesEdges = Number(c.x <= 2) + Number(c.y <= 2) + Number(c.x + c.w >= width - 2) + Number(c.y + c.h >= height - 2);
      if (touchesEdges > 1 || fill < 0.62 || aspect > 2.4) continue;
      candidates.push({ x: c.x, y: c.y, w: c.w, h: c.h, area: boxArea });
    }
  }

  if (!candidates.length) return [];

  const kept = nonMaxSuppress(candidates, 8);
  const bucketHeight = Math.max(1, height * 0.22);
  kept.sort((a, b) => {
    const rowA = Math.floor((a.y + a.h * 0.5) / bucketHeight);
    const rowB = Math.floor((b.y + b.h * 0.5) / bucketHeight);
    if (rowA !== rowB) return rowA - rowB;
    return a.x - b.x;
  });

  return kept.map((b) => {
    const padX = b.w * 0.012;
    const padY = b.h * 0.012;
    const nx = Math.max(0, (b.x + padX) / width);
    const ny = Math.max(0, (b.y + padY) / height);
    const nw = Math.min(1 - nx, Math.max(0.01, (b.w - padX * 2) / width));
    const nh = Math.min(1 - ny, Math.max(0.01, (b.h - padY * 2) / height));
    return {
      x: Number(nx.toFixed(4)),
      y: Number(ny.toFixed(4)),
      w: Number(nw.toFixed(4)),
      h: Number(nh.toFixed(4)),
    };
  });
}

export function cropNormalizedBox(width, height, box, minPixels = 140) {
  if (!width || !height || !box) return null;
  const sx = Math.max(0, Math.min(width - 1, Math.round(Number(box.x || 0) * width)));
  const sy = Math.max(0, Math.min(height - 1, Math.round(Number(box.y || 0) * height)));
  const rawW = Math.round(Number(box.w || 0) * width);
  const rawH = Math.round(Number(box.h || 0) * height);
  const sw = Math.max(0, Math.min(width - sx, rawW));
  const sh = Math.max(0, Math.min(height - sy, rawH));
  if (sw < minPixels || sh < minPixels) return null;
  return { sx, sy, sw, sh };
}
