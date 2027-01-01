// Pure zero-dependency client-side print auto-cropper and cover color matcher.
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

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function rgbToHex(r, g, b) {
  return `#${clampByte(r).toString(16).padStart(2, "0")}${clampByte(g).toString(16).padStart(2, "0")}${clampByte(b).toString(16).padStart(2, "0")}`;
}

function rgbToHue(r, g, b) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  if (delta < 1) return 0;
  let h = 0;
  if (max === r) h = ((g - b) / delta) % 6;
  else if (max === g) h = (b - r) / delta + 2;
  else h = (r - g) / delta + 4;
  return (h * 60 + 360) % 360;
}

function colorDistRgb(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function medianOf(arr) {
  if (!arr.length) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length * 0.5)];
}

export function estimateSkinToneRatio(rgba, width, height) {
  if (!rgba || !width || !height || rgba.length < width * height * 4) return 0;
  const edgeX = Math.max(1, Math.floor(width * 0.22));
  const edgeY = Math.max(1, Math.floor(height * 0.22));
  const stepX = Math.max(1, Math.floor(width / 96));
  const stepY = Math.max(1, Math.floor(height / 96));
  let weightedSkin = 0;
  let totalWeight = 0;
  for (let y = 0; y < height; y += stepY) {
    const onEdgeY = y < edgeY || y >= height - edgeY;
    for (let x = 0; x < width; x += stepX) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      // Tightened YCbCr skin-tone cluster rejecting mottled tan/gray granite countertops
      const luma = pixelLuma(r, g, b);
      const sat = pixelSaturation(r, g, b);
      const yVal = 16 + 0.257 * r + 0.504 * g + 0.098 * b;
      const cb = 128 - 0.148 * r - 0.291 * g + 0.439 * b;
      const cr = 128 + 0.439 * r - 0.368 * g - 0.071 * b;
      const isSkin = (
        luma >= 85 && luma <= 235
        && sat >= 0.22 && sat <= 0.65
        && yVal > 75 && cb >= 85 && cb <= 124 && cr >= 136 && cr <= 173
        && r > g && g >= b && (r - g) >= 18
      );
      const weight = (onEdgeY || x < edgeX || x >= width - edgeX) ? 1.5 : 1.0;
      totalWeight += weight;
      if (isSkin) weightedSkin += weight;
    }
  }
  return totalWeight ? Math.min(1, weightedSkin / totalWeight) : 0;
}

export function sampleCoverThemeFromBox(rgba, width, height, box) {
  return sampleCoverTheme(rgba, width, height, { cropBox: box });
}

export function sampleCoverTheme(rgba, width, height, options = {}) {
  const fallback = {
    coverHex: "#566d5e",
    coverDarkHex: "#3e4e44",
    accentHex: "#e6c880",
    material: "cloth",
    isLikelyCover: false,
    isNeutralFallback: true,
  };
  if (!rgba || !width || !height || rgba.length < width * height * 4) return fallback;

  // Sample strictly the cropped artwork/sheet box if provided, else center 36% x 36%.
  const cb = options?.cropBox;
  const hasBox = cb && Number(cb.w) > 0.05 && Number(cb.h) > 0.05;
  const x0 = hasBox ? Math.max(0, Math.floor(width * cb.x)) : Math.floor(width * 0.32);
  const x1 = hasBox ? Math.max(x0 + 1, Math.min(width, Math.floor(width * (cb.x + cb.w)))) : Math.max(x0 + 1, Math.floor(width * 0.68));
  const y0 = hasBox ? Math.max(0, Math.floor(height * cb.y)) : Math.floor(height * 0.32);
  const y1 = hasBox ? Math.max(y0 + 1, Math.min(height, Math.floor(height * (cb.y + cb.h)))) : Math.max(y0 + 1, Math.floor(height * 0.68));

  const samples = [];
  const stepX = Math.max(1, Math.floor((x1 - x0) / 48));
  const stepY = Math.max(1, Math.floor((y1 - y0) / 48));
  for (let y = y0; y < y1; y += stepY) {
    for (let x = x0; x < x1; x += stepX) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      samples.push({ r, g, b, luma: pixelLuma(r, g, b), sat: pixelSaturation(r, g, b) });
    }
  }
  if (!samples.length) return fallback;

  // Trim extreme top/bottom 10% brightness outliers (e.g. flash glare or deep creases).
  samples.sort((a, b) => a.luma - b.luma);
  const lo = Math.floor(samples.length * 0.1);
  const hi = Math.max(lo + 1, Math.ceil(samples.length * 0.9));
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let sumLuma = 0;
  let sumLumaSq = 0;
  let vibrantR = 0;
  let vibrantG = 0;
  let vibrantB = 0;
  let vibrantCount = 0;
  const count = hi - lo;
  for (let i = lo; i < hi; i += 1) {
    const s = samples[i];
    sumR += s.r;
    sumG += s.g;
    sumB += s.b;
    sumLuma += s.luma;
    sumLumaSq += s.luma * s.luma;
    if (hasBox && s.sat >= 0.22 && s.luma >= 40 && s.luma <= 215) {
      vibrantR += s.r;
      vibrantG += s.g;
      vibrantB += s.b;
      vibrantCount += 1;
    }
  }
  const useVibrant = hasBox && vibrantCount >= Math.max(12, count * 0.08);
  const r = useVibrant ? vibrantR / vibrantCount : sumR / count;
  const g = useVibrant ? vibrantG / vibrantCount : sumG / count;
  const b = useVibrant ? vibrantB / vibrantCount : sumB / count;
  const luma = pixelLuma(r, g, b);
  const meanLuma = sumLuma / count;
  const stdLuma = Math.sqrt(Math.max(0, sumLumaSq / count - meanLuma * meanLuma));
  const sat = pixelSaturation(r, g, b);
  const hue = rgbToHue(r, g, b);

  // Guard against mottled neutral-gray granite countertops washing out cover hex to #918e8b / #686664.
  const isNeutralMuddy = sat < 0.085 && luma >= 55 && luma <= 185;
  if (isNeutralMuddy && !hasBox) {
    return fallback;
  }

  const isLikelyCover = (
    !isNeutralMuddy
    && stdLuma <= 34
    && luma >= 28
    && luma <= 185
    && (sat >= 0.14 || luma <= 95)
  );

  let material = "linen";
  if (sat >= 0.12 && (hue <= 48 || hue >= 305)) {
    material = "leather";
  } else if (sat >= 0.1 && hue >= 75 && hue <= 185) {
    material = "cloth";
  } else {
    material = "linen";
  }

  const coverHex = isNeutralMuddy ? fallback.coverHex : rgbToHex(r, g, b);
  const coverDarkHex = isNeutralMuddy ? fallback.coverDarkHex : rgbToHex(r * 0.72, g * 0.72, b * 0.72);
  let accentHex = "#e6c880";
  if (luma > 180) {
    accentHex = "#2d241c";
  } else if (material === "leather" && hue >= 305) {
    accentHex = "#f5ebd6";
  } else if (material === "linen" && sat < 0.25 && luma < 110) {
    accentHex = "#f0dfb6";
  }

  return { coverHex, coverDarkHex, accentHex, material, isLikelyCover, isNeutralFallback: isNeutralMuddy };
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

function analyzeFramePixels(rgba, width, height) {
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

  const percentile = (frac) => {
    const target = innerCount * frac;
    let running = 0;
    for (let i = 0; i < 256; i += 1) {
      running += hist[i];
      if (running >= target) return i;
    }
    return 255;
  };

  return {
    lumas,
    sats,
    innerCount,
    p20: percentile(0.2),
    p80: percentile(0.8),
    p85: percentile(0.85),
  };
}

function estimateTabletopColor(rgba, lumas, sats, width, height, p20, p85) {
  const bx = Math.max(1, Math.floor(width * 0.08));
  const by = Math.max(1, Math.floor(height * 0.08));
  const step = Math.max(1, Math.floor(Math.min(width, height) / 90));

  const rs = [];
  const gs = [];
  const bs = [];
  const warmRs = [];
  const warmGs = [];
  const warmBs = [];
  let borderTotal = 0;
  let borderBgCount = 0;
  let warmBgCount = 0;

  for (let y = 0; y < height; y += step) {
    const isRowBorder = y < by || y >= height - by;
    for (let x = 0; x < width; x += step) {
      if (!isRowBorder && x >= bx && x < width - bx) continue;
      const p = y * width + x;
      const l = lumas[p];
      const s = sats[p];
      const idx = p * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      borderTotal += 1;
      const isWarm = s >= 0.22 && (r - b) >= 16 && l < Math.max(195, p85 + 2);
      const isBg = l < 175 || s > 0.22;
      if (isBg) {
        borderBgCount += 1;
        rs.push(r);
        gs.push(g);
        bs.push(b);
      }
      if (isWarm) {
        warmBgCount += 1;
        warmRs.push(r);
        warmGs.push(g);
        warmBs.push(b);
      }
    }
  }

  const warmBorderFrac = borderTotal ? warmBgCount / borderTotal : 0;
  const useWarmPool = warmBorderFrac >= 0.09 && warmRs.length >= 10;
  const tr = useWarmPool ? medianOf(warmRs) : (rs.length ? medianOf(rs) : 110);
  const tg = useWarmPool ? medianOf(warmGs) : (gs.length ? medianOf(gs) : 82);
  const tb = useWarmPool ? medianOf(warmBs) : (bs.length ? medianOf(bs) : 54);
  const tableSat = pixelSaturation(tr, tg, tb);
  const tableLuma = pixelLuma(tr, tg, tb);
  const tableRB = tr - tb;
  const borderBgFrac = borderTotal ? borderBgCount / borderTotal : 0;
  const warmBgFrac = borderBgCount ? warmBgCount / borderBgCount : 0;
  const isWarmTable = (useWarmPool && tableSat >= 0.22 && tableRB >= 16) || (tableSat >= 0.22 && tableRB >= 16 && warmBgFrac >= 0.45);
  const isDarkNeutralTable = !isWarmTable && tableLuma < 145;

  const isTabletopPixel = (p) => {
    const idx = p * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const l = lumas[p];
    const s = sats[p];
    if (isWarmTable) {
      // On warm/oak tables, never flag neutral black marker ink or bright saturated red/pink craft paper as tabletop.
      const isVividCraft = s >= 0.55 && (r - g) >= 70 && r >= 170;
      if (!isVividCraft && s >= 0.20 && (r - b) >= Math.max(16, tableRB * 0.40) && l < Math.max(185, p85 - 6)) {
        return true;
      }
      return false;
    }
    if (isDarkNeutralTable) {
      return l < Math.max(120, p85 - 52) && s <= 0.28;
    }
    const dist = colorDistRgb(r, g, b, tr, tg, tb);
    return l < Math.max(125, p85 - 45) && dist < 55;
  };

  return {
    tr,
    tg,
    tb,
    tableSat,
    tableLuma,
    tableRB,
    borderBgFrac,
    warmBgFrac,
    isWarmTable,
    isDarkNeutralTable,
    isTabletopPixel,
  };
}

function hasPhotoDetail(lumas, sats, width, box) {
  const padX = Math.floor(box.w * 0.15);
  const padY = Math.floor(box.h * 0.15);
  const x0 = box.x + padX;
  const x1 = Math.max(x0 + 1, box.x + box.w - padX);
  const y0 = box.y + padY;
  const y1 = Math.max(y0 + 1, box.y + box.h - padY);

  let count = 0;
  let sum = 0;
  let sumSq = 0;
  let satCount = 0;
  for (let y = y0; y < y1; y += 1) {
    const row = y * width;
    for (let x = x0; x < x1; x += 1) {
      const idx = row + x;
      const l = lumas[idx];
      count += 1;
      sum += l;
      sumSq += l * l;
      if (sats[idx] > 0.22) satCount += 1;
    }
  }
  if (!count) return false;
  const mean = sum / count;
  const stdLuma = Math.sqrt(Math.max(0, sumSq / count - mean * mean));
  const satFrac = satCount / count;
  return !(stdLuma < 15 && satFrac < 0.08);
}

function hasSheetContent(lumas, sats, width, box) {
  const padX = Math.floor(box.w * 0.12);
  const padY = Math.floor(box.h * 0.12);
  const x0 = box.x + padX;
  const x1 = Math.max(x0 + 1, box.x + box.w - padX);
  const y0 = box.y + padY;
  const y1 = Math.max(y0 + 1, box.y + box.h - padY);

  const hist = new Int32Array(256);
  let count = 0;
  let sum = 0;
  let sumSq = 0;
  for (let y = y0; y < y1; y += 1) {
    const row = y * width;
    for (let x = x0; x < x1; x += 1) {
      const idx = row + x;
      const l = lumas[idx];
      hist[Math.max(0, Math.min(255, Math.round(l)))] += 1;
      sum += l;
      sumSq += l * l;
      count += 1;
    }
  }
  if (!count) return false;

  let running = 0;
  let localMedian = 220;
  const target = count * 0.65;
  for (let i = 0; i < 256; i += 1) {
    running += hist[i];
    if (running >= target) {
      localMedian = i;
      break;
    }
  }

  let inkCount = 0;
  for (let y = y0; y < y1; y += 1) {
    const row = y * width;
    for (let x = x0; x < x1; x += 1) {
      const idx = row + x;
      if (lumas[idx] < localMedian - 16 || sats[idx] >= 0.14) inkCount += 1;
    }
  }
  const mean = sum / count;
  const stdLuma = Math.sqrt(Math.max(0, sumSq / count - mean * mean));
  const inkFrac = inkCount / count;
  return inkFrac >= 0.006 || stdLuma >= 5.5;
}

function findBestSplitAlongAxis(box, axis, lumas, mask, width) {
  const isHoriz = axis === "y"; // split horizontal line at some y between box.y..box.y+box.h
  const spanLen = isHoriz ? box.h : box.w;
  const crossLen = isHoriz ? box.w : box.h;
  if (spanLen < 24 || crossLen < 16) return -1;

  const startOffset = Math.floor(spanLen * 0.18);
  const endOffset = Math.ceil(spanLen * 0.82);
  const crossPad = Math.floor(crossLen * 0.15);
  const crossStart = crossPad;
  const crossEnd = Math.max(crossStart + 1, crossLen - crossPad);
  const crossCount = crossEnd - crossStart;

  const grads = new Float32Array(endOffset - startOffset);
  const stepFracs = new Float32Array(endOffset - startOffset);
  const coverage = new Float32Array(endOffset - startOffset);
  let maxCov = 0;

  for (let off = startOffset; off < endOffset; off += 1) {
    let gradSum = 0;
    let strongSteps = 0;
    let covSum = 0;
    for (let c = crossStart; c < crossEnd; c += 1) {
      const idxPrev = isHoriz
        ? (box.y + Math.max(0, off - 1)) * width + (box.x + c)
        : (box.y + c) * width + (box.x + Math.max(0, off - 1));
      const idxNext = isHoriz
        ? (box.y + Math.min(box.h - 1, off + 1)) * width + (box.x + c)
        : (box.y + c) * width + (box.x + Math.min(box.w - 1, off + 1));
      const idxCur = isHoriz
        ? (box.y + off) * width + (box.x + c)
        : (box.y + c) * width + (box.x + off);
      const diff = Math.abs(lumas[idxNext] - lumas[idxPrev]);
      gradSum += diff;
      if (diff >= 18) strongSteps += 1;
      if (mask && mask[idxCur]) covSum += 1;
    }
    const g = gradSum / crossCount;
    const sf = strongSteps / crossCount;
    const cov = covSum / crossCount;
    grads[off - startOffset] = g;
    stepFracs[off - startOffset] = sf;
    coverage[off - startOffset] = cov;
    if (cov > maxCov) maxCov = cov;
  }

  const sortedGrads = Array.from(grads).sort((a, b) => a - b);
  const medianGrad = sortedGrads[Math.floor(sortedGrads.length * 0.5)] || 0;
  const edgeThreshold = Math.max(24, medianGrad * 2.6);

  let bestOff = -1;
  let bestScore = 0;
  for (let i = 0; i < grads.length; i += 1) {
    const off = startOffset + i;
    const g = grads[i];
    const sf = stepFracs[i];
    const cov = coverage[i];
    const isEdgeSeam = g >= edgeThreshold && sf >= 0.72;
    const isWaist = mask && maxCov > 0.25 && cov < maxCov * 0.72;
    if (!isEdgeSeam && !isWaist) continue;
    const score = (isEdgeSeam ? (g / Math.max(1, edgeThreshold)) * sf : 0) + (isWaist ? (1 - cov / maxCov) * 1.6 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestOff = off;
    }
  }
  return bestOff;
}

function splitMergedCluster(box, lumas, sats, mask, width, height, depth = 0) {
  const total = width * height;
  const areaFrac = (box.w * box.h) / total;
  const aspect = Math.max(box.w, box.h) / Math.max(Math.min(box.w, box.h), 1);

  if (depth >= 2 || (areaFrac <= 0.16 && aspect <= 1.75)) {
    return [box];
  }

  const primaryAxis = box.h >= box.w ? "y" : "x";
  const axes = areaFrac > 0.24 ? [primaryAxis, primaryAxis === "y" ? "x" : "y"] : [primaryAxis];

  const minW = Math.max(14, Math.floor(width * 0.14));
  const minH = Math.max(14, Math.floor(height * 0.14));

  for (const axis of axes) {
    const splitOff = findBestSplitAlongAxis(box, axis, lumas, mask, width);
    if (splitOff < 0) continue;

    const first = axis === "y"
      ? { x: box.x, y: box.y, w: box.w, h: splitOff, area: box.w * splitOff }
      : { x: box.x, y: box.y, w: splitOff, h: box.h, area: splitOff * box.h };
    const second = axis === "y"
      ? { x: box.x, y: box.y + splitOff, w: box.w, h: box.h - splitOff, area: box.w * (box.h - splitOff) }
      : { x: box.x + splitOff, y: box.y, w: box.w - splitOff, h: box.h, area: (box.w - splitOff) * box.h };

    const validChild = (c) => {
      if (c.w < minW || c.h < minH) return false;
      const cAspect = Math.max(c.w, c.h) / Math.max(Math.min(c.w, c.h), 1);
      if (cAspect > 2.4) return false;
      return hasPhotoDetail(lumas, sats, width, c);
    };

    if (validChild(first) && validChild(second)) {
      return [
        ...splitMergedCluster(first, lumas, sats, mask, width, height, depth + 1),
        ...splitMergedCluster(second, lumas, sats, mask, width, height, depth + 1),
      ];
    }
  }

  return [box];
}

function detectPageBounds(lumas, sats, width, height, p80) {
  const thresh = p80 - 24;
  let minY = 0;
  let maxY = height - 1;
  let minX = 0;
  let maxX = width - 1;

  const rowBright = (y) => {
    let hit = 0;
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      if (lumas[row + x] >= thresh && sats[row + x] < 0.25) hit += 1;
    }
    return hit / width >= 0.25;
  };
  const colBright = (x) => {
    let hit = 0;
    for (let y = 0; y < height; y += 1) {
      const idx = y * width + x;
      if (lumas[idx] >= thresh && sats[idx] < 0.25) hit += 1;
    }
    return hit / height >= 0.25;
  };

  while (minY < height - 1 && !rowBright(minY)) minY += 1;
  while (maxY > minY && !rowBright(maxY)) maxY -= 1;
  while (minX < width - 1 && !colBright(minX)) minX += 1;
  while (maxX > minX && !colBright(maxX)) maxX -= 1;

  const valid = (maxX - minX) >= width * 0.4 && (maxY - minY) >= height * 0.4;
  return valid ? { minX, maxX, minY, maxY } : { minX: 0, maxX: width - 1, minY: 0, maxY: height - 1 };
}

function findBinderSpine(fg, lumas, sats, width, height, bounds) {
  const bW = bounds.maxX - bounds.minX + 1;
  const bH = bounds.maxY - bounds.minY + 1;
  if (bW < 30 || bH < 30) return null;

  const testAxis = (axis) => {
    const isVert = axis === "x"; // vertical spine cutting across columns x
    const span = isVert ? bW : bH;
    const perp = isVert ? bH : bW;
    const minOff = Math.floor(span * 0.18);
    const maxOff = Math.ceil(span * 0.82);
    const minBand = Math.max(2, Math.floor(span * 0.01));
    const maxBand = Math.max(minBand + 2, Math.ceil(span * 0.12));

    const lineScore = new Uint8Array(span);
    const lineFgFrac = new Float32Array(span);
    const lineSat = new Float32Array(span);
    const lineLuma = new Float32Array(span);

    for (let off = minOff; off < maxOff; off += 1) {
      let fgCount = 0;
      let satSum = 0;
      let lumaSum = 0;
      for (let k = 0; k < perp; k += 1) {
        const x = isVert ? bounds.minX + off : bounds.minX + k;
        const y = isVert ? bounds.minY + k : bounds.minY + off;
        const p = y * width + x;
        if (fg[p]) {
          fgCount += 1;
          satSum += sats[p];
          lumaSum += lumas[p];
        }
      }
      const fgFrac = fgCount / perp;
      const meanSat = fgCount ? satSum / fgCount : 1;
      const meanLuma = fgCount ? lumaSum / fgCount : 255;
      lineFgFrac[off] = fgFrac;
      lineSat[off] = meanSat;
      lineLuma[off] = meanLuma;
      // Metallic ring / gray-black binder spine is neutral (low sat) and runs across the spread,
      // OR a dark shadow crease bounded on both sides by bright cream album page pixels.
      if (fgFrac >= 0.72 && meanLuma < 175 && (meanSat < 0.19 || meanLuma < 85)) {
        lineScore[off] = 1;
      }
    }

    let best = null;
    let runStart = -1;
    for (let off = minOff; off <= maxOff; off += 1) {
      const hit = off < maxOff && lineScore[off] === 1;
      if (hit && runStart < 0) runStart = off;
      if (!hit && runStart >= 0) {
        const len = off - runStart;
        if (len >= minBand && len <= maxBand) {
          let peakFrac = 0;
          let satSum = 0;
          for (let j = runStart; j < off; j += 1) {
            if (lineFgFrac[j] > peakFrac) peakFrac = lineFgFrac[j];
            satSum += lineSat[j];
          }
          const avgSat = satSum / len;
          if (peakFrac >= 0.80 && (len >= 3 || peakFrac >= 0.90)) {
            // Confirm bright page paper exists on BOTH sides of the spine (avoids black cabinet edges on tabletop pans).
            const probe = Math.max(8, Math.round(span * 0.04));
            const leftOff = Math.max(0, runStart - probe);
            const rightOff = Math.min(span - 1, off + probe);
            let leftPage = 0;
            let rightPage = 0;
            for (let k = 0; k < perp; k += 2) {
              const lp = isVert ? (bounds.minY + k) * width + (bounds.minX + leftOff) : (bounds.minY + leftOff) * width + (bounds.minX + k);
              const rp = isVert ? (bounds.minY + k) * width + (bounds.minX + rightOff) : (bounds.minY + rightOff) * width + (bounds.minX + k);
              if (lumas[lp] >= 150 && sats[lp] <= 0.25) leftPage += 1;
              if (lumas[rp] >= 150 && sats[rp] <= 0.25) rightPage += 1;
            }
            const samplesSide = Math.max(1, Math.ceil(perp / 2));
            if (leftPage / samplesSide >= 0.14 && rightPage / samplesSide >= 0.14) {
              const score = peakFrac * (1 - Math.min(0.5, avgSat));
              if (!best || score > best.score) {
                best = { axis, start: runStart, end: off - 1, width: len, score };
              }
            }
          }
        }
        runStart = -1;
      }
    }
    return best;
  };

  // Prefer vertical spine on landscape frames, horizontal spine on portrait frames.
  const primary = bW >= bH ? "x" : "y";
  const secondary = primary === "x" ? "y" : "x";
  return testAxis(primary) || testAxis(secondary);
}

function suppressBinderSpine(fg, lumas, sats, width, height, bounds) {
  const spine = findBinderSpine(fg, lumas, sats, width, height, bounds);
  if (!spine) return false;

  // Clear slightly wider than the detected dark strip to detach metallic D-rings glued to adjacent prints.
  const pad = Math.max(2, Math.round((spine.axis === "x" ? (bounds.maxX - bounds.minX) : (bounds.maxY - bounds.minY)) * 0.012));
  if (spine.axis === "x") {
    const x0 = Math.max(bounds.minX, bounds.minX + spine.start - pad);
    const x1 = Math.min(bounds.maxX, bounds.minX + spine.end + pad);
    for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
      const row = y * width;
      for (let x = x0; x <= x1; x += 1) {
        if (sats[row + x] < 0.24 || lumas[row + x] < 130) fg[row + x] = 0;
      }
    }
  } else {
    const y0 = Math.max(bounds.minY, bounds.minY + spine.start - pad);
    const y1 = Math.min(bounds.maxY, bounds.minY + spine.end + pad);
    for (let y = y0; y <= y1; y += 1) {
      const row = y * width;
      for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
        if (sats[row + x] < 0.24 || lumas[row + x] < 130) fg[row + x] = 0;
      }
    }
  }
  return true;
}

function detectAlbumHasBinderSpine(lumas, sats, width, height, p80) {
  if (p80 < 145) return false;
  const bounds = detectPageBounds(lumas, sats, width, height, p80);
  const isolatedBrightCard = (
    bounds.minX >= Math.floor(width * 0.08)
    && bounds.maxX <= Math.floor(width * 0.92)
    && bounds.minY >= Math.floor(height * 0.08)
    && bounds.maxY <= Math.floor(height * 0.92)
  );
  if (isolatedBrightCard) return false;
  const total = width * height;
  const fg = new Uint8Array(total);
  const lumaThresh = p80 - 26;
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    const row = y * width;
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const i = row + x;
      if (lumas[i] < lumaThresh || sats[i] > 0.36 || (sats[i] > 0.24 && lumas[i] < p80 - 10)) fg[i] = 1;
    }
  }
  return Boolean(findBinderSpine(fg, lumas, sats, width, height, bounds));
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

function isTabletopSheetScene(lumas, sats, width, height, tableModel) {
  const total = width * height;
  if (!total) return false;
  let bgCount = 0;
  let paperCount = 0;

  for (let i = 0; i < total; i += 1) {
    const l = lumas[i];
    const s = sats[i];
    if (l < 168 || s > 0.22) bgCount += 1;
    if (l >= 165 && s <= 0.18) paperCount += 1;
  }
  const bgFrac = bgCount / total;
  const paperFrac = paperCount / total;
  if (bgFrac < 0.22 || paperFrac < 0.08 || paperFrac > 0.84) return false;
  if (tableModel.borderBgFrac < 0.45) return false;
  return tableModel.isWarmTable || tableModel.isDarkNeutralTable;
}

export function isLikelyTabletopFrame(rgba, width, height) {
  if (!rgba || !width || !height || rgba.length < width * height * 4) return false;
  const { lumas, sats, innerCount, p20, p85 } = analyzeFramePixels(rgba, width, height);
  if (!innerCount) return false;
  const tableModel = estimateTabletopColor(rgba, lumas, sats, width, height, p20, p85);
  return isTabletopSheetScene(lumas, sats, width, height, tableModel);
}

function perimeterTableFrac(rgba, tableModel, width, height, box) {
  const halo = 4;
  let total = 0;
  let matches = 0;

  const sample = (x, y) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const p = y * width + x;
    total += 1;
    if (tableModel.isTabletopPixel(p)) {
      matches += 1;
    } else {
      const idx = p * 4;
      const dist = colorDistRgb(rgba[idx], rgba[idx + 1], rgba[idx + 2], tableModel.tr, tableModel.tg, tableModel.tb);
      if (dist < 62) matches += 1;
    }
  };

  if (box.y > 2) {
    const y0 = Math.max(0, box.y - halo);
    for (let y = y0; y < box.y; y += 1) {
      for (let x = box.x; x < box.x + box.w; x += 2) sample(x, y);
    }
  }
  if (box.y + box.h < height - 2) {
    const y1 = Math.min(height, box.y + box.h + halo);
    for (let y = box.y + box.h; y < y1; y += 1) {
      for (let x = box.x; x < box.x + box.w; x += 2) sample(x, y);
    }
  }
  if (box.x > 2) {
    const x0 = Math.max(0, box.x - halo);
    for (let x = x0; x < box.x; x += 1) {
      for (let y = box.y; y < box.y + box.h; y += 2) sample(x, y);
    }
  }
  if (box.x + box.w < width - 2) {
    const x1 = Math.min(width, box.x + box.w + halo);
    for (let x = box.x + box.w; x < x1; x += 1) {
      for (let y = box.y; y < box.y + box.h; y += 2) sample(x, y);
    }
  }

  return total ? matches / total : 0;
}

function splitLooseBoxOnTableValley(box, tableMask, width, height, depth = 0) {
  const total = width * height;
  const areaFrac = (box.w * box.h) / total;
  const aspect = Math.max(box.w, box.h) / Math.max(Math.min(box.w, box.h), 1);
  if (depth >= 2 || (areaFrac <= 0.24 && aspect <= 1.55)) return [box];

  const minW = Math.max(16, Math.floor(width * 0.12));
  const minH = Math.max(16, Math.floor(height * 0.12));

  const tryAxis = (axis) => {
    const isHoriz = axis === "y";
    const spanLen = isHoriz ? box.h : box.w;
    const crossLen = isHoriz ? box.w : box.h;
    if (spanLen < 24 || crossLen < 16) return -1;
    const startOff = Math.floor(spanLen * 0.18);
    const endOff = Math.ceil(spanLen * 0.82);

    let bestOff = -1;
    let bestFrac = 0;
    for (let off = startOff; off < endOff; off += 1) {
      let tableHits = 0;
      for (let c = 0; c < crossLen; c += 1) {
        const p = isHoriz
          ? (box.y + off) * width + (box.x + c)
          : (box.y + c) * width + (box.x + off);
        if (tableMask[p]) tableHits += 1;
      }
      const frac = tableHits / crossLen;
      if (frac >= 0.56 && frac > bestFrac) {
        bestFrac = frac;
        bestOff = off;
      }
    }
    return bestOff;
  };

  const axes = box.w >= box.h ? ["x", "y"] : ["y", "x"];
  for (const axis of axes) {
    const splitOff = tryAxis(axis);
    if (splitOff < 0) continue;
    const first = axis === "y"
      ? { x: box.x, y: box.y, w: box.w, h: splitOff, area: box.w * splitOff, pixels: Math.round(box.pixels * (splitOff / box.h)) }
      : { x: box.x, y: box.y, w: splitOff, h: box.h, area: splitOff * box.h, pixels: Math.round(box.pixels * (splitOff / box.w)) };
    const second = axis === "y"
      ? { x: box.x, y: box.y + splitOff, w: box.w, h: box.h - splitOff, area: box.w * (box.h - splitOff), pixels: Math.round(box.pixels * ((box.h - splitOff) / box.h)) }
      : { x: box.x + splitOff, y: box.y, w: box.w - splitOff, h: box.h, area: (box.w - splitOff) * box.h, pixels: Math.round(box.pixels * ((box.w - splitOff) / box.w)) };
    if (first.w >= minW && first.h >= minH && second.w >= minW && second.h >= minH) {
      return [
        ...splitLooseBoxOnTableValley(first, tableMask, width, height, depth + 1),
        ...splitLooseBoxOnTableValley(second, tableMask, width, height, depth + 1),
      ];
    }
  }
  return [box];
}

function tightenBoxToSheet(box, sheetMask, width, height) {
  let minX = box.x + box.w;
  let maxX = box.x - 1;
  let minY = box.y + box.h;
  let maxY = box.y - 1;
  let pixels = 0;
  for (let y = box.y; y < box.y + box.h; y += 1) {
    const row = y * width;
    for (let x = box.x; x < box.x + box.w; x += 1) {
      if (!sheetMask[row + x]) continue;
      pixels += 1;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (pixels <= 0 || maxX < minX || maxY < minY) return null;
  const w = maxX - minX + 1;
  const h = maxY - minY + 1;
  return { x: minX, y: minY, w, h, area: w * h, pixels };
}

function detectLooseSheets(rgba, lumas, sats, width, height, p20, p85, tableModel, strictContent = true) {
  const total = width * height;
  const litPaperThresh = Math.max(148, p85 - 34);
  const shadowPaperThresh = Math.max(105, p85 - 80);
  const rbCap = Math.max(24, tableModel.tableRB * 0.45);
  const paper = new Uint8Array(total);
  const tableMask = new Uint8Array(total);

  for (let p = 0; p < total; p += 1) {
    const idx = p * 4;
    const r = rgba[idx];
    const g = rgba[idx + 1];
    const b = rgba[idx + 2];
    const l = lumas[p];
    const s = sats[p];
    const isLitPaper = s <= 0.21 && l >= litPaperThresh;
    const isShadowPaper = (
      tableModel.isWarmTable
      && s <= 0.21
      && l >= shadowPaperThresh
      && (r - b) <= rbCap
      && colorDistRgb(r, g, b, tableModel.tr, tableModel.tg, tableModel.tb) >= 42
    );
    if (isLitPaper || isShadowPaper) {
      paper[p] = 1;
    }
    if (tableModel.isTabletopPixel(p)) {
      tableMask[p] = 1;
    }
  }

  // BFS exterior background strictly from non-paper border pixels through non-paper pixels.
  // Never run outward morphClose across wood gaps so adjacent loose sheets stay separate!
  const exterior = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;
  const enqueue = (p) => {
    if (paper[p] === 0 && exterior[p] === 0) {
      exterior[p] = 1;
      queue[tail++] = p;
    }
  };
  for (let x = 0; x < width; x += 1) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 0; y < height; y += 1) {
    enqueue(y * width);
    enqueue(y * width + (width - 1));
  }
  while (head < tail) {
    const p = queue[head++];
    const y = Math.floor(p / width);
    const x = p - y * width;
    if (x > 0) enqueue(p - 1);
    if (x + 1 < width) enqueue(p + 1);
    if (y > 0) enqueue(p - width);
    if (y + 1 < height) enqueue(p + width);
  }

  // Enclosed dark/colored ink strokes inside each white sheet become solid sheet interior.
  const filled = new Uint8Array(total);
  for (let p = 0; p < total; p += 1) {
    if (exterior[p] === 0) filled[p] = 1;
  }
  // Shave 1px wispy paper bridges after hole-filling.
  const clean = morphOpen(filled, width, height, 1);
  const comps = extractComponents(clean, width, height);

  const interior = [];
  const edgeAllowed = [];
  const splitCandidates = [];

  for (const c of comps) {
    const rawAreaFrac = c.pixels / total;
    if (rawAreaFrac < 0.025 || rawAreaFrac > 0.88) continue;
    const baseBox = { x: c.x, y: c.y, w: c.w, h: c.h, area: c.w * c.h, pixels: c.pixels };
    const pieces = splitLooseBoxOnTableValley(baseBox, tableMask, width, height, 0);
    for (const piece of pieces) {
      const tight = pieces.length > 1 ? tightenBoxToSheet(piece, clean, width, height) : piece;
      if (!tight) continue;
      splitCandidates.push(tight);
    }
  }

  for (const box of splitCandidates) {
    const areaFrac = box.pixels / total;
    if (areaFrac < 0.025 || areaFrac > 0.85 || box.area <= 0) continue;
    const fill = box.pixels / box.area;
    const aspect = Math.max(box.w, box.h) / Math.max(Math.min(box.w, box.h), 1);
    if (fill < 0.52 || aspect > 2.4) continue;

    if (strictContent) {
      const pFrac = perimeterTableFrac(rgba, tableModel, width, height, box);
      if (pFrac < 0.35) continue;
      if (!hasSheetContent(lumas, sats, width, box)) continue;
    }

    const touchesEdges = Number(box.x <= 2) + Number(box.y <= 2) + Number(box.x + box.w >= width - 2) + Number(box.y + box.h >= height - 2);
    if (touchesEdges === 0) {
      interior.push(box);
    } else if (touchesEdges === 1 && areaFrac >= 0.14) {
      edgeAllowed.push(box);
    } else if (touchesEdges === 2 && areaFrac >= 0.3 && fill >= 0.72) {
      edgeAllowed.push(box);
    } else if (!strictContent && (touchesEdges <= 1 || (touchesEdges === 2 && areaFrac >= 0.35))) {
      edgeAllowed.push(box);
    }
  }

  // Keep intact interior drawings AND large single-edge coloring sheets (e.g. tall Santa/Gingerbread sheets),
  // ignoring small edge-clipped scraps from panning.
  if (interior.length) {
    const combined = [...interior];
    for (const eb of edgeAllowed) {
      const ebArea = eb.pixels / total;
      if (ebArea >= 0.18) combined.push(eb);
    }
    return combined;
  }
  return edgeAllowed;
}

function formatNormalizedBoxes(boxes, width, height, trimFrac = 0.012) {
  const bucketHeight = Math.max(1, height * 0.22);
  boxes.sort((a, b) => {
    const rowA = Math.floor((a.y + a.h * 0.5) / bucketHeight);
    const rowB = Math.floor((b.y + b.h * 0.5) / bucketHeight);
    if (rowA !== rowB) return rowA - rowB;
    return a.x - b.x;
  });
  return boxes.map((b) => {
    const padX = b.w * trimFrac;
    const padY = b.h * trimFrac;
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

export function detectPrintBoxes(rgba, width, height, options = {}) {
  const contentType = options?.contentType || "auto";
  if (!rgba || !width || !height || rgba.length < width * height * 4) return [];
  const total = width * height;
  const { lumas, sats, innerCount, p20, p80, p85 } = analyzeFramePixels(rgba, width, height);
  if (!innerCount) return [];

  const radius = Math.max(1, Math.min(2, Math.round(Math.min(width, height) / 140)));
  const tableModel = estimateTabletopColor(rgba, lumas, sats, width, height, p20, p85);

  // Strategy L: bright or shadowed white/ivory loose sheets (kids' fridge art, recipe cards) on a table.
  // Never run splitMergedCluster() on loose drawings so marker outlines never slice a drawing in half.
  // In auto mode, skip Strategy L when the frame clearly shows a photo-album binder spine.
  const hasSpine = contentType === "auto"
    && !(tableModel.borderBgFrac >= 0.65 && isTabletopSheetScene(lumas, sats, width, height, tableModel))
    && detectAlbumHasBinderSpine(lumas, sats, width, height, p80);
  const shouldTryLoose = contentType === "loose"
    || (contentType === "auto" && !hasSpine && isTabletopSheetScene(lumas, sats, width, height, tableModel));
  if (shouldTryLoose) {
    const sheets = detectLooseSheets(
      rgba,
      lumas,
      sats,
      width,
      height,
      p20,
      p85,
      tableModel,
      contentType !== "loose",
    );
    if (sheets.length) {
      return formatNormalizedBoxes(nonMaxSuppress(sheets, 8), width, height, 0.005);
    }
  }

  let candidates = [];
  let lowFillSplitCandidates = [];
  let activeMask = null;
  let usedStrategyA = false;

  // Strategy A: cream/light magnetic album page containing darker or saturated prints
  if (contentType !== "loose" && p80 >= 145) {
    const bounds = detectPageBounds(lumas, sats, width, height, p80);
    const isolatedBrightCard = (
      bounds.minX >= Math.floor(width * 0.08)
      && bounds.maxX <= Math.floor(width * 0.92)
      && bounds.minY >= Math.floor(height * 0.08)
      && bounds.maxY <= Math.floor(height * 0.92)
    );
    if (!isolatedBrightCard) {
      usedStrategyA = true;
      const fg = new Uint8Array(total);
      const lumaThresh = p80 - 26;
      for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
        const row = y * width;
        for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
          const i = row + x;
          // Yellowed-adhesive guard: ignore bright cream/yellowed magnetic-page borders (high luma, moderate sat).
          if (lumas[i] < lumaThresh || sats[i] > 0.36 || (sats[i] > 0.24 && lumas[i] < p80 - 10)) {
            fg[i] = 1;
          }
        }
      }
      suppressBinderSpine(fg, lumas, sats, width, height, bounds);
      const clean = morphOpen(fg, width, height, radius);
      activeMask = clean;
      const comps = extractComponents(clean, width, height);
      for (const c of comps) {
        const areaFrac = c.pixels / total;
        const boxArea = c.w * c.h;
        if (areaFrac < 0.018 || areaFrac > 0.65 || boxArea <= 0) continue;
        const fill = c.pixels / boxArea;
        const aspect = Math.max(c.w, c.h) / Math.max(Math.min(c.w, c.h), 1);
        const touchesEdges = Number(c.x <= 2) + Number(c.y <= 2) + Number(c.x + c.w >= width - 2) + Number(c.y + c.h >= height - 2);
        if (aspect > 3.2) continue;

        const box = { x: c.x, y: c.y, w: c.w, h: c.h, area: boxArea };
        if (touchesEdges >= 2) {
          // Recover tight-zoomed corner prints when compact, high-fill, and detailed.
          const validCornerPrint = (
            touchesEdges === 2
            && fill >= 0.62
            && areaFrac >= 0.03
            && areaFrac <= 0.45
            && c.w <= width * 0.78
            && c.h <= height * 0.78
          );
          if (!validCornerPrint || !hasPhotoDetail(lumas, sats, width, box)) continue;
          candidates.push(box);
          continue;
        }

        if (fill >= 0.54) {
          if (!hasPhotoDetail(lumas, sats, width, box)) continue;
          candidates.push(box);
        } else if (fill >= 0.44 && areaFrac >= 0.12) {
          // Allow L-shaped or slightly spine-glued clusters ONLY if splitting produces >= 2 valid prints.
          lowFillSplitCandidates.push(box);
        }
      }
    }
  }

  // Strategy B fallback: single bright rectangular print/card on a darker tabletop
  if (!candidates.length && !lowFillSplitCandidates.length && p85 - p20 >= 40) {
    const fg = new Uint8Array(total);
    const brightThresh = (p20 + p85) * 0.5;
    for (let i = 0; i < total; i += 1) {
      if (lumas[i] > brightThresh) fg[i] = 1;
    }
    const clean = morphOpen(fg, width, height, radius);
    activeMask = clean;
    const comps = extractComponents(clean, width, height);
    for (const c of comps) {
      const areaFrac = c.pixels / total;
      const boxArea = c.w * c.h;
      if (areaFrac < 0.15 || areaFrac > 0.88 || boxArea <= 0) continue;
      const fill = c.pixels / boxArea;
      const aspect = Math.max(c.w, c.h) / Math.max(Math.min(c.w, c.h), 1);
      const touchesEdges = Number(c.x <= 2) + Number(c.y <= 2) + Number(c.x + c.w >= width - 2) + Number(c.y + c.h >= height - 2);
      if (touchesEdges > 1 || fill < 0.62 || aspect > 2.4) continue;
      const box = { x: c.x, y: c.y, w: c.w, h: c.h, area: boxArea };
      if (!hasPhotoDetail(lumas, sats, width, box)) continue;
      candidates.push(box);
    }
  }

  if (!candidates.length && !lowFillSplitCandidates.length) return [];

  // Recursively split touching or overlapping clusters on multi-print pages (Strategy A).
  const expanded = [];
  if (usedStrategyA) {
    for (const box of candidates) {
      expanded.push(...splitMergedCluster(box, lumas, sats, activeMask, width, height, 0));
    }
    for (const box of lowFillSplitCandidates) {
      const splitPieces = splitMergedCluster(box, lumas, sats, activeMask, width, height, 0);
      if (splitPieces.length >= 2) {
        expanded.push(...splitPieces);
      }
    }
  } else {
    expanded.push(...candidates);
  }

  const kept = nonMaxSuppress(
    expanded.filter((b) => hasPhotoDetail(lumas, sats, width, b)),
    8,
  );
  return formatNormalizedBoxes(kept, width, height, 0.012);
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
