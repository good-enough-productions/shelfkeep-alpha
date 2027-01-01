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
