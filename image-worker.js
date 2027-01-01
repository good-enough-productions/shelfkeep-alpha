/**
 * ShelfKeep Browser Beta — Zero-Dependency Image Processing Web Worker
 * Runs off the main thread via OffscreenCanvas while preserving connect-src 'none'.
 * Safe to skip automatically when OffscreenCanvas is unavailable in older browsers.
 */

self.addEventListener("message", async (event) => {
  const { id, type, bitmap, maxEdge = 1600, quality = 0.86, mimeType = "image/jpeg" } = event.data || {};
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
    if (srcW <= 0 || srcH <= 0) {
      throw new Error("Invalid image dimensions");
    }
    const safeMime = mimeType === "image/webp" ? "image/webp" : "image/jpeg";
    const scale = Math.min(1, maxEdge / Math.max(srcW, srcH, 1));
    const dstW = Math.max(2, Math.round(srcW * scale));
    const dstH = Math.max(2, Math.round(srcH * scale));

    const canvas = new OffscreenCanvas(dstW, dstH);
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) {
      throw new Error("2D context unavailable in OffscreenCanvas");
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, dstW, dstH);
    ctx.drawImage(bitmap, 0, 0, dstW, dstH);

    const blob = await canvas.convertToBlob({ type: safeMime, quality });
    self.postMessage({ id, ok: true, width: dstW, height: dstH, blob });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    if (bitmap && typeof bitmap.close === "function") {
      bitmap.close();
    }
  }
});
