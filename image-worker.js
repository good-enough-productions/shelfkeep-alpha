/**
 * ShelfKeep Browser Beta — Zero-Dependency Image Processing Web Worker
 * Runs off the main thread via OffscreenCanvas while preserving connect-src 'none'.
 * Safe to skip automatically when OffscreenCanvas is unavailable in older browsers.
 */

self.addEventListener("message", async (event) => {
  const { id, type, bitmap, maxEdge = 1600, quality = 0.86 } = event.data || {};
  if (!id || type !== "resize-bitmap" || !bitmap) {
    self.postMessage({ id, ok: false, error: "Invalid worker message" });
    return;
  }

  try {
    if (typeof OffscreenCanvas === "undefined") {
      throw new Error("OffscreenCanvas unavailable");
    }
    const srcW = bitmap.width;
    const srcH = bitmap.height;
    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH, 1));
    const dstW = Math.max(1, Math.round(srcW * scale));
    const dstH = Math.max(1, Math.round(srcH * scale));

    const canvas = new OffscreenCanvas(dstW, dstH);
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      throw new Error("2D context unavailable in OffscreenCanvas");
    }
    ctx.drawImage(bitmap, 0, 0, dstW, dstH);
    if (typeof bitmap.close === "function") {
      bitmap.close();
    }

    const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
    self.postMessage({ id, ok: true, width: dstW, height: dstH, blob });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message ? err.message : err) });
  }
});
