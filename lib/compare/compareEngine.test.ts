import assert from "node:assert/strict";
import test from "node:test";
import { compareImages } from "./compareEngine.ts";

test("compareImages returns SSIM 1 and zero changed pixels for identical images", () => {
  const w = 24, h = 24;
  const img = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < img.length; i += 4) {
    img[i] = (i * 3) & 255;
    img[i + 1] = 100;
    img[i + 2] = 180;
    img[i + 3] = 255;
  }
  const res = compareImages(img, img, w, h);
  assert.equal(res.hammingDistance, 0);
  assert.equal(res.ssim, 1);
  assert.equal(res.changedPixels, 0);
  assert.equal(res.boxes.length, 0);
});

test("compareImages detects localised diff bounding box", () => {
  const w = 32, h = 32;
  const a = new Uint8ClampedArray(w * h * 4).fill(240);
  const b = new Uint8ClampedArray(a);
  for (let y = 12; y < 18; y++) {
    for (let x = 8; x < 16; x++) {
      const p = (y * w + x) * 4;
      b[p] = 10;
      b[p + 1] = 10;
      b[p + 2] = 10;
    }
  }
  const res = compareImages(a, b, w, h, { threshold: 20, mode: "highlight" });
  assert.equal(res.changedPixels, 6 * 8);
  assert.equal(res.boxes.length, 1);
  assert.ok(res.ssim < 0.99);
});
