"use client";

import { useEffect, useRef, useState } from "react";
import { formatBytes, trackEvent } from "#shared/core";
import { Field, FileDrop } from "#shared/ui";
import {
  type DecodedImage,
  decodeImageFile,
  downloadBlob,
  makeSamplePhotoFile,
  outputNameFor,
  rgbaToBlob,
  rgbaToDataUrl,
} from "../../../lib/browserCanvas";
import { autoLevelsAndFadeFix, inpaintMask } from "../../../lib/restore/inpaint";
import { SplitWandCompare } from "../SplitWandCompare";

export function RestoreAndEraseWorkbench({ mode }: { mode: "restore" | "erase" }) {
  const [img, setImg] = useState<DecodedImage | null>(null);
  const [mask, setMask] = useState<Uint8Array | null>(null);
  const [brushSize, setBrushSize] = useState(18);
  const [autoLevels, setAutoLevels] = useState(mode === "restore");
  const [fadeStrength, setFadeStrength] = useState(85);
  const [warmFix, setWarmFix] = useState(50);
  const [busy, setBusy] = useState(false);
  const [outUrl, setOutUrl] = useState("");
  const [outBytes, setOutBytes] = useState(0);
  const [outRgba, setOutRgba] = useState<Uint8ClampedArray | null>(null);
  const [sparkle, setSparkle] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);

  async function onFiles(files: File[]) {
    const f = files[0];
    if (!f) return;
    const dec = await decodeImageFile(f, 960);
    setImg(dec);
    setMask(new Uint8Array(dec.width * dec.height));
    setOutUrl("");
    setOutRgba(null);
    setOutBytes(0);
  }

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), 0, 0);
    if (mask) {
      const overlay = ctx.createImageData(img.width, img.height);
      let hasAny = false;
      for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) continue;
        hasAny = true;
        const p = i * 4;
        overlay.data[p] = 139;
        overlay.data[p + 1] = 92;
        overlay.data[p + 2] = 246;
        overlay.data[p + 3] = 155;
      }
      if (hasAny) {
        const tmp = document.createElement("canvas");
        tmp.width = img.width;
        tmp.height = img.height;
        tmp.getContext("2d")!.putImageData(overlay, 0, 0);
        ctx.drawImage(tmp, 0, 0);
      }
    }
  }, [img, mask]);

  function paintAt(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!img || !mask || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * img.width;
    const cy = ((e.clientY - rect.top) / rect.height) * img.height;
    const next = new Uint8Array(mask);
    const r2 = brushSize * brushSize;
    const x0 = Math.max(0, Math.floor(cx - brushSize));
    const x1 = Math.min(img.width - 1, Math.ceil(cx + brushSize));
    const y0 = Math.max(0, Math.floor(cy - brushSize));
    const y1 = Math.min(img.height - 1, Math.ceil(cy + brushSize));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if ((x - cx) ** 2 + (y - cy) ** 2 <= r2) {
          next[y * img.width + x] = 1;
        }
      }
    }
    setMask(next);
  }

  async function runRepair() {
    if (!img || !mask) return;
    setBusy(true);
    await new Promise((r) => setTimeout(r, 20));
    try {
      let result = new Uint8ClampedArray(img.data);
      if (autoLevels) {
        result = new Uint8ClampedArray(
          autoLevelsAndFadeFix(result, img.width, img.height, {
            strength: fadeStrength / 100,
            warmFix: warmFix / 100,
          }),
        );
      }
      const hasMask = mask.some((m) => m === 1);
      if (hasMask) {
        result = new Uint8ClampedArray(inpaintMask(result, img.width, img.height, mask, { patchRadius: 3 }));
      }
      const blob = await rgbaToBlob(result, img.width, img.height, "image/png");
      setOutRgba(result);
      setOutUrl(rgbaToDataUrl(result, img.width, img.height));
      setOutBytes(blob.size);
      setSparkle((s) => s + 1);
      trackEvent("tool_complete", { tool: mode === "restore" ? "old-photo-restorer" : "object-eraser", file_count: 1, duration_ms: 0 });
    } finally {
      setBusy(false);
    }
  }

  async function downloadOut() {
    if (!img || !outRgba) return;
    const blob = await rgbaToBlob(outRgba, img.width, img.height, "image/png");
    downloadBlob(blob, outputNameFor(img.fileName, mode === "restore" ? "restored" : "erased", "png"));
  }

  return (
    <div className="pf-split">
      <section className="pf-panel" aria-label="Brush mask canvas">
        <div className="pf-panel-head">
          <span className="pf-badge">{mode === "restore" ? "Paint Scratches" : "Brush Object"}</span>
          <button
            type="button"
            className="tk-btn tk-btn-ghost tk-btn-sm"
            onClick={async () => onFiles([await makeSamplePhotoFile("portrait")])}
          >
            Sample portrait
          </button>
        </div>

        {!img ? (
          <FileDrop accept="image/*" onFiles={onFiles} label="Drop photo scan or portrait (JPG, PNG, WebP)" />
        ) : (
          <div style={{ display: "grid", gap: "0.5rem" }}>
            <canvas
              ref={canvasRef}
              onPointerDown={(e) => {
                drawing.current = true;
                paintAt(e);
              }}
              onPointerMove={(e) => {
                if (drawing.current) paintAt(e);
              }}
              onPointerUp={() => {
                drawing.current = false;
              }}
              onPointerLeave={() => {
                drawing.current = false;
              }}
              style={{
                width: "100%",
                height: "auto",
                maxHeight: "420px",
                objectFit: "contain",
                borderRadius: "12px",
                border: "1px solid var(--tk-border)",
                cursor: "crosshair",
                touchAction: "none",
              }}
            />
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button
                type="button"
                className="tk-btn tk-btn-ghost tk-btn-sm"
                onClick={() => img && setMask(new Uint8Array(img.width * img.height))}
              >
                Clear brush mask
              </button>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => setImg(null)}>
                Replace image
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="pf-strip" aria-label="Repair settings">
        <span className="pf-badge">Settings</span>
        <Field label={`Brush radius: ${brushSize}px`}>
          <input id="pf-erase-brush" type="range" min={5} max={45} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} />
        </Field>

        {mode === "restore" && (
          <>
            <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem" }}>
              <input type="checkbox" checked={autoLevels} onChange={(e) => setAutoLevels(e.target.checked)} />
              Auto levels &amp; colour fade fix
            </label>
            <Field label={`Contrast boost: ${fadeStrength}%`}>
              <input id="pf-restore-fade" type="range" min={0} max={100} value={fadeStrength} onChange={(e) => setFadeStrength(Number(e.target.value))} />
            </Field>
            <Field label={`Yellow cast neutralise: ${warmFix}%`}>
              <input id="pf-restore-warm" type="range" min={0} max={100} value={warmFix} onChange={(e) => setWarmFix(Number(e.target.value))} />
            </Field>
          </>
        )}

        <button type="button" className="tk-btn" disabled={!img || busy} onClick={runRepair}>
          {busy ? "Inpainting pixels..." : mode === "restore" ? "Restore Photo" : "Erase Masked Area"}
        </button>
        <p className="tk-muted" style={{ fontSize: "0.78rem", margin: 0 }}>
          Brush across unwanted creases or items in violet, then run texture fill locally in your browser.
        </p>
      </section>

      <section className="pf-panel" aria-label="Restored result">
        <div className="pf-panel-head">
          <span className="pf-badge pf-badge-after">After</span>
          {outUrl && (
            <button type="button" className="tk-btn tk-btn-sm" onClick={downloadOut}>
              Download PNG
            </button>
          )}
        </div>
        {img && outUrl ? (
          <>
            <SplitWandCompare beforeUrl={img.previewUrl} afterUrl={outUrl} sparkleKey={sparkle} width={img.width} height={img.height} />
            <div className="tk-muted pf-num" style={{ fontSize: "0.8rem" }}>
              Before: {formatBytes(img.originalBytes)} / Output PNG: {formatBytes(outBytes)}
            </div>
          </>
        ) : (
          <p className="tk-muted" style={{ fontSize: "0.9rem" }}>
            {mode === "restore"
              ? "Load a faded or scratched scan, brush marks to heal, and click Restore Photo."
              : "Drop a photo, paint a violet mask over an object, and click Erase Masked Area."}
          </p>
        )}
      </section>
    </div>
  );
}
