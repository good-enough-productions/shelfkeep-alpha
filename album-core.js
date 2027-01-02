export const MAX_IMAGES = 250;
export const MAX_VIDEO_SAMPLES = 80;

export const EXPORT_PRESETS = Object.freeze({
  full: Object.freeze({
    id: "full",
    label: "Full quality",
    scaleFactor: 1,
  }),
  compact: Object.freeze({
    id: "compact",
    label: "Smaller for sharing",
    scaleFactor: 0.48,
    maxDimension: 1200,
    quality: 0.78,
  }),
});

export const TEMPLATES = Object.freeze({
  garden: {
    id: "garden",
    name: "Garden cloth",
    cover: "#607266",
    coverDark: "#394a40",
    paper: "#f6f0df",
    accent: "#d8b66c",
  },
  heritage: {
    id: "heritage",
    name: "Heritage leather",
    cover: "#704334",
    coverDark: "#3f241d",
    paper: "#f2e8d2",
    accent: "#cfad67",
  },
  midnight: {
    id: "midnight",
    name: "Midnight linen",
    cover: "#3d5160",
    coverDark: "#202e38",
    paper: "#f5efe3",
    accent: "#cfb16e",
  },
});

const collator = new Intl.Collator(undefined, {
  numeric: true,
  sensitivity: "base",
});

export function naturalCompare(left, right) {
  return collator.compare(String(left ?? ""), String(right ?? ""));
}

export function sortPhotoFiles(files) {
  return Array.from(files ?? []).sort((a, b) => {
    const left = a.webkitRelativePath || a.name || "";
    const right = b.webkitRelativePath || b.name || "";
    return naturalCompare(left, right);
  });
}

export function titleFromFilename(filename) {
  const base = String(filename ?? "")
    .replace(/^.*[\\/]/, "")
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!base) return "Untitled photo";
  return base.replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function isCameraFilename(filename) {
  const name = String(filename ?? "").replace(/^.*[\\/]/, "").trim();
  if (!name) return false;
  return (
    /^(pxl|img|vid|dji|mvimg|dsc|mov|mvi|dcim|capture|screen)[_\-\s]?\d{4,}/i.test(name)
    || /^\d{8}[_\-\s]\d{4,}/.test(name)
    || /\.ts(\.[^.]+)?$/i.test(name)
  );
}

export function friendlyAlbumTitle(filename, fallback = "Family Keepsake Album") {
  const name = String(filename ?? "").replace(/^.*[\\/]/, "").trim();
  if (!name || isCameraFilename(name)) return fallback;
  const cleaned = titleFromFilename(name);
  return !cleaned || cleaned === "Untitled photo" ? fallback : cleaned;
}

export function slugify(value) {
  const slug = String(value ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "shelfkeep-album";
}

export function formatBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(1)} GB`;
}

export function chunk(items, size) {
  const output = [];
  const safeSize = Math.max(1, Math.trunc(Number(size) || 1));
  for (let index = 0; index < items.length; index += safeSize) {
    output.push(items.slice(index, index + safeSize));
  }
  return output;
}

export function sampleFrameTimes(durationSeconds, maxSamples = MAX_VIDEO_SAMPLES) {
  const duration = Number(durationSeconds);
  const limit = Math.max(1, Math.min(Math.trunc(Number(maxSamples) || 1), MAX_VIDEO_SAMPLES));
  if (!Number.isFinite(duration) || duration <= 0) return [];
  if (duration <= 0.6) return [Math.min(0.05, duration / 2)];

  const idealCount = Math.max(8, Math.ceil(duration / 1.0));
  const count = Math.min(limit, idealCount);
  const start = Math.min(0.35, duration * 0.05);
  const end = Math.max(start, duration - Math.min(0.25, duration * 0.03));
  if (count === 1) return [start];

  return Array.from({ length: count }, (_, index) => {
    const ratio = index / (count - 1);
    return Number((start + (end - start) * ratio).toFixed(3));
  });
}

export function estimateExportBytes(album, presetId = "full") {
  const items = Array.isArray(album?.items) ? album.items : [];
  if (!items.length) return 0;
  const coverBytes = Number(album?.cover?.blob?.size || 0);
  const itemBytes = items.reduce((sum, item) => sum + Number(item?.blob?.size || 0), 0);
  const rawBytes = coverBytes + itemBytes;
  if (rawBytes <= 0) return 0;
  const preset = EXPORT_PRESETS[presetId] || EXPORT_PRESETS.full;
  let effectiveImageBytes = rawBytes;
  if (preset.id === "compact") {
    const scaled = Math.round(rawBytes * preset.scaleFactor);
    const floor = Math.min(rawBytes, items.length * 45_000);
    effectiveImageBytes = Math.max(scaled, floor);
  }
  return Math.ceil((effectiveImageBytes * 4) / 3) + 15_000;
}

export function buildShareWarningText(title, estimatedBytes) {
  const cleanTitle = String(title || "ShelfKeep Album").trim() || "ShelfKeep Album";
  const sizeLabel = formatBytes(estimatedBytes);
  return `Here is "${cleanTitle}" (${sizeLabel}) — open the .html file in Chrome, Safari, or Edge, no login needed. All photos are embedded directly inside this private file, so please share it only with people you trust.`;
}

export function detectVideoCodecHint(filename) {
  const name = String(filename ?? "").trim().toLowerCase();
  if (name.endsWith(".mov") || name.endsWith(".m4v")) {
    return "QuickTime .MOV detected: if Chrome cannot decode iPhone HEVC video, try Safari or re-export as H.264 .MP4.";
  }
  return "";
}

export function countHeicFiles(files) {
  return Array.from(files ?? []).filter((file) => {
    const type = String(file?.type || "").toLowerCase();
    const name = String(file?.name || "").toLowerCase();
    return type === "image/heic" || type === "image/heif" || name.endsWith(".heic") || name.endsWith(".heif");
  }).length;
}

export function formatVideoPreflight(durationSeconds, fileBytes, maxSamples = MAX_VIDEO_SAMPLES, filename = "") {
  const duration = Number(durationSeconds);
  const bytes = Number(fileBytes) || 0;
  const limit = Math.max(1, Math.min(Math.trunc(Number(maxSamples) || MAX_VIDEO_SAMPLES), MAX_VIDEO_SAMPLES));
  const codecHint = detectVideoCodecHint(filename);
  if (!Number.isFinite(duration) || duration <= 0) {
    const warning = codecHint ? `Could not read video length. ${codecHint}` : "Could not read video length.";
    return { durationLabel: "unknown", sampleCount: 0, spacingSeconds: 0, warning };
  }
  const totalSeconds = Math.round(duration);
  const durationLabel = `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, "0")}`;
  const times = sampleFrameTimes(duration, limit);
  const sampleCount = times.length;
  const spacingSeconds = sampleCount > 1
    ? Number(((times[times.length - 1] - times[0]) / (sampleCount - 1)).toFixed(1))
    : 0;
  const sizeWarning = duration > 240 || bytes > 300 * 1024 * 1024
    ? "Long or large video: on older phones, clips under 3 min / 300 MB process fastest. Desktop handles larger files better."
    : "";
  const warning = [sizeWarning, codecHint].filter(Boolean).join(" ");
  return { durationLabel, sampleCount, spacingSeconds, warning };
}

export function mapPositionAcrossModes(album, fromMode, fromPosition, toMode) {
  if (!album || !Array.isArray(album.items) || !album.items.length || fromPosition <= 0) return 0;
  const fromEntries = buildViewEntries(album, fromMode);
  const safeFrom = Math.max(0, Math.min(Math.trunc(Number(fromPosition)) || 0, fromEntries.length - 1));
  const current = fromEntries[safeFrom];
  const photoIndex = Number(current?.startIndex ?? 0);
  const toEntries = buildViewEntries(album, toMode);
  for (let i = 1; i < toEntries.length; i += 1) {
    const entry = toEntries[i];
    if (photoIndex >= entry.startIndex && photoIndex < entry.startIndex + (entry.items?.length || 1)) return i;
  }
  return Math.max(1, Math.min(toEntries.length - 1, photoIndex + 1));
}

export function meanFrameDifference(left, right) {
  if (!left || !right || left.length !== right.length || left.length === 0) return 1;
  let total = 0;
  for (let index = 0; index < left.length; index += 1) {
    total += Math.abs(left[index] - right[index]);
  }
  return total / left.length / 255;
}

export function chooseTemplate(selection = "auto", randomValue = Math.random()) {
  if (selection !== "auto" && TEMPLATES[selection]) return selection;
  const ids = Object.keys(TEMPLATES);
  const normalized = Math.min(0.999999, Math.max(0, Number(randomValue) || 0));
  return ids[Math.floor(normalized * ids.length)];
}

export function searchItems(items, query) {
  const terms = String(query ?? "")
    .toLocaleLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!terms.length) return [];

  return items.filter((item) => {
    const haystack = [
      item.title,
      item.caption,
      item.sourceName,
      item.pageLabel,
    ].filter(Boolean).join(" ").toLocaleLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export function buildViewEntries(album, mode) {
  if (!album || !Array.isArray(album.items)) return [];
  const entries = [{ kind: "cover", label: "Cover" }];
  const items = album.items;

  if (mode === "photo") {
    return entries.concat(items.map((item, index) => ({
      kind: "photo",
      label: `Photo ${index + 1}`,
      items: [item],
      startIndex: index,
    })));
  }

  if (album.layout === "page-scan") {
    if (mode === "double") {
      return entries.concat(chunk(items, 2).map((pair, index) => {
        const startIndex = index * 2;
        const firstNo = startIndex + 1;
        const lastNo = startIndex + pair.length;
        const label = pair.length === 2 ? `Pages ${firstNo}–${lastNo}` : `Page ${firstNo}`;
        return {
          kind: "scan-spread",
          label,
          items: pair,
          startIndex,
        };
      }));
    }
    return entries.concat(items.map((item, index) => {
      const baseLabel = String(item.pageLabel || "Page").trim();
      return {
        kind: "scan",
        label: /\d+$/.test(baseLabel) ? baseLabel : `${baseLabel} ${index + 1}`,
        items: [item],
        startIndex: index,
      };
    }));
  }

  const photosPerEntry = mode === "single" ? 4 : 8;
  chunk(items, photosPerEntry).forEach((entryItems, index) => {
    entries.push({
      kind: mode === "single" ? "single" : "spread",
      label: mode === "single" ? `Page ${index + 1}` : `Spread ${index + 1}`,
      items: entryItems,
      startIndex: index * photosPerEntry,
    });
  });
  return entries;
}

export function safeJsonForHtml(value) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildHeicNotice(count) {
  const n = Math.max(0, Number(count) || 0);
  if (n === 0) return "";
  const label = n === 1 ? "1 HEIC/HEIF photo" : `${n} HEIC/HEIF photos`;
  return `${label} detected. Safari decodes HEIC locally; on Chrome/Android, export as JPG or convert locally first to keep connect-src 'none' zero-upload privacy.`;
}

export function checkStorageQuotaWarning(usage, quota, threshold = 0.85) {
  const u = Math.max(0, Number(usage) || 0);
  const q = Math.max(0, Number(quota) || 0);
  if (q === 0) return { warn: false, ratio: 0, message: "" };
  const ratio = u / q;
  if (ratio >= threshold) {
    const pct = Math.round(ratio * 100);
    return {
      warn: true,
      ratio,
      message: `Browser storage is ${pct}% full. Export your current offline .html album before replacing it to avoid losing work.`,
    };
  }
  return { warn: false, ratio, message: "" };
}

export function canUseWebCodecsSampler() {
  return typeof globalThis.VideoDecoder === "function"
    && typeof globalThis.EncodedVideoChunk === "function";
}

export function estimateFrameSharpness(signature, width, height) {
  const w = Math.floor(Number(width) || 0);
  const h = Math.floor(Number(height) || 0);
  if (!signature || w < 2 || h < 2 || signature.length < w * h) return 0;
  let sumSq = 0;
  let count = 0;
  for (let y = 0; y < h; y += 1) {
    const rowOffset = y * w;
    for (let x = 0; x < w; x += 1) {
      const idx = rowOffset + x;
      const cur = Number(signature[idx]) || 0;
      if (x + 1 < w) {
        const dx = cur - (Number(signature[idx + 1]) || 0);
        sumSq += dx * dx;
        count += 1;
      }
      if (y + 1 < h) {
        const dy = cur - (Number(signature[idx + w]) || 0);
        sumSq += dy * dy;
        count += 1;
      }
    }
  }
  return count ? sumSq / count : 0;
}

export function normalizeRotation(degrees) {
  const raw = Math.round(Number(degrees) || 0);
  return ((raw % 360) + 360) % 360 === 90
    ? 90
    : ((raw % 360) + 360) % 360 === 180
      ? 180
      : ((raw % 360) + 360) % 360 === 270
        ? 270
        : 0;
}

export function buildAiCaptionPrompt(album) {
  const title = String(album?.title || "ShelfKeep Album").trim() || "ShelfKeep Album";
  const items = Array.isArray(album?.items) ? album.items : [];
  const manifest = items
    .map((item, idx) => `${idx + 1}. id="${item.id || `item-${idx + 1}`}" (${item.sourceName || item.title || "photo"})`)
    .join("\n");
  return [
    `You are cataloging "${title}" (${items.length} photos of kids' artwork, recipe cards, or family keepsakes).`,
    "Examine the attached photos in order. Return ONLY a valid JSON array (no markdown fences, no commentary):",
    '[{"index":1,"id":"...","title":"Short keepsake title","caption":"Verbatim transcription of any handwritten text plus 1 brief visual detail."}]',
    "If handwriting is unclear, write [unclear] instead of guessing. Keep titles under 60 characters.",
    manifest ? `\nExpected items:\n${manifest}` : "",
  ].filter(Boolean).join("\n");
}

export function applyAiCaptions(items, rawInput) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return { updatedCount: 0, error: "No album photos to update." };
  let text = String(rawInput ?? "").trim();
  if (!text) return { updatedCount: 0, error: "Paste a JSON array first." };
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) text = fenceMatch[1].trim();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    return { updatedCount: 0, error: `Invalid JSON: ${err.message}` };
  }
  const entries = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.items)
      ? parsed.items
      : null;
  if (!entries) {
    return { updatedCount: 0, error: "Expected a JSON array of { index or id, title, caption } objects." };
  }
  let updatedCount = 0;
  for (const entry of entries) {
    if (!entry || typeof entry !== "object") continue;
    let target = null;
    if (entry.id) {
      target = list.find((item) => item.id === entry.id) || null;
    }
    if (!target && Number.isInteger(Number(entry.index))) {
      const idx = Number(entry.index) - 1;
      if (idx >= 0 && idx < list.length) target = list[idx];
    }
    if (!target) continue;
    const nextTitle = typeof entry.title === "string" ? entry.title.trim().slice(0, 100) : "";
    const nextCaption = typeof entry.caption === "string" ? entry.caption.trim().slice(0, 1200) : "";
    if (!nextTitle && !nextCaption) continue;
    if (nextTitle) target.title = nextTitle;
    if (nextCaption) target.caption = nextCaption;
    updatedCount += 1;
  }
  return { updatedCount, error: "" };
}

export function selectPausePlateaus(
  frames,
  { motionThreshold = 0.045, minPlateauLength = 2, maxSelected = 80, skinPenaltyWeight = 1.6 } = {},
) {
  if (!Array.isArray(frames) || frames.length === 0) return [];
  const sorted = [...frames].sort((a, b) => (Number(a.time) || 0) - (Number(b.time) || 0));
  const groups = [];
  let current = [sorted[0]];
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (meanFrameDifference(prev.signature, curr.signature) <= motionThreshold) {
      current.push(curr);
    } else {
      groups.push(current);
      current = [curr];
    }
  }
  groups.push(current);

  const scoreFrame = (frame) => {
    const rawSharpness = Number.isFinite(Number(frame.sharpness)) ? Number(frame.sharpness) : 0;
    const skin = Math.max(0, Math.min(1, Number(frame.skinToneRatio) || 0));
    const penalty = Math.min(0.88, skin * skinPenaltyWeight);
    return rawSharpness * (1 - penalty);
  };

  const pickBest = (group) => {
    const mid = Math.floor(group.length / 2);
    let best = group[mid];
    let bestScore = scoreFrame(best);
    for (const frame of group) {
      const score = scoreFrame(frame);
      if (score > bestScore) {
        best = frame;
        bestScore = score;
      }
    }
    return best;
  };

  let qualifying = groups.filter((g) => g.length >= minPlateauLength);
  if (!qualifying.length) {
    const longest = groups.reduce((a, b) => (b.length > a.length ? b : a), groups[0]);
    qualifying = [longest];
  }

  return qualifying
    .map(pickBest)
    .sort((a, b) => (Number(a.time) || 0) - (Number(b.time) || 0))
    .slice(0, Math.max(1, maxSelected));
}

function boxDownsampleRgb(rgba, srcW, srcH, dstW, dstH) {
  const rgb = new Float32Array(dstW * dstH * 3);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;
  for (let dy = 0; dy < dstH; dy += 1) {
    const sy0 = dy * scaleY;
    const sy1 = Math.min(srcH, (dy + 1) * scaleY);
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(srcH - 1, Math.floor(sy1 - 1e-6));
    for (let dx = 0; dx < dstW; dx += 1) {
      const sx0 = dx * scaleX;
      const sx1 = Math.min(srcW, (dx + 1) * scaleX);
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(srcW - 1, Math.floor(sx1 - 1e-6));
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let count = 0;
      for (let y = iy0; y <= iy1; y += 1) {
        const row = y * srcW;
        for (let x = ix0; x <= ix1; x += 1) {
          const o = (row + x) * 4;
          sr += rgba[o];
          sg += rgba[o + 1];
          sb += rgba[o + 2];
          count += 1;
        }
      }
      const d = (dy * dstW + dx) * 3;
      const inv = count > 0 ? 1 / count : 0;
      rgb[d] = sr * inv;
      rgb[d + 1] = sg * inv;
      rgb[d + 2] = sb * inv;
    }
  }
  return rgb;
}

function rgbToLumaArray(rgb, count) {
  const luma = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const o = i * 3;
    luma[i] = rgb[o] * 0.2126 + rgb[o + 1] * 0.7152 + rgb[o + 2] * 0.0722;
  }
  return luma;
}

function computeGradMag(luma, w, h) {
  const gw = Math.max(1, w - 1);
  const gh = Math.max(1, h - 1);
  const out = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y += 1) {
    const r0 = y * w;
    const r1 = (y + 1) * w;
    const go = y * gw;
    for (let x = 0; x < gw; x += 1) {
      const gx = luma[r0 + x + 1] - luma[r0 + x];
      const gy = luma[r1 + x] - luma[r0 + x];
      out[go + x] = Math.hypot(gx, gy);
    }
  }
  return { data: out, w: gw, h: gh };
}

function computeDhashFromLuma(luma9x8) {
  const bits = new Uint8Array(64);
  for (let y = 0; y < 8; y += 1) {
    const row = y * 9;
    const out = y * 8;
    for (let x = 0; x < 8; x += 1) {
      bits[out + x] = luma9x8[row + x + 1] > luma9x8[row + x] ? 1 : 0;
    }
  }
  return bits;
}

export function dhashDistance(leftBits, rightBits) {
  if (!leftBits || !rightBits || leftBits.length !== rightBits.length) return 64;
  let dist = 0;
  for (let i = 0; i < leftBits.length; i += 1) {
    if (leftBits[i] !== rightBits[i]) dist += 1;
  }
  return dist;
}

function sliceRegion(arr, w, h, channels, x0, y0, rw, rh) {
  const out = new Float32Array(rw * rh * channels);
  for (let y = 0; y < rh; y += 1) {
    const srcStart = ((y0 + y) * w + x0) * channels;
    const dstStart = y * rw * channels;
    out.set(arr.subarray(srcStart, srcStart + rw * channels), dstStart);
  }
  return out;
}

function downsampleRgbGrid(rgb, srcW, srcH, dstW, dstH) {
  const out = new Float32Array(dstW * dstH * 3);
  const scaleX = srcW / dstW;
  const scaleY = srcH / dstH;
  for (let dy = 0; dy < dstH; dy += 1) {
    const iy0 = Math.floor(dy * scaleY);
    const iy1 = Math.min(srcH - 1, Math.floor((dy + 1) * scaleY - 1e-6));
    for (let dx = 0; dx < dstW; dx += 1) {
      const ix0 = Math.floor(dx * scaleX);
      const ix1 = Math.min(srcW - 1, Math.floor((dx + 1) * scaleX - 1e-6));
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let c = 0;
      for (let y = iy0; y <= iy1; y += 1) {
        for (let x = ix0; x <= ix1; x += 1) {
          const o = (y * srcW + x) * 3;
          sr += rgb[o];
          sg += rgb[o + 1];
          sb += rgb[o + 2];
          c += 1;
        }
      }
      const d = (dy * dstW + dx) * 3;
      const inv = c > 0 ? 1 / c : 0;
      out[d] = sr * inv;
      out[d + 1] = sg * inv;
      out[d + 2] = sb * inv;
    }
  }
  return out;
}

function shiftedCorrelation(rgbA, lumaA, gradA, rgbB, lumaB, gradB, w, h, maxShift = 4) {
  const gw = gradA.w;
  const gh = gradA.h;
  let bestEdge = -1;
  let bestLuma = -1;
  let bestRgbDiff = 1;

  for (let dy = -maxShift; dy <= maxShift; dy += 1) {
    const y1a = Math.max(0, dy);
    const y2a = Math.min(gh, gh + dy);
    const y1b = Math.max(0, -dy);
    if (y2a - y1a < 6) continue;
    for (let dx = -maxShift; dx <= maxShift; dx += 1) {
      const x1a = Math.max(0, dx);
      const x2a = Math.min(gw, gw + dx);
      const x1b = Math.max(0, -dx);
      const rw = x2a - x1a;
      const rh = y2a - y1a;
      if (rw < 6 || rw * rh < 80) continue;
      const n = rw * rh;

      let sumEA = 0;
      let sumEB = 0;
      for (let y = 0; y < rh; y += 1) {
        const oa = (y1a + y) * gw + x1a;
        const ob = (y1b + y) * gw + x1b;
        for (let x = 0; x < rw; x += 1) {
          sumEA += gradA.data[oa + x];
          sumEB += gradB.data[ob + x];
        }
      }
      const meanEA = sumEA / n;
      const meanEB = sumEB / n;
      let numE = 0;
      let denEA = 0;
      let denEB = 0;
      for (let y = 0; y < rh; y += 1) {
        const oa = (y1a + y) * gw + x1a;
        const ob = (y1b + y) * gw + x1b;
        for (let x = 0; x < rw; x += 1) {
          const da = gradA.data[oa + x] - meanEA;
          const db = gradB.data[ob + x] - meanEB;
          numE += da * db;
          denEA += da * da;
          denEB += db * db;
        }
      }
      const denomE = Math.sqrt(denEA * denEB);
      const edgeNcc = denomE > 1e-6 ? numE / denomE : 0;

      if (edgeNcc > bestEdge) {
        let sumLA = 0;
        let sumLB = 0;
        let rgbAbs = 0;
        for (let y = 0; y < rh; y += 1) {
          const oa = (y1a + y) * w + x1a;
          const ob = (y1b + y) * w + x1b;
          for (let x = 0; x < rw; x += 1) {
            sumLA += lumaA[oa + x];
            sumLB += lumaB[ob + x];
            const ca = (oa + x) * 3;
            const cb = (ob + x) * 3;
            rgbAbs += Math.abs(rgbA[ca] - rgbB[cb])
              + Math.abs(rgbA[ca + 1] - rgbB[cb + 1])
              + Math.abs(rgbA[ca + 2] - rgbB[cb + 2]);
          }
        }
        const meanLA = sumLA / n;
        const meanLB = sumLB / n;
        let numL = 0;
        let denLA = 0;
        let denLB = 0;
        for (let y = 0; y < rh; y += 1) {
          const oa = (y1a + y) * w + x1a;
          const ob = (y1b + y) * w + x1b;
          for (let x = 0; x < rw; x += 1) {
            const da = lumaA[oa + x] - meanLA;
            const db = lumaB[ob + x] - meanLB;
            numL += da * db;
            denLA += da * da;
            denLB += db * db;
          }
        }
        const denomL = Math.sqrt(denLA * denLB);
        bestEdge = edgeNcc;
        bestLuma = denomL > 1e-6 ? numL / denomL : 0;
        bestRgbDiff = rgbAbs / (n * 3 * 255);
      }
    }
  }

  return { edgeNcc: bestEdge, lumaNcc: bestLuma, rgbDiff: bestRgbDiff };
}

export function createCropFingerprint(rgba, width, height, { fullWidth = width, fullHeight = height, borderInset = 0.12 } = {}) {
  if (!rgba || !width || !height || rgba.length < width * height * 4) return null;
  let sampleRgba = rgba;
  let sampleW = width;
  let sampleH = height;
  const inset = Math.max(0, Math.min(0.2, Number(borderInset) || 0));
  if (inset > 0 && width >= 40 && height >= 40) {
    const mx = Math.floor(width * inset);
    const my = Math.floor(height * inset);
    const nw = width - mx * 2;
    const nh = height - my * 2;
    if (nw >= 24 && nh >= 24) {
      const inner = new Uint8ClampedArray(nw * nh * 4);
      for (let y = 0; y < nh; y += 1) {
        const src = ((y + my) * width + mx) * 4;
        inner.set(rgba.subarray(src, src + nw * 4), y * nw * 4);
      }
      sampleRgba = inner;
      sampleW = nw;
      sampleH = nh;
    }
  }
  const size = 32;
  const hiSize = 48;
  const rgb32 = boxDownsampleRgb(sampleRgba, sampleW, sampleH, size, size);
  const luma32 = rgbToLumaArray(rgb32, size * size);
  const grad32 = computeGradMag(luma32, size, size);
  const rgb48 = boxDownsampleRgb(sampleRgba, sampleW, sampleH, hiSize, hiSize);
  const luma9x8 = rgbToLumaArray(boxDownsampleRgb(sampleRgba, sampleW, sampleH, 9, 8), 72);
  const dhash = computeDhashFromLuma(luma9x8);
  return {
    w: Math.max(1, Number(fullWidth) || width),
    h: Math.max(1, Number(fullHeight) || height),
    aspect: Math.max(1, Number(fullWidth) || width) / Math.max(1, Number(fullHeight) || height),
    size,
    hiSize,
    rgb32,
    luma32,
    grad32,
    rgb48,
    dhash,
  };
}

export function compareCropFingerprints(a, b, options = {}) {
  const maxShift = Math.max(0, Math.min(6, Math.trunc(Number(options.maxShift ?? 4))));
  if (!a || !b) {
    return { isDuplicate: false, edgeNcc: 0, lumaNcc: 0, rgbDiff: 1, dhashDist: 64, mode: "invalid" };
  }
  const dhashDist = dhashDistance(a.dhash, b.dhash);
  let best = shiftedCorrelation(
    a.rgb32, a.luma32, a.grad32,
    b.rgb32, b.luma32, b.grad32,
    a.size, a.size, maxShift,
  );
  let mode = "direct";

  const ratio = Math.max(a.aspect / b.aspect, b.aspect / a.aspect);
  const isDirectMatch = (
    (dhashDist <= 18 && best.edgeNcc >= 0.50 && best.lumaNcc >= 0.62 && best.rgbDiff <= 0.11)
    || (dhashDist <= 10 && best.lumaNcc >= 0.68 && best.rgbDiff <= 0.08)
    || (dhashDist <= 22 && best.edgeNcc >= 0.48 && best.lumaNcc >= 0.58 && best.rgbDiff <= 0.05)
    || (dhashDist <= 16 && best.edgeNcc >= 0.42 && best.lumaNcc >= 0.72 && best.rgbDiff <= 0.05)
  );
  if (isDirectMatch) {
    return { isDuplicate: true, ...best, dhashDist, ratio, mode };
  }

  // Sliding sub-crop match for aspect-mismatched partial views (e.g., edge-clipped pan slice).
  let bestSubDhash = 64;
  if (ratio >= 1.22 && a.hiSize && b.hiSize) {
    const hi = a.hiSize;
    const pairs = [
      { tag: "subA", full: a, part: b },
      { tag: "subB", full: b, part: a },
    ];
    for (const { tag, full, part } of pairs) {
      if (part.aspect > full.aspect) {
        const bh = Math.max(14, Math.min(hi, Math.round(hi * (full.aspect / part.aspect))));
        const partRgb = downsampleRgbGrid(part.rgb48, hi, hi, hi, bh);
        const partLuma = rgbToLumaArray(partRgb, hi * bh);
        const partGrad = computeGradMag(partLuma, hi, bh);
        const partDhash = computeDhashFromLuma(rgbToLumaArray(downsampleRgbGrid(partRgb, hi, bh, 9, 8), 72));
        for (let y = 0; y <= hi - bh; y += 2) {
          const sliceRgb = sliceRegion(full.rgb48, hi, hi, 3, 0, y, hi, bh);
          const sliceLuma = rgbToLumaArray(sliceRgb, hi * bh);
          const sliceGrad = computeGradMag(sliceLuma, hi, bh);
          const sc = shiftedCorrelation(sliceRgb, sliceLuma, sliceGrad, partRgb, partLuma, partGrad, hi, bh, 2);
          if (sc.edgeNcc > best.edgeNcc) {
            best = sc;
            mode = `${tag}@y${y}`;
            const sliceDhash = computeDhashFromLuma(rgbToLumaArray(downsampleRgbGrid(sliceRgb, hi, bh, 9, 8), 72));
            bestSubDhash = dhashDistance(sliceDhash, partDhash);
          }
        }
      } else {
        const bw = Math.max(14, Math.min(hi, Math.round(hi * (part.aspect / full.aspect))));
        const partRgb = downsampleRgbGrid(part.rgb48, hi, hi, bw, hi);
        const partLuma = rgbToLumaArray(partRgb, bw * hi);
        const partGrad = computeGradMag(partLuma, bw, hi);
        const partDhash = computeDhashFromLuma(rgbToLumaArray(downsampleRgbGrid(partRgb, bw, hi, 9, 8), 72));
        for (let x = 0; x <= hi - bw; x += 2) {
          const sliceRgb = sliceRegion(full.rgb48, hi, hi, 3, x, 0, bw, hi);
          const sliceLuma = rgbToLumaArray(sliceRgb, bw * hi);
          const sliceGrad = computeGradMag(sliceLuma, bw, hi);
          const sc = shiftedCorrelation(sliceRgb, sliceLuma, sliceGrad, partRgb, partLuma, partGrad, bw, hi, 2);
          if (sc.edgeNcc > best.edgeNcc) {
            best = sc;
            mode = `${tag}@x${x}`;
            const sliceDhash = computeDhashFromLuma(rgbToLumaArray(downsampleRgbGrid(sliceRgb, bw, hi, 9, 8), 72));
            bestSubDhash = dhashDistance(sliceDhash, partDhash);
          }
        }
      }
    }
  }

  const isSubMatch = mode !== "direct" && bestSubDhash <= 22 && (
    (best.edgeNcc >= 0.45 && best.lumaNcc >= 0.65 && best.rgbDiff <= 0.10)
    || (best.edgeNcc >= 0.52 && best.lumaNcc >= 0.60 && best.rgbDiff <= 0.055)
    || (best.edgeNcc >= 0.60 && best.lumaNcc >= 0.72 && best.rgbDiff <= 0.12)
  );
  return { isDuplicate: isSubMatch, ...best, dhashDist, subDhashDist: bestSubDhash, ratio, mode };
}
