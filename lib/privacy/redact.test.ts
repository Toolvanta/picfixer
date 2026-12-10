import assert from "node:assert/strict";
import test from "node:test";
import { applyRedactionRegions, findSensitiveTextPatterns } from "./redact.ts";

test("applyRedactionRegions solid black completely overwrites region pixels and preserves surroundings", () => {
  const w = 10, h = 10;
  const rgba = new Uint8ClampedArray(w * h * 4).fill(255);
  const out = applyRedactionRegions(rgba, w, h, [
    { kind: "rect", x: 2, y: 2, w: 4, h: 4, mode: "solid", strength: 1 },
  ]);
  const inside = (3 * w + 3) * 4;
  assert.equal(out[inside], 0);
  assert.equal(out[inside + 1], 0);
  assert.equal(out[inside + 2], 0);
  const outside = (0 * w + 0) * 4;
  assert.equal(out[outside], 255);
});

test("findSensitiveTextPatterns detects emails, CNIC, Aadhaar and phones", () => {
  const sample = "Contact ali@example.org or +92 300 1234567. CNIC 35202-1234567-1 and ID 1234 5678 9012.";
  const found = findSensitiveTextPatterns(sample);
  assert.ok(found.some((m) => m.type === "email" && m.match === "ali@example.org"));
  assert.ok(found.some((m) => m.type === "cnic" && m.match === "35202-1234567-1"));
  assert.ok(found.some((m) => m.type === "aadhaar"));
  assert.ok(found.some((m) => m.type === "phone"));
});
