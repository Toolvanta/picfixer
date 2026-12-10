"use client";

import { useEffect, useRef, useState } from "react";
import { formatBytes, trackEvent } from "#shared/core";
import { Field, FileDrop, Tabs, useLocalState } from "#shared/ui";
import {
  type DecodedImage,
  decodeImageFile,
  downloadBlob,
  makeSamplePhotoFile,
  outputNameFor,
  rgbaToBlob,
  rgbaToDataUrl,
} from "../../../lib/browserCanvas";
import { type RedactMode, type RedactRegion, applyRedactionRegions } from "../../../lib/privacy/redact";
import { buildStegoPayload, embedPacketInRgba, extractMessageFromRgba, stegoCapacityBytes } from "../../../lib/privacy/stego";
import { SplitWandCompare } from "../SplitWandCompare";

export function RedactWorkbench() {
  const [img, setImg] = useState<DecodedImage | null>(null);
  const [mode, setMode] = useLocalState<RedactMode>("picfixer:redact:settings", "solid");
  const [toolKind, setToolKind] = useState<"rect" | "stroke">("rect");
  const [strength, setStrength] = useState(14);
  const [brushSize, setBrushSize] = useState(22);
  const [regions, setRegions] = useState<RedactRegion[]>([]);
  const [outUrl, setOutUrl] = useState("");
  const [outBytes, setOutBytes] = useState(0);
  const [sparkle, setSparkle] = useState(0);
  const [dragRect, setDragRect] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null);
  const activeStroke = useRef<{ x: number; y: number }[] | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  async function onFiles(files: File[]) {
    const first = files[0];
    if (!first) return;
    const dec = await decodeImageFile(first, 1400);
    setImg(dec);
    setRegions([]);
    setOutUrl("");
    setOutBytes(0);
  }

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !img) return;
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext("2d")!;
    const rendered = regions.length ? applyRedactionRegions(img.data, img.width, img.height, regions) : img.data;
    ctx.putImageData(new ImageData(new Uint8ClampedArray(rendered), img.width, img.height), 0, 0);

    if (dragRect) {
      ctx.strokeStyle = "#8B5CF6";
      ctx.lineWidth = Math.max(2, img.width / 220);
      ctx.setLineDash([6, 4]);
      const rx = Math.min(dragRect.x0, dragRect.x1);
      const ry = Math.min(dragRect.y0, dragRect.y1);
      ctx.strokeRect(rx, ry, Math.abs(dragRect.x1 - dragRect.x0), Math.abs(dragRect.y1 - dragRect.y0));
    }
  }, [img, regions, dragRect]);

  function toImgCoords(e: React.PointerEvent<HTMLCanvasElement>): { x: number; y: number } {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  }

  function onPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!img) return;
    const pt = toImgCoords(e);
    if (toolKind === "rect") {
      setDragRect({ x0: pt.x, y0: pt.y, x1: pt.x, y1: pt.y });
    } else {
      activeStroke.current = [pt];
    }
  }

  function onPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!img) return;
    const pt = toImgCoords(e);
    if (dragRect) {
      setDragRect((d) => (d ? { ...d, x1: pt.x, y1: pt.y } : null));
    } else if (activeStroke.current) {
      activeStroke.current.push(pt);
    }
  }

  function onPointerUp() {
    if (dragRect) {
      const w = Math.abs(dragRect.x1 - dragRect.x0);
      const h = Math.abs(dragRect.y1 - dragRect.y0);
      if (w >= 4 && h >= 4) {
        setRegions((prev) => [
          ...prev,
          {
            kind: "rect",
            x: Math.min(dragRect.x0, dragRect.x1),
            y: Math.min(dragRect.y0, dragRect.y1),
            w,
            h,
            mode,
            strength,
          },
        ]);
      }
      setDragRect(null);
    } else if (activeStroke.current && activeStroke.current.length > 0) {
      const pts = [...activeStroke.current];
      activeStroke.current = null;
      setRegions((prev) => [...prev, { kind: "stroke", points: pts, radius: brushSize, mode, strength }]);
    }
  }

  async function renderOutput() {
    if (!img) return;
    const finalRgba = applyRedactionRegions(img.data, img.width, img.height, regions);
    const blob = await rgbaToBlob(finalRgba, img.width, img.height, "image/png");
    setOutUrl(rgbaToDataUrl(finalRgba, img.width, img.height));
    setOutBytes(blob.size);
    setSparkle((s) => s + 1);
    trackEvent("tool_complete", { tool: "blur-pixelate-redact", file_count: 1, duration_ms: 0 });
  }

  async function downloadFinal(mime: "image/png" | "image/jpeg") {
    if (!img) return;
    const finalRgba = applyRedactionRegions(img.data, img.width, img.height, regions);
    const blob = await rgbaToBlob(finalRgba, img.width, img.height, mime, 0.92, "#ffffff");
    downloadBlob(blob, outputNameFor(img.fileName, "redacted", mime === "image/png" ? "png" : "jpg"));
  }

  return (
    <div className="pf-split">
      <section className="pf-panel" aria-label="Interactive redaction editor">
        <div className="pf-panel-head">
          <span className="pf-badge">Draw Mask / Boxes</span>
          <button
            type="button"
            className="tk-btn tk-btn-ghost tk-btn-sm"
            onClick={async () => onFiles([await makeSamplePhotoFile("document")])}
          >
            Try sample receipt
          </button>
        </div>

        {!img ? (
          <FileDrop accept="image/*" onFiles={onFiles} label="Drop document or photo (PNG, JPG, WebP)" />
        ) : (
          <div style={{ display: "grid", gap: "0.5rem" }}>
            <canvas
              ref={canvasRef}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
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
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" disabled={!regions.length} onClick={() => setRegions((r) => r.slice(0, -1))}>
                Undo ({regions.length})
              </button>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" disabled={!regions.length} onClick={() => setRegions([])}>
                Clear all
              </button>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => setImg(null)}>
                Change image
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="pf-strip" aria-label="Redaction tools">
        <span className="pf-badge">Settings</span>
        <Field label="Method (solid black safest)">
          <select id="pf-redact-mode" value={mode} onChange={(e) => setMode(e.target.value as RedactMode)}>
            <option value="solid">Solid Black Box (Irreversible)</option>
            <option value="pixelate">Mosaic Pixelate</option>
            <option value="blur">Heavy Blur</option>
          </select>
        </Field>

        <Field label="Draw shape">
          <select id="pf-redact-shape" value={toolKind} onChange={(e) => setToolKind(e.target.value as "rect" | "stroke")}>
            <option value="rect">Rectangle Box (drag)</option>
            <option value="stroke">Freehand Brush</option>
          </select>
        </Field>

        {mode !== "solid" && (
          <Field label={`Intensity: ${strength}px`}>
            <input id="pf-redact-str" type="range" min={6} max={32} value={strength} onChange={(e) => setStrength(Number(e.target.value))} />
          </Field>
        )}

        {toolKind === "stroke" && (
          <Field label={`Brush radius: ${brushSize}px`}>
            <input id="pf-redact-brush" type="range" min={8} max={60} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} />
          </Field>
        )}

        <button type="button" className="tk-btn" disabled={!img || !regions.length} onClick={renderOutput}>
          Generate Flattened Output
        </button>

        <p className="tk-muted" style={{ fontSize: "0.78rem", margin: 0 }}>
          Output pixels inside redacted boxes are overwritten directly; original text cannot be recovered.
        </p>
      </section>

      <section className="pf-panel" aria-label="Redacted output">
        <div className="pf-panel-head">
          <span className="pf-badge pf-badge-after">After (Flattened)</span>
          {outUrl && (
            <div style={{ display: "flex", gap: "0.4rem" }}>
              <button type="button" className="tk-btn tk-btn-sm" onClick={() => downloadFinal("image/png")}>
                PNG
              </button>
              <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={() => downloadFinal("image/jpeg")}>
                JPG
              </button>
            </div>
          )}
        </div>

        {img && outUrl ? (
          <>
            <SplitWandCompare
              beforeUrl={img.previewUrl}
              afterUrl={outUrl}
              sparkleKey={sparkle}
              width={img.width}
              height={img.height}
            />
            <div className="tk-muted pf-num" style={{ fontSize: "0.82rem" }}>
              Input: {formatBytes(img.originalBytes)} / Output PNG: {formatBytes(outBytes)}
            </div>
          </>
        ) : (
          <p className="tk-muted" style={{ fontSize: "0.9rem" }}>
            Draw boxes or brush strokes on the left panel, then click &quot;Generate Flattened Output&quot; to preview with the wand wipe.
          </p>
        )}
      </section>
    </div>
  );
}

export function StegoWorkbench() {
  const [tab, setTab] = useState("hide");
  const [img, setImg] = useState<DecodedImage | null>(null);
  const [secretText, setSecretText] = useState("");
  const [password, setPassword] = useState("");
  const [outUrl, setOutUrl] = useState("");
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [decoded, setDecoded] = useState<{ encrypted: boolean; message: string } | null>(null);
  const [err, setErr] = useState("");
  const [sparkle, setSparkle] = useState(0);

  async function onFiles(files: File[]) {
    setErr("");
    setDecoded(null);
    setOutUrl("");
    setOutBlob(null);
    const f = files[0];
    if (!f) return;
    // Do NOT downscale on stego decode! Preserve exact pixel bits (maxSide 4096).
    const dec = await decodeImageFile(f, 4096);
    setImg(dec);
  }

  async function handleHide() {
    if (!img) return;
    setErr("");
    try {
      const pkt = await buildStegoPayload(secretText, password || undefined);
      const stegoRgba = embedPacketInRgba(img.data, img.width, img.height, pkt);
      const blob = await rgbaToBlob(stegoRgba, img.width, img.height, "image/png");
      setOutBlob(blob);
      setOutUrl(rgbaToDataUrl(stegoRgba, img.width, img.height));
      setSparkle((s) => s + 1);
      trackEvent("tool_complete", { tool: "hide-text-in-image", file_count: 1, duration_ms: 0 });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Failed to embed message.");
    }
  }

  async function handleReveal() {
    if (!img) return;
    setErr("");
    try {
      const res = await extractMessageFromRgba(img.data, password || undefined);
      setDecoded(res);
      trackEvent("tool_complete", { tool: "hide-text-in-image", file_count: 1, duration_ms: 0 });
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not read hidden message.");
    }
  }

  const cap = img ? stegoCapacityBytes(img.width, img.height) : 0;

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          { id: "hide", label: "Hide Secret Text", content: null },
          { id: "reveal", label: "Reveal Message from PNG", content: null },
        ]}
      />

      <div className="pf-split">
        <section className="pf-panel" aria-label="Cover or encoded image">
          <div className="pf-panel-head">
            <span className="pf-badge">{tab === "hide" ? "Cover Image" : "Encoded PNG"}</span>
            <button
              type="button"
              className="tk-btn tk-btn-ghost tk-btn-sm"
              onClick={async () => onFiles([await makeSamplePhotoFile("portrait")])}
            >
              Sample photo
            </button>
          </div>
          <FileDrop accept="image/png,image/jpeg,image/webp" onFiles={onFiles} label="Drop PNG/JPG cover image or stego PNG" />
          {img && (
            <div style={{ fontSize: "0.82rem" }} className="pf-num">
              <strong>{img.fileName}</strong> ({img.width} x {img.height} px, capacity {cap.toLocaleString()} bytes)
            </div>
          )}
        </section>

        <section className="pf-strip" aria-label="Steganography settings">
          <span className="pf-badge">Options</span>
          {tab === "hide" && (
            <Field label="Secret message (UTF-8)">
              <textarea
                id="pf-stego-msg"
                rows={4}
                value={secretText}
                onChange={(e) => setSecretText(e.target.value)}
                placeholder="Type secret note, seed hint or verification message..."
              />
            </Field>
          )}
          <Field label="Optional AES-GCM password">
            <input
              id="pf-stego-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Leave blank for unencrypted LSB"
            />
          </Field>

          {tab === "hide" ? (
            <button type="button" className="tk-btn" disabled={!img || !secretText.length} onClick={handleHide}>
              Embed &amp; Build PNG
            </button>
          ) : (
            <button type="button" className="tk-btn" disabled={!img} onClick={handleReveal}>
              Reveal Hidden Text
            </button>
          )}
          <p className="tk-muted" style={{ fontSize: "0.78rem", margin: 0 }}>
            Important: Share only as lossless PNG. Saving as JPG or sending through WhatsApp/chat compression destroys LSB bits.
          </p>
        </section>

        <section className="pf-panel" aria-label="Steganography output">
          <div className="pf-panel-head">
            <span className="pf-badge pf-badge-after">{tab === "hide" ? "Encoded PNG" : "Decoded Text"}</span>
            {tab === "hide" && outBlob && img && (
              <button
                type="button"
                className="tk-btn tk-btn-sm"
                onClick={() => downloadBlob(outBlob, outputNameFor(img.fileName, "hidden", "png"))}
              >
                Download PNG
              </button>
            )}
          </div>

          {err && (
            <p role="alert" style={{ color: "var(--tk-danger)", margin: 0, fontSize: "0.875rem" }}>
              {err}
            </p>
          )}

          {tab === "hide" && img && outUrl ? (
            <>
              <SplitWandCompare beforeUrl={img.previewUrl} afterUrl={outUrl} sparkleKey={sparkle} width={img.width} height={img.height} />
              <div className="tk-muted pf-num" style={{ fontSize: "0.8rem" }}>
                Encoded PNG ready ({formatBytes(outBlob?.size ?? 0)}). Pixels look identical to human eye.
              </div>
            </>
          ) : tab === "reveal" && decoded ? (
            <div style={{ display: "grid", gap: "0.5rem" }}>
              <span className="pf-badge">{decoded.encrypted ? "AES-GCM decrypted" : "Plain LSB text"}</span>
              <pre style={{ margin: 0, padding: "0.8rem", background: "var(--tk-surface-2)", borderRadius: "10px", whiteSpace: "pre-wrap" }}>
                {decoded.message}
              </pre>
            </div>
          ) : (
            <p className="tk-muted" style={{ fontSize: "0.9rem" }}>
              {tab === "hide" ? "Enter a message and click Embed & Build PNG." : "Drop a Photo Magic PNG and click Reveal Hidden Text."}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
