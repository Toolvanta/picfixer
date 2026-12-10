"use client";

import { useState } from "react";
import { formatBytes, trackEvent } from "#shared/core";
import { CopyButton, Field, FileDrop } from "#shared/ui";
import {
  type DecodedImage,
  decodeImageFile,
  downloadBatchZip,
  downloadBlob,
  makeSamplePhotoFile,
  outputNameFor,
  rgbaToBlob,
  rgbaToDataUrl,
} from "../../../lib/browserCanvas";
import {
  type HalftoneShape,
  PIXEL_PALETTES,
  toAsciiArt,
  toEmojiMosaic,
  toHalftoneSvg,
  toPixelArt,
} from "../../../lib/effects/craftAndGrid";
import {
  type SymmetryMode,
  applyMirrorSymmetry,
  toCartoon,
  toPencilSketch,
} from "../../../lib/effects/sketchAndArt";
import { parseImageMetadata } from "../../../lib/exif/exifEngine";
import { SplitWandCompare } from "../SplitWandCompare";

export type FunEffectSlug =
  | "photo-to-sketch-cartoon"
  | "meme-maker"
  | "image-to-ascii"
  | "photo-to-pixel-art"
  | "emoji-mosaic"
  | "halftone-generator"
  | "mirror-image-symmetry"
  | "photo-date-stamp";

export function FunEffectsWorkbench({ slug }: { slug: FunEffectSlug }) {
  const [img, setImg] = useState<DecodedImage | null>(null);
  const [batchFiles, setBatchFiles] = useState<{ file: File; dec: DecodedImage; dateStr: string }[]>([]);

  // Shared preview state
  const [outUrl, setOutUrl] = useState("");
  const [outBytes, setOutBytes] = useState(0);
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outSvg, setOutSvg] = useState("");
  const [textOutput, setTextOutput] = useState("");
  const [htmlOutput, setHtmlOutput] = useState("");
  const [sparkle, setSparkle] = useState(0);

  // Sketch / Cartoon
  const [sketchKind, setSketchKind] = useState<"sketch" | "cartoon">("sketch");
  const [sketchDarkness, setSketchDarkness] = useState(115);
  const [cartoonLevels, setCartoonLevels] = useState(6);
  const [paperTint, setPaperTint] = useState(true);

  // Meme Maker
  const [memeTop, setMemeTop] = useState("WHEN EVERYTHING");
  const [memeBottom, setMemeBottom] = useState("RUNS LOCALLY IN BROWSER");
  const [memeMid, setMemeMid] = useState("");
  const [memeSize, setMemeSize] = useState(44);
  const [memeColor, setMemeColor] = useState("#FFFFFF");

  // ASCII
  const [asciiCols, setAsciiCols] = useState(72);
  const [asciiRamp, setAsciiRamp] = useState<"standard" | "detailed" | "blocks" | "binary">("standard");
  const [asciiInvert, setAsciiInvert] = useState(false);

  // Pixel Art
  const [pixelBlock, setPixelBlock] = useState(10);
  const [paletteId, setPaletteId] = useState<keyof typeof PIXEL_PALETTES>("pico8");
  const [pixelDither, setPixelDither] = useState(true);

  // Emoji Mosaic
  const [emojiCols, setEmojiCols] = useState(28);

  // Halftone
  const [htSpacing, setHtSpacing] = useState(10);
  const [htAngle, setHtAngle] = useState(45);
  const [htShape, setHtShape] = useState<HalftoneShape>("round");
  const [htMode, setHtMode] = useState<"mono" | "cmyk">("mono");

  // Symmetry
  const [symMode, setSymMode] = useState<SymmetryMode>("left-to-right");
  const [symSplit, setSymSplit] = useState(50);
  const [symWedges, setSymWedges] = useState(8);

  // Date Stamp
  const [stampStyle, setStampStyle] = useState<"lcd" | "clean">("lcd");
  const [stampFormat, setStampFormat] = useState<"yy-mm-dd" | "yyyy-mm-dd" | "dd-mm-yyyy">("yy-mm-dd");
  const [stampOverride, setStampOverride] = useState("");

  async function onFiles(files: File[]) {
    if (!files.length) return;
    if (slug === "photo-date-stamp") {
      const list: { file: File; dec: DecodedImage; dateStr: string }[] = [];
      for (const f of files) {
        const buf = new Uint8Array(await f.arrayBuffer());
        const meta = parseImageMetadata(buf);
        const dt = meta.editable.dateTimeOriginal?.slice(0, 10).replace(/:/g, "-") || new Date(f.lastModified).toISOString().slice(0, 10);
        const dec = await decodeImageFile(f, 1600);
        list.push({ file: f, dec, dateStr: dt });
      }
      setBatchFiles(list);
      setImg(list[0].dec);
      setOutUrl("");
      setOutBlob(null);
      return;
    }

    const dec = await decodeImageFile(files[0], 1100);
    setImg(dec);
    setOutUrl("");
    setOutBlob(null);
    setOutSvg("");
    setTextOutput("");
    setHtmlOutput("");
  }

  function makeMemeTemplateFile(variant: "two-panel" | "studio") {
    const c = document.createElement("canvas");
    c.width = 640;
    c.height = 480;
    const ctx = c.getContext("2d")!;
    if (variant === "two-panel") {
      ctx.fillStyle = "#FFF8F4";
      ctx.fillRect(0, 0, 640, 480);
      ctx.fillStyle = "#8B5CF6";
      ctx.fillRect(24, 24, 284, 432);
      ctx.fillStyle = "#FFB59A";
      ctx.fillRect(332, 24, 284, 432);
    } else {
      const g = ctx.createLinearGradient(0, 0, 640, 480);
      g.addColorStop(0, "#1E1830");
      g.addColorStop(1, "#8B5CF6");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 640, 480);
    }
    c.toBlob((b) => {
      if (b) onFiles([new File([b], `meme-starter-${variant}.png`, { type: "image/png" })]);
    }, "image/png");
  }

  function formatStamp(ymd: string): string {
    const [y = "2026", m = "12", d = "06"] = ymd.split("-");
    if (stampFormat === "dd-mm-yyyy") return `${d}.${m}.${y}`;
    if (stampFormat === "yyyy-mm-dd") return `${y}-${m}-${d}`;
    return `'${y.slice(2)} ${m} ${d}`;
  }

  async function renderDateStamped(entry: { dec: DecodedImage; dateStr: string }): Promise<Blob> {
    const { dec, dateStr } = entry;
    const c = document.createElement("canvas");
    c.width = dec.width;
    c.height = dec.height;
    const ctx = c.getContext("2d")!;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(dec.data), dec.width, dec.height), 0, 0);

    const text = formatStamp(stampOverride.trim() || dateStr);
    const fontSize = Math.max(16, Math.round(Math.min(dec.width, dec.height) * 0.042));
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    const padX = Math.round(dec.width * 0.035);
    const padY = Math.round(dec.height * 0.035);

    if (stampStyle === "lcd") {
      ctx.font = `700 ${fontSize}px ui-monospace, "Courier New", monospace`;
      ctx.shadowColor = "rgba(255, 110, 0, 0.85)";
      ctx.shadowBlur = 10;
      ctx.fillStyle = "#FF8B28";
      ctx.fillText(text, dec.width - padX, dec.height - padY);
    } else {
      ctx.font = `600 ${Math.round(fontSize * 0.8)}px sans-serif`;
      const tw = ctx.measureText(text).width + 16;
      ctx.fillStyle = "rgba(11, 5, 24, 0.7)";
      ctx.fillRect(dec.width - padX - tw + 8, dec.height - padY - fontSize - 2, tw, fontSize + 6);
      ctx.fillStyle = "#F3EEFA";
      ctx.fillText(text, dec.width - padX, dec.height - padY);
    }
    return new Promise((res) => c.toBlob((b) => res(b!), "image/png"));
  }

  async function applyEffect() {
    if (!img) return;
    let blob: Blob | null = null;
    let url = "";

    if (slug === "photo-to-sketch-cartoon") {
      const res =
        sketchKind === "sketch"
          ? toPencilSketch(img.data, img.width, img.height, { darkness: sketchDarkness / 100, paperTint })
          : toCartoon(img.data, img.width, img.height, { levels: cartoonLevels });
      blob = await rgbaToBlob(res, img.width, img.height, "image/png");
      url = rgbaToDataUrl(res, img.width, img.height);
    } else if (slug === "meme-maker") {
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      const ctx = c.getContext("2d")!;
      ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
      const scaledSize = Math.round((memeSize / 640) * img.width);
      ctx.font = `900 ${Math.max(18, scaledSize)}px Impact, "Arial Black", sans-serif`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#000000";
      ctx.lineWidth = Math.max(4, Math.round(scaledSize * 0.16));
      ctx.fillStyle = memeColor;

      const drawCaption = (txt: string, y: number) => {
        if (!txt.trim()) return;
        ctx.strokeText(txt, img.width / 2, y, img.width * 0.92);
        ctx.fillText(txt, img.width / 2, y, img.width * 0.92);
      };
      ctx.textBaseline = "top";
      drawCaption(memeTop, Math.round(img.height * 0.04));
      ctx.textBaseline = "middle";
      drawCaption(memeMid, Math.round(img.height * 0.5));
      ctx.textBaseline = "bottom";
      drawCaption(memeBottom, Math.round(img.height * 0.96));

      blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
      url = c.toDataURL("image/png");
    } else if (slug === "image-to-ascii") {
      const asc = toAsciiArt(img.data, img.width, img.height, { cols: asciiCols, ramp: asciiRamp, invert: asciiInvert });
      setTextOutput(asc.text);
      setHtmlOutput(asc.html);
      const cw = 8;
      const ch = 15;
      const c = document.createElement("canvas");
      c.width = asc.cols * cw + 24;
      c.height = asc.rowCount * ch + 24;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#0B0518";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.font = "13px monospace";
      ctx.textBaseline = "top";
      asc.rows.forEach((row, ry) => {
        row.forEach((cell, cx) => {
          ctx.fillStyle = `rgb(${cell.r},${cell.g},${cell.b})`;
          ctx.fillText(cell.ch, 12 + cx * cw, 12 + ry * ch);
        });
      });
      blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
      url = c.toDataURL("image/png");
    } else if (slug === "photo-to-pixel-art") {
      const res = toPixelArt(img.data, img.width, img.height, { blockSize: pixelBlock, paletteId, dither: pixelDither });
      blob = await rgbaToBlob(res, img.width, img.height, "image/png");
      url = rgbaToDataUrl(res, img.width, img.height);
    } else if (slug === "emoji-mosaic") {
      const em = toEmojiMosaic(img.data, img.width, img.height, { cols: emojiCols });
      setTextOutput(em.text);
      const tilePx = 22;
      const c = document.createElement("canvas");
      c.width = em.cols * tilePx;
      c.height = em.rows * tilePx;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.font = `${tilePx - 3}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textBaseline = "top";
      em.grid.forEach((row, r) => row.forEach((e, col) => ctx.fillText(e, col * tilePx, r * tilePx)));
      blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
      url = c.toDataURL("image/png");
    } else if (slug === "halftone-generator") {
      const ht = toHalftoneSvg(img.data, img.width, img.height, {
        spacing: htSpacing,
        angleDeg: htAngle,
        shape: htShape,
        mode: htMode,
      });
      setOutSvg(ht.svg);
      const svgBlob = new Blob([ht.svg], { type: "image/svg+xml" });
      const svgUrl = URL.createObjectURL(svgBlob);
      const svgImg = new Image();
      await new Promise<void>((res) => {
        svgImg.onload = () => res();
        svgImg.src = svgUrl;
      });
      const c = document.createElement("canvas");
      c.width = img.width;
      c.height = img.height;
      c.getContext("2d")!.drawImage(svgImg, 0, 0);
      URL.revokeObjectURL(svgUrl);
      blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
      url = c.toDataURL("image/png");
    } else if (slug === "mirror-image-symmetry") {
      const res = applyMirrorSymmetry(img.data, img.width, img.height, {
        mode: symMode,
        splitRatio: symSplit / 100,
        wedges: symWedges,
      });
      blob = await rgbaToBlob(res, img.width, img.height, "image/png");
      url = rgbaToDataUrl(res, img.width, img.height);
    } else if (slug === "photo-date-stamp") {
      const target = batchFiles[0] ?? { dec: img, dateStr: "2026-12-06" };
      blob = await renderDateStamped(target);
      url = URL.createObjectURL(blob);
    }

    if (blob && url) {
      setOutBlob(blob);
      setOutBytes(blob.size);
      setOutUrl(url);
      setSparkle((s) => s + 1);
      trackEvent("tool_complete", { tool: slug, file_count: 1, duration_ms: 0 });
    }
  }

  async function downloadStampedBatch() {
    const list: { name: string; blob: Blob }[] = [];
    for (const item of batchFiles) {
      const b = await renderDateStamped(item);
      list.push({ name: outputNameFor(item.file.name, "dated", "png"), blob: b });
    }
    await downloadBatchZip(list, "photo-date-stamps.zip");
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div className="pf-split">
        {/* Left: Input */}
        <section className="pf-panel" aria-label="Input photo">
          <div className="pf-panel-head">
            <span className="pf-badge">Input</span>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              <button
                type="button"
                className="tk-btn tk-btn-ghost tk-btn-sm"
                onClick={async () => onFiles([await makeSamplePhotoFile("portrait")])}
              >
                Sample portrait
              </button>
              {slug === "meme-maker" && (
                <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => makeMemeTemplateFile("two-panel")}>
                  2-panel blank
                </button>
              )}
            </div>
          </div>

          <FileDrop
            accept="image/*"
            multiple={slug === "photo-date-stamp"}
            onFiles={onFiles}
            label={slug === "photo-date-stamp" ? "Drop one or many photos to date-stamp" : "Drop a photo (JPG, PNG, WebP) or Ctrl+V"}
          />

          {img && (
            <div style={{ display: "grid", gap: "0.45rem" }}>
              <img
                src={img.previewUrl}
                alt={img.fileName}
                style={{ width: "100%", maxHeight: "260px", objectFit: "contain", borderRadius: "10px", background: "var(--tk-surface-2)" }}
              />
              <div className="tk-muted pf-num" style={{ fontSize: "0.8rem" }}>
                {img.fileName} ({img.naturalWidth} x {img.naturalHeight} px, {formatBytes(img.originalBytes)})
                {batchFiles.length > 1 ? ` + ${batchFiles.length - 1} more in batch` : ""}
              </div>
            </div>
          )}
        </section>

        {/* Center: Settings strip */}
        <section className="pf-strip" aria-label="Effect controls">
          <span className="pf-badge">Settings</span>

          {slug === "photo-to-sketch-cartoon" && (
            <>
              <Field label="Style">
                <select id="pf-sk-kind" value={sketchKind} onChange={(e) => setSketchKind(e.target.value as "sketch" | "cartoon")}>
                  <option value="sketch">Graphite Pencil Sketch</option>
                  <option value="cartoon">Cel-Shaded Cartoon</option>
                </select>
              </Field>
              {sketchKind === "sketch" ? (
                <>
                  <Field label={`Stroke intensity: ${sketchDarkness}%`}>
                    <input id="pf-sk-dark" type="range" min={60} max={180} value={sketchDarkness} onChange={(e) => setSketchDarkness(Number(e.target.value))} />
                  </Field>
                  <label style={{ display: "flex", gap: "0.5rem", fontSize: "0.875rem" }}>
                    <input type="checkbox" checked={paperTint} onChange={(e) => setPaperTint(e.target.checked)} />
                    Warm cream paper tint
                  </label>
                </>
              ) : (
                <Field label={`Colour levels: ${cartoonLevels}`}>
                  <input id="pf-ct-lvl" type="range" min={3} max={10} value={cartoonLevels} onChange={(e) => setCartoonLevels(Number(e.target.value))} />
                </Field>
              )}
            </>
          )}

          {slug === "meme-maker" && (
            <>
              <Field label="Top caption">
                <input id="pf-mm-top" type="text" value={memeTop} onChange={(e) => setMemeTop(e.target.value)} />
              </Field>
              <Field label="Middle caption (optional)">
                <input id="pf-mm-mid" type="text" value={memeMid} onChange={(e) => setMemeMid(e.target.value)} />
              </Field>
              <Field label="Bottom caption">
                <input id="pf-mm-bot" type="text" value={memeBottom} onChange={(e) => setMemeBottom(e.target.value)} />
              </Field>
              <Field label={`Text size: ${memeSize}px`}>
                <input id="pf-mm-sz" type="range" min={20} max={84} value={memeSize} onChange={(e) => setMemeSize(Number(e.target.value))} />
              </Field>
              <Field label="Text colour">
                <input id="pf-mm-col" type="color" value={memeColor} onChange={(e) => setMemeColor(e.target.value)} />
              </Field>
            </>
          )}

          {slug === "image-to-ascii" && (
            <>
              <Field label="Character ramp">
                <select id="pf-as-ramp" value={asciiRamp} onChange={(e) => setAsciiRamp(e.target.value as "standard" | "detailed" | "blocks" | "binary")}>
                  <option value="standard">Classic ASCII (. : # @)</option>
                  <option value="detailed">Detailed 70-char shading</option>
                  <option value="blocks">Unicode shaded blocks</option>
                  <option value="binary">Binary 0 / 1</option>
                </select>
              </Field>
              <Field label={`Columns wide: ${asciiCols}`}>
                <input id="pf-as-cols" type="range" min={24} max={140} value={asciiCols} onChange={(e) => setAsciiCols(Number(e.target.value))} />
              </Field>
              <label style={{ display: "flex", gap: "0.5rem", fontSize: "0.875rem" }}>
                <input type="checkbox" checked={asciiInvert} onChange={(e) => setAsciiInvert(e.target.checked)} />
                Invert brightness
              </label>
            </>
          )}

          {slug === "photo-to-pixel-art" && (
            <>
              <Field label={`Pixel block size: ${pixelBlock}px`}>
                <input id="pf-px-bs" type="range" min={3} max={24} value={pixelBlock} onChange={(e) => setPixelBlock(Number(e.target.value))} />
              </Field>
              <Field label="Retro palette">
                <select id="pf-px-pal" value={paletteId} onChange={(e) => setPaletteId(e.target.value as keyof typeof PIXEL_PALETTES)}>
                  <option value="pico8">PICO-8 (16 colours)</option>
                  <option value="gameboy">Game Boy (4 greens)</option>
                  <option value="nes">Classic 8-bit Console</option>
                  <option value="sweetie16">Sweetie 16</option>
                  <option value="bw">1-bit Monochrome</option>
                </select>
              </Field>
              <label style={{ display: "flex", gap: "0.5rem", fontSize: "0.875rem" }}>
                <input type="checkbox" checked={pixelDither} onChange={(e) => setPixelDither(e.target.checked)} />
                Bayer 4x4 ordered dither
              </label>
            </>
          )}

          {slug === "emoji-mosaic" && (
            <Field label={`Grid width: ${emojiCols} emojis`}>
              <input id="pf-em-cols" type="range" min={12} max={56} value={emojiCols} onChange={(e) => setEmojiCols(Number(e.target.value))} />
            </Field>
          )}

          {slug === "halftone-generator" && (
            <>
              <Field label="Colour separation">
                <select id="pf-ht-mode" value={htMode} onChange={(e) => setHtMode(e.target.value as "mono" | "cmyk")}>
                  <option value="mono">Monochrome Black Ink</option>
                  <option value="cmyk">4-Plate CMYK Print Screen</option>
                </select>
              </Field>
              <Field label="Dot geometry">
                <select id="pf-ht-shape" value={htShape} onChange={(e) => setHtShape(e.target.value as HalftoneShape)}>
                  <option value="round">Round Dots</option>
                  <option value="square">Square Grid</option>
                  <option value="line">Linear Screen</option>
                </select>
              </Field>
              <Field label={`Dot pitch: ${htSpacing}px`}>
                <input id="pf-ht-sp" type="range" min={6} max={24} value={htSpacing} onChange={(e) => setHtSpacing(Number(e.target.value))} />
              </Field>
              <Field label={`Screen angle: ${htAngle} deg`}>
                <input id="pf-ht-ang" type="range" min={0} max={90} value={htAngle} onChange={(e) => setHtAngle(Number(e.target.value))} />
              </Field>
            </>
          )}

          {slug === "mirror-image-symmetry" && (
            <>
              <Field label="Symmetry mode">
                <select id="pf-sy-mode" value={symMode} onChange={(e) => setSymMode(e.target.value as SymmetryMode)}>
                  <option value="left-to-right">Mirror Left -&gt; Right</option>
                  <option value="right-to-left">Mirror Right -&gt; Left</option>
                  <option value="top-to-bottom">Mirror Top -&gt; Bottom</option>
                  <option value="bottom-to-top">Mirror Bottom -&gt; Top</option>
                  <option value="quad">4-Way Quad Mirror</option>
                  <option value="kaleidoscope">Radial Kaleidoscope</option>
                </select>
              </Field>
              <Field label={`Mirror axis position: ${symSplit}%`}>
                <input id="pf-sy-split" type="range" min={15} max={85} value={symSplit} onChange={(e) => setSymSplit(Number(e.target.value))} />
              </Field>
              {symMode === "kaleidoscope" && (
                <Field label={`Wedge slices: ${symWedges}`}>
                  <input id="pf-sy-wed" type="range" min={4} max={14} step={2} value={symWedges} onChange={(e) => setSymWedges(Number(e.target.value))} />
                </Field>
              )}
            </>
          )}

          {slug === "photo-date-stamp" && (
            <>
              <Field label="Stamp style">
                <select id="pf-ds-st" value={stampStyle} onChange={(e) => setStampStyle(e.target.value as "lcd" | "clean")}>
                  <option value="lcd">90s Retro Orange LCD</option>
                  <option value="clean">Minimal Dark Pill Badge</option>
                </select>
              </Field>
              <Field label="Date format">
                <select id="pf-ds-fmt" value={stampFormat} onChange={(e) => setStampFormat(e.target.value as "yy-mm-dd" | "yyyy-mm-dd" | "dd-mm-yyyy")}>
                  <option value="yy-mm-dd">&apos;26 12 06 (Classic camera)</option>
                  <option value="yyyy-mm-dd">2026-12-06</option>
                  <option value="dd-mm-yyyy">06.12.2026</option>
                </select>
              </Field>
              <Field label="Override date (optional YYYY-MM-DD)">
                <input id="pf-ds-ov" type="text" value={stampOverride} onChange={(e) => setStampOverride(e.target.value)} placeholder="Reads EXIF automatically" />
              </Field>
            </>
          )}

          <button type="button" className="tk-btn" disabled={!img} onClick={applyEffect}>
            Render Effect
          </button>

          {slug === "photo-date-stamp" && batchFiles.length > 1 && (
            <button type="button" className="tk-btn tk-btn-ghost" onClick={downloadStampedBatch}>
              Download all ({batchFiles.length}) ZIP
            </button>
          )}
        </section>

        {/* Right: Output */}
        <section className="pf-panel" aria-label="Processed result">
          <div className="pf-panel-head">
            <span className="pf-badge pf-badge-after">After</span>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              {outBlob && img && (
                <button type="button" className="tk-btn tk-btn-sm" onClick={() => downloadBlob(outBlob, outputNameFor(img.fileName, slug, "png"))}>
                  PNG
                </button>
              )}
              {outSvg && img && (
                <button
                  type="button"
                  className="tk-btn tk-btn-ghost tk-btn-sm"
                  onClick={() => downloadBlob(new Blob([outSvg], { type: "image/svg+xml" }), outputNameFor(img.fileName, "halftone", "svg"))}
                >
                  SVG
                </button>
              )}
              {textOutput && <CopyButton text={textOutput} label="Copy text" />}
              {htmlOutput && <CopyButton text={htmlOutput} label="Copy colour HTML" />}
            </div>
          </div>

          {img && outUrl ? (
            <div style={{ display: "grid", gap: "0.65rem" }}>
              <SplitWandCompare beforeUrl={img.previewUrl} afterUrl={outUrl} sparkleKey={sparkle} width={img.width} height={img.height} />
              <div className="tk-muted pf-num" style={{ fontSize: "0.8rem" }}>
                PNG output: {formatBytes(outBytes)}
              </div>
              {textOutput && (
                <pre
                  style={{
                    margin: 0,
                    padding: "0.75rem",
                    background: "var(--tk-surface-2)",
                    borderRadius: "10px",
                    fontSize: slug === "emoji-mosaic" ? "12px" : "8px",
                    lineHeight: 1.05,
                    maxHeight: "220px",
                    overflow: "auto",
                  }}
                >
                  {textOutput}
                </pre>
              )}
            </div>
          ) : (
            <p className="tk-muted" style={{ fontSize: "0.9rem" }}>
              Choose a photo or try the sample portrait, tune the center strip sliders, and click Render Effect.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
