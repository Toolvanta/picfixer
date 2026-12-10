import assert from "node:assert/strict";
import test from "node:test";
import { autoLevelsAndFadeFix, inpaintMask } from "./inpaint.ts";

test("autoLevelsAndFadeFix expands faded low-contrast tones", () => {
  const w = 10, h = 10;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const v = 90 + (i % 50); // compressed 90..140 range
    rgba[i * 4] = v;
    rgba[i * 4 + 1] = v;
    rgba[i * 4 + 2] = v;
    rgba[i * 4 + 3] = 255;
  }
  const fixed = autoLevelsAndFadeFix(rgba, w, h, { strength: 1, warmFix: 0 });
  let minVal = 255, maxVal = 0;
  for (let i = 0; i < w * h; i++) {
    minVal = Math.min(minVal, fixed[i * 4]);
    maxVal = Math.max(maxVal, fixed[i * 4]);
  }
  assert.ok(minVal <= 20, `expected dark shadow restoration, got ${minVal}`);
  assert.ok(maxVal >= 230, `expected bright highlight restoration, got ${maxVal}`);
});

test("inpaintMask removes painted red stripe over blue background", () => {
  const w = 24, h = 24;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const mask = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      const onScratch = x >= 10 && x <= 12 && y >= 6 && y <= 18;
      if (onScratch) {
        rgba[p] = 240;
        rgba[p + 1] = 20;
        rgba[p + 2] = 20;
        mask[i] = 1;
      } else {
        rgba[p] = 40;
        rgba[p + 1] = 100;
        rgba[p + 2] = 210;
      }
      rgba[p + 3] = 255;
    }
  }
  const clean = inpaintMask(rgba, w, h, mask);
  const mid = (12 * w + 11) * 4;
  assert.ok(clean[mid] < 70, "red scratch channel removed");
  assert.ok(clean[mid + 2] > 180, "surrounding blue filled smoothly");
});
