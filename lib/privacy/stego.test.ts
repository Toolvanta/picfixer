import assert from "node:assert/strict";
import test from "node:test";
import { buildStegoPayload, embedPacketInRgba, extractMessageFromRgba, stegoCapacityBytes } from "./stego.ts";

test("stego embeds and extracts plain UTF-8 text losslessly", async () => {
  const w = 80;
  const h = 40;
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < rgba.length; i += 4) {
    rgba[i] = 120;
    rgba[i + 1] = 140;
    rgba[i + 2] = 160;
    rgba[i + 3] = 255;
  }
  assert.ok(stegoCapacityBytes(w, h) > 1000);
  const pkt = await buildStegoPayload("Secret parcel code: PM-8841 ✓");
  const stego = embedPacketInRgba(rgba, w, h, pkt);
  const out = await extractMessageFromRgba(stego);
  assert.equal(out.encrypted, false);
  assert.equal(out.message, "Secret parcel code: PM-8841 ✓");
});

test("stego encrypts and rejects wrong password via AES-GCM", async () => {
  const w = 100;
  const h = 60;
  const rgba = new Uint8ClampedArray(w * h * 4).fill(200);
  const pkt = await buildStegoPayload("Private key backup 42", "violet-wand");
  const stego = embedPacketInRgba(rgba, w, h, pkt);
  await assert.rejects(() => extractMessageFromRgba(stego, "wrong-pass"), /Incorrect password/);
  const decoded = await extractMessageFromRgba(stego, "violet-wand");
  assert.equal(decoded.encrypted, true);
  assert.equal(decoded.message, "Private key backup 42");
});
