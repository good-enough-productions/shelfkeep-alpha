export const MAX_IMAGES = 100;
export const MAX_VIDEO_SAMPLES = 40;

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

  const idealCount = Math.max(8, Math.ceil(duration / 3));
  const count = Math.min(limit, idealCount);
  const start = Math.min(0.35, duration * 0.05);
  const end = Math.max(start, duration - Math.min(0.25, duration * 0.03));
  if (count === 1) return [start];

  return Array.from({ length: count }, (_, index) => {
    const ratio = index / (count - 1);
    return Number((start + (end - start) * ratio).toFixed(3));
  });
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
