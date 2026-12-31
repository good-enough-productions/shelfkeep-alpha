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

export function sampleCoverTheme(rgba, width, height) {
  const fallback = {
    coverHex: "#566d5e",
    coverDarkHex: "#3e4e44",
    accentHex: "#e6c880",
    material: "cloth",
    isLikelyCover: false,
  };
  if (!rgba || !width || !height || rgba.length < width * height * 4) return fallback;

  // Sample strictly the center 36% x 36% to ignore outer tabletop/background.
  const x0 = Math.floor(width * 0.32);
  const x1 = Math.max(x0 + 1, Math.floor(width * 0.68));
  const y0 = Math.floor(height * 0.32);
  const y1 = Math.max(y0 + 1, Math.floor(height * 0.68));

  const samples = [];
  const stepX = Math.max(1, Math.floor((x1 - x0) / 48));
  const stepY = Math.max(1, Math.floor((y1 - y0) / 48));
  for (let y = y0; y < y1; y += stepY) {
    for (let x = x0; x < x1; x += stepX) {
      const idx = (y * width + x) * 4;
      const r = rgba[idx];
      const g = rgba[idx + 1];
      const b = rgba[idx + 2];
      samples.push({ r, g, b, luma: pixelLuma(r, g, b) });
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
  const count = hi - lo;
  for (let i = lo; i < hi; i += 1) {
    sumR += samples[i].r;
    sumG += samples[i].g;
    sumB += samples[i].b;
    sumLuma += samples[i].luma;
    sumLumaSq += samples[i].luma * samples[i].luma;
  }
  const r = sumR / count;
  const g = sumG / count;
  const b = sumB / count;
  const luma = pixelLuma(r, g, b);
  const meanLuma = sumLuma / count;
  const stdLuma = Math.sqrt(Math.max(0, sumLumaSq / count - meanLuma * meanLuma));
  const sat = pixelSaturation(r, g, b);
  const hue = rgbToHue(r, g, b);

  const isLikelyCover = (
    stdLuma <= 34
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

  const coverHex = rgbToHex(r, g, b);
  const coverDarkHex = rgbToHex(r * 0.72, g * 0.72, b * 0.72);
  let accentHex = "#e6c880";
  if (luma > 180) {
    accentHex = "#2d241c";
  } else if (material === "leather" && hue >= 305) {
    accentHex = "#f5ebd6";
  } else if (material === "linen" && sat < 0.25 && luma < 110) {
    accentHex = "#f0dfb6";
  }

  return { coverHex, coverDarkHex, accentHex, material, isLikelyCover };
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

function morphClose(mask, width, height, radius = 2) {
  return erodeSquare(dilateSquare(mask, width, height, radius), width, height, radius);
}

function isTabletopSheetScene(lumas, sats, width, height) {
  const total = width * height;
  if (!total) return false;
  let bgCount = 0;
  let paperCount = 0;
  let borderCount = 0;
  let borderBgCount = 0;
  const bx = Math.max(1, Math.floor(width * 0.08));
  const by = Math.max(1, Math.floor(height * 0.08));

  for (let y = 0; y < height; y += 1) {
    const isRowBorder = y < by || y >= height - by;
    const row = y * width;
    for (let x = 0; x < width; x += 1) {
      const i = row + x;
      const l = lumas[i];
      const s = sats[i];
      const isWarmOrDark = l < 168 || s > 0.22;
      const isBrightPaper = l >= 165 && s <= 0.18;
      if (isWarmOrDark) bgCount += 1;
      if (isBrightPaper) paperCount += 1;
      if (isRowBorder || x < bx || x >= width - bx) {
        borderCount += 1;
        if (isWarmOrDark) borderBgCount += 1;
      }
    }
  }
  const bgFrac = bgCount / total;
  const paperFrac = paperCount / total;
  const borderBgFrac = borderCount ? borderBgCount / borderCount : 0;
  return bgFrac >= 0.22 && paperFrac >= 0.1 && paperFrac <= 0.84 && borderBgFrac >= 0.45;
}

function detectLooseSheets(lumas, sats, width, height, p85, radius) {
  const total = width * height;
  const paperThresh = Math.max(152, p85 - 32);
  const paper = new Uint8Array(total);
  for (let i = 0; i < total; i += 1) {
    if (lumas[i] >= paperThresh && sats[i] <= 0.2) paper[i] = 1;
  }
  // Close FIRST so dark marker/crayon outlines inside white drawings stay merged into ONE solid sheet!
  const closed = morphClose(paper, width, height, Math.max(2, radius));
  const clean = morphOpen(closed, width, height, 1);
  const comps = extractComponents(clean, width, height);

  const interior = [];
  const edgeClipped = [];
  for (const c of comps) {
    const areaFrac = c.pixels / total;
    const boxArea = c.w * c.h;
    if (areaFrac < 0.025 || areaFrac > 0.85 || boxArea <= 0) continue;
    const fill = c.pixels / boxArea;
    const aspect = Math.max(c.w, c.h) / Math.max(Math.min(c.w, c.h), 1);
    if (fill < 0.52 || aspect > 2.4) continue;
    const touchesEdges = Number(c.x <= 2) + Number(c.y <= 2) + Number(c.x + c.w >= width - 2) + Number(c.y + c.h >= height - 2);
    const box = { x: c.x, y: c.y, w: c.w, h: c.h, area: boxArea };
    if (touchesEdges === 0) {
      interior.push(box);
    } else if (touchesEdges <= 1 || (touchesEdges === 2 && areaFrac >= 0.35)) {
      edgeClipped.push(box);
    }
  }

  // Prefer intact interior drawings when panning across a table so half-clipped edge sheets are ignored.
  return interior.length ? interior : edgeClipped;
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

function sheetInteriorWhiteFrac(lumas, sats, width, box, paperThresh) {
  const padX = Math.floor(box.w * 0.12);
  const padY = Math.floor(box.h * 0.12);
  const x0 = box.x + padX;
  const x1 = Math.max(x0 + 1, box.x + box.w - padX);
  const y0 = box.y + padY;
  const y1 = Math.max(y0 + 1, box.y + box.h - padY);
  let count = 0;
  let whiteCount = 0;
  for (let y = y0; y < y1; y += 1) {
    const row = y * width;
    for (let x = x0; x < x1; x += 1) {
      const idx = row + x;
      count += 1;
      if (lumas[idx] >= paperThresh && sats[idx] <= 0.2) whiteCount += 1;
    }
  }
  return count ? whiteCount / count : 0;
}

export function detectPrintBoxes(rgba, width, height, options = {}) {
  const contentType = options?.contentType || "auto";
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

  // Strategy L: bright white/ivory loose sheets (kids' fridge art, recipe cards) on a darker/warm table.
  // Never run splitMergedCluster() on loose drawings so marker outlines never slice a drawing in half.
  const shouldTryLoose = contentType === "loose"
    || (contentType === "auto" && isTabletopSheetScene(lumas, sats, width, height));
  if (shouldTryLoose) {
    const sheets = detectLooseSheets(lumas, sats, width, height, p85, radius);
    const paperThresh = Math.max(152, p85 - 32);
    const clearlyLooseSheets = (
      contentType === "loose"
      || sheets.length >= 2
      || (sheets.length === 1 && sheetInteriorWhiteFrac(lumas, sats, width, sheets[0], paperThresh) >= 0.72)
    );
    if (sheets.length && clearlyLooseSheets) {
      return formatNormalizedBoxes(nonMaxSuppress(sheets, 8), width, height, 0.005);
    }
  }

  let candidates = [];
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
          if (lumas[i] < lumaThresh || sats[i] > 0.24) fg[i] = 1;
        }
      }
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
        if (touchesEdges >= 2 || fill < 0.54 || aspect > 3.2) continue;
        const box = { x: c.x, y: c.y, w: c.w, h: c.h, area: boxArea };
        if (!hasPhotoDetail(lumas, sats, width, box)) continue;
        candidates.push(box);
      }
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

  if (!candidates.length) return [];

  // Recursively split touching or overlapping clusters on multi-print pages (Strategy A).
  const expanded = [];
  if (usedStrategyA) {
    for (const box of candidates) {
      expanded.push(...splitMergedCluster(box, lumas, sats, activeMask, width, height, 0));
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
