import assert from "node:assert/strict";
import test from "node:test";
import { toCraftPattern, toEmojiMosaic, toHalftoneSvg, toPixelArt, toAsciiArt } from "./craftAndGrid.ts";
import { applyMirrorSymmetry, toColouringPage, toPencilSketch, toStencilCutout, traceLineArtSvg } from "./sketchAndArt.ts";

function makeCheckerRgba(w = 32, h = 32): Uint8ClampedArray {
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const p = (y * w + x) * 4;
      const dark = x >= 8 && x < 24 && y >= 8 && y < 24 && !(x >= 12 && x < 20 && y >= 12 && y < 20);
      rgba[p] = dark ? 20 : 240;
      rgba[p + 1] = dark ? 20 : 230;
      rgba[p + 2] = dark ? 30 : 220;
      rgba[p + 3] = 255;
    }
  }
  return rgba;
}

test("toStencilCutout detects enclosed white center and adds bridge anchor", () => {
  const w = 32, h = 32;
  const rgba = makeCheckerRgba(w, h);
  const stencil = toStencilCutout(rgba, w, h, { threshold: 128, minIslandPx: 4, bridgeWidth: 2 });
  assert.ok(stencil.bridgesAdded >= 1);
  assert.ok(stencil.svg.includes("<svg"));
});

test("toColouringPage and traceLineArtSvg extract outlines on white background", () => {
  const w = 32, h = 32;
  const rgba = makeCheckerRgba(w, h);
  const cp = toColouringPage(rgba, w, h, { detail: 6, lineThickness: 1 });
  assert.equal(cp.length, rgba.length);
  const svgOut = traceLineArtSvg(rgba, w, h, { threshold: 50 });
  assert.ok(svgOut.pathCount > 0);
  assert.ok(svgOut.svg.includes("<path"));
});

test("toPencilSketch and applyMirrorSymmetry preserve dimensions", () => {
  const w = 24, h = 24;
  const rgba = makeCheckerRgba(w, h);
  const sk = toPencilSketch(rgba, w, h);
  assert.equal(sk.length, rgba.length);
  const mir = applyMirrorSymmetry(rgba, w, h, { mode: "kaleidoscope", wedges: 8 });
  assert.equal(mir.length, rgba.length);
});

test("toPixelArt, toAsciiArt, toEmojiMosaic, toHalftoneSvg and toCraftPattern produce expected outputs", () => {
  const w = 32, h = 32;
  const rgba = makeCheckerRgba(w, h);
  const pix = toPixelArt(rgba, w, h, { blockSize: 4, paletteId: "gameboy", dither: true });
  assert.equal(pix.length, rgba.length);

  const asc = toAsciiArt(rgba, w, h, { cols: 16 });
  assert.ok(asc.text.split("\n").length >= 4);

  const emo = toEmojiMosaic(rgba, w, h, { cols: 8 });
  assert.equal(emo.cols, 8);

  const half = toHalftoneSvg(rgba, w, h, { spacing: 6, mode: "cmyk" });
  assert.ok(half.svg.includes("viewBox"));

  const craft = toCraftPattern(rgba, w, h, { gridCols: 16, maxColors: 6 });
  assert.ok(craft.legend.length >= 2);
  assert.equal(craft.cells.length, craft.rows);
});
