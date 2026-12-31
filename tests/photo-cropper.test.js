import test from "node:test";
import assert from "node:assert/strict";

import {
  cropNormalizedBox,
  detectPrintBoxes,
  isBlankAlbumPage,
} from "../photo-cropper.js";

function makeCanvasBuffer(w, h, r, g, b) {
  const buf = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i += 1) {
    const o = i * 4;
    buf[o] = r;
    buf[o + 1] = g;
    buf[o + 2] = b;
    buf[o + 3] = 255;
  }
  return buf;
}

function fillRect(buf, w, h, x, y, rw, rh, r, g, b) {
  const xEnd = Math.min(w, x + rw);
  const yEnd = Math.min(h, y + rh);
  for (let yy = Math.max(0, y); yy < yEnd; yy += 1) {
    for (let xx = Math.max(0, x); xx < xEnd; xx += 1) {
      const o = (yy * w + xx) * 4;
      buf[o] = r;
      buf[o + 1] = g;
      buf[o + 2] = b;
      buf[o + 3] = 255;
    }
  }
}

test("isBlankAlbumPage detects blank cream pages and rejects pages with photos", () => {
  const blank = makeCanvasBuffer(160, 120, 238, 230, 210);
  assert.equal(isBlankAlbumPage(blank, 160, 120), true);

  fillRect(blank, 160, 120, 20, 20, 55, 45, 45, 90, 120);
  assert.equal(isBlankAlbumPage(blank, 160, 120), false);
});

test("detectPrintBoxes finds 4 prints in reading order on a cream album page", () => {
  const w = 240;
  const h = 320;
  // Dark wood border + cream page inside
  const buf = makeCanvasBuffer(w, h, 85, 58, 36);
  fillRect(buf, w, h, 10, 10, w - 20, h - 20, 235, 226, 206);
  // Thin dark binder line (should be eroded away / ignored)
  fillRect(buf, w, h, 119, 10, 2, h - 20, 40, 32, 24);
  // 4 mounted prints in 2x2 layout
  fillRect(buf, w, h, 26, 40, 74, 96, 65, 110, 145);   // top-left
  fillRect(buf, w, h, 134, 42, 74, 94, 155, 82, 68);   // top-right
  fillRect(buf, w, h, 28, 178, 72, 92, 62, 120, 78);   // bottom-left
  fillRect(buf, w, h, 136, 180, 74, 92, 98, 72, 132);  // bottom-right

  const boxes = detectPrintBoxes(buf, w, h);
  assert.equal(boxes.length, 4, `Expected 4 prints, got ${boxes.length}: ${JSON.stringify(boxes)}`);
  assert.ok(boxes[0].x < boxes[1].x, "Top row should sort left-to-right");
  assert.ok(boxes[0].y < boxes[2].y, "Top row should come before bottom row");
  assert.ok(boxes[2].x < boxes[3].x, "Bottom row should sort left-to-right");
});

test("detectPrintBoxes falls back to detecting a bright print on a dark tabletop", () => {
  const w = 200;
  const h = 240;
  const buf = makeCanvasBuffer(w, h, 42, 34, 28);
  fillRect(buf, w, h, 35, 40, 130, 160, 215, 205, 190);
  const boxes = detectPrintBoxes(buf, w, h);
  assert.equal(boxes.length, 1);
  assert.ok(boxes[0].w > 0.5 && boxes[0].h > 0.5);
});

test("cropNormalizedBox clamps safely and enforces minPixels", () => {
  const ok = cropNormalizedBox(1000, 800, { x: 0.1, y: 0.2, w: 0.5, h: 0.5 }, 140);
  assert.deepEqual(ok, { sx: 100, sy: 160, sw: 500, sh: 400 });

  const clamped = cropNormalizedBox(1000, 800, { x: 0.8, y: 0.8, w: 0.5, h: 0.5 }, 100);
  assert.deepEqual(clamped, { sx: 800, sy: 640, sw: 200, sh: 160 });

  assert.equal(cropNormalizedBox(1000, 800, { x: 0.1, y: 0.1, w: 0.05, h: 0.05 }, 140), null);
});
