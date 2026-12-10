"use client";

import { useState } from "react";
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
import { type CraftLegendItem, toCraftPattern } from "../../../lib/effects/craftAndGrid";
import { toColouringPage, toStencilCutout, traceLineArtSvg } from "../../../lib/effects/sketchAndArt";
import { SplitWandCompare } from "../SplitWandCompare";

export type CraftSlug =
  | "photo-to-colouring-page"
  | "photo-to-line-art"
  | "photo-to-stencil"
  | "cross-stitch-pattern"
  | "diamond-painting-grid";

export function CraftPrintWorkbench({ slug }: { slug: CraftSlug }) {
  const [img, setImg] = useState<DecodedImage | null>(null);
  const [outUrl, setOutUrl] = useState("");
  const [outBlob, setOutBlob] = useState<Blob | null>(null);
  const [outSvg, setOutSvg] = useState("");
  const [sparkle, setSparkle] = useState(0);

  // Colouring & Line Art
  const [detail, setDetail] = useState(5);
  const [lineWidth, setLineWidth] = useState(2);
  const [despeckle, setDespeckle] = useState(true);
  const [paperFormat, setPaperFormat] = useState<"source" | "a4" | "letter">("a4");
  const [transparentBg, setTransparentBg] = useState(false);

  // Stencil
  const [stencilThreshold, setStencilThreshold] = useState(125);
  const [stencilLayers, setStencilLayers] = useState<1 | 2>(1);
  const [bridgeWidth, setBridgeWidth] = useState(3);
  const [bridgesCount, setBridgesCount] = useState(0);

  // Cross-stitch & Diamond painting
  const [gridCols, setGridCols] = useState(44);
  const [maxColors, setMaxColors] = useState(14);
  const [drillMm, setDrillMm] = useState(slug === "diamond-painting-grid" ? 2.5 : 1.8);
  const [craftSummary, setCraftSummary] = useState<{
    cols: number;
    rows: number;
    widthCm: number;
    heightCm: number;
    legend: CraftLegendItem[];
  } | null>(null);

  async function onFiles(files: File[]) {
    const f = files[0];
    if (!f) return;
    const dec = await decodeImageFile(f, 1200);
    setImg(dec);
    setOutUrl("");
    setOutBlob(null);
    setOutSvg("");
    setCraftSummary(null);
  }

  async function generateCraft() {
    if (!img) return;
    let blob: Blob | null = null;
    let url = "";

    if (slug === "photo-to-colouring-page") {
      const sheetRgba = toColouringPage(img.data, img.width, img.height, {
        detail,
        lineThickness: lineWidth,
        despeckle,
      });
      if (paperFormat === "source") {
        blob = await rgbaToBlob(sheetRgba, img.width, img.height, "image/png");
        url = rgbaToDataUrl(sheetRgba, img.width, img.height);
      } else {
        // Fit centered inside printable 300 DPI half-res A4 (1240x1754) or Letter (1275x1650) portrait/landscape
        const portrait = img.height >= img.width;
        const longEdge = paperFormat === "a4" ? 1754 : 1650;
        const shortEdge = paperFormat === "a4" ? 1240 : 1275;
        const c = document.createElement("canvas");
        c.width = portrait ? shortEdge : longEdge;
        c.height = portrait ? longEdge : shortEdge;
        const ctx = c.getContext("2d")!;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, c.width, c.height);

        const tmp = document.createElement("canvas");
        tmp.width = img.width;
        tmp.height = img.height;
        tmp.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(sheetRgba), img.width, img.height), 0, 0);

        const pad = 70;
        const scale = Math.min((c.width - pad * 2) / img.width, (c.height - pad * 2) / img.height);
        const dw = Math.round(img.width * scale);
        const dh = Math.round(img.height * scale);
        ctx.drawImage(tmp, Math.round((c.width - dw) / 2), Math.round((c.height - dh) / 2), dw, dh);
        blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
        url = c.toDataURL("image/png");
      }
    } else if (slug === "photo-to-line-art") {
      const traced = traceLineArtSvg(img.data, img.width, img.height, {
        threshold: 145 - detail * 11,
        strokeWidth: lineWidth,
        transparentBg,
      });
      setOutSvg(traced.svg);
      blob = await rgbaToBlob(traced.raster, img.width, img.height, "image/png");
      url = rgbaToDataUrl(traced.raster, img.width, img.height);
    } else if (slug === "photo-to-stencil") {
      const st = toStencilCutout(img.data, img.width, img.height, {
        threshold: stencilThreshold,
        layers: stencilLayers,
        bridgeWidth,
      });
      setBridgesCount(st.bridgesAdded);
      setOutSvg(st.svg);
      blob = await rgbaToBlob(st.raster, img.width, img.height, "image/png");
      url = rgbaToDataUrl(st.raster, img.width, img.height);
    } else {
      const pattern = toCraftPattern(img.data, img.width, img.height, {
        gridCols,
        maxColors,
        cellMm: drillMm,
      });
      setCraftSummary({
        cols: pattern.cols,
        rows: pattern.rows,
        widthCm: pattern.widthCm,
        heightCm: pattern.heightCm,
        legend: pattern.legend,
      });

      const cellPx = 18;
      const c = document.createElement("canvas");
      c.width = pattern.cols * cellPx;
      c.height = pattern.rows * cellPx;
      const ctx = c.getContext("2d")!;
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      for (let r = 0; r < pattern.rows; r++) {
        for (let col = 0; col < pattern.cols; col++) {
          const item = pattern.cells[r][col];
          ctx.fillStyle = item.hex;
          ctx.fillRect(col * cellPx, r * cellPx, cellPx, cellPx);
          const lum = 0.299 * item.rgb[0] + 0.587 * item.rgb[1] + 0.114 * item.rgb[2];
          ctx.fillStyle = lum > 135 ? "#141022" : "#FFFFFF";
          ctx.fillText(item.symbol, col * cellPx + cellPx / 2, r * cellPx + cellPx / 2);
          ctx.strokeStyle = "rgba(0,0,0,0.22)";
          ctx.lineWidth = 0.6;
          ctx.strokeRect(col * cellPx, r * cellPx, cellPx, cellPx);
        }
      }
      blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
      url = c.toDataURL("image/png");
    }

    if (blob && url) {
      setOutBlob(blob);
      setOutUrl(url);
      setSparkle((s) => s + 1);
      trackEvent("tool_complete", { tool: slug, file_count: 1, duration_ms: 0 });
    }
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div className="pf-split">
        <section className="pf-panel" aria-label="Input craft image">
          <div className="pf-panel-head">
            <span className="pf-badge">Input</span>
            <button
              type="button"
              className="tk-btn tk-btn-ghost tk-btn-sm"
              onClick={async () => onFiles([await makeSamplePhotoFile("portrait")])}
            >
              Sample portrait
            </button>
          </div>
          <FileDrop accept="image/*" onFiles={onFiles} label="Drop a photo to convert into craft guide" />
          {img && (
            <img
              src={img.previewUrl}
              alt={img.fileName}
              style={{ width: "100%", maxHeight: "260px", objectFit: "contain", borderRadius: "10px", background: "var(--tk-surface-2)" }}
            />
          )}
        </section>

        <section className="pf-strip" aria-label="Craft & print settings">
          <span className="pf-badge">Settings</span>

          {(slug === "photo-to-colouring-page" || slug === "photo-to-line-art") && (
            <>
              <Field label={`Outline detail: ${detail}/10`}>
                <input id="pf-cr-det" type="range" min={1} max={10} value={detail} onChange={(e) => setDetail(Number(e.target.value))} />
              </Field>
              <Field label={`Line weight: ${lineWidth}px`}>
                <input id="pf-cr-lw" type="range" min={1} max={4} step={0.5} value={lineWidth} onChange={(e) => setLineWidth(Number(e.target.value))} />
              </Field>
              {slug === "photo-to-colouring-page" && (
                <>
                  <Field label="Printable page size">
                    <select id="pf-cr-pg" value={paperFormat} onChange={(e) => setPaperFormat(e.target.value as "source" | "a4" | "letter")}>
                      <option value="a4">A4 Printable Sheet (21 x 29.7 cm)</option>
                      <option value="letter">US Letter Sheet (8.5 x 11 in)</option>
                      <option value="source">Match original image aspect</option>
                    </select>
                  </Field>
                  <label style={{ display: "flex", gap: "0.5rem", fontSize: "0.875rem" }}>
                    <input type="checkbox" checked={despeckle} onChange={(e) => setDespeckle(e.target.checked)} />
                    Remove stray dots (despeckle)
                  </label>
                </>
              )}
              {slug === "photo-to-line-art" && (
                <label style={{ display: "flex", gap: "0.5rem", fontSize: "0.875rem" }}>
                  <input type="checkbox" checked={transparentBg} onChange={(e) => setTransparentBg(e.target.checked)} />
                  Transparent background SVG &amp; PNG
                </label>
              )}
            </>
          )}

          {slug === "photo-to-stencil" && (
            <>
              <Field label="Stencil layers">
                <select id="pf-st-lay" value={stencilLayers} onChange={(e) => setStencilLayers(Number(e.target.value) as 1 | 2)}>
                  <option value={1}>1 Layer (Classic Cutout)</option>
                  <option value={2}>2 Layers (Highlight + Shadow)</option>
                </select>
              </Field>
              <Field label={`Threshold cutoff: ${stencilThreshold}`}>
                <input id="pf-st-th" type="range" min={50} max={210} value={stencilThreshold} onChange={(e) => setStencilThreshold(Number(e.target.value))} />
              </Field>
              <Field label={`Anchor bridge thickness: ${bridgeWidth}px`}>
                <input id="pf-st-br" type="range" min={1} max={8} value={bridgeWidth} onChange={(e) => setBridgeWidth(Number(e.target.value))} />
              </Field>
            </>
          )}

          {(slug === "cross-stitch-pattern" || slug === "diamond-painting-grid") && (
            <>
              <Field label={`Grid columns: ${gridCols}`}>
                <input id="pf-cp-cols" type="range" min={16} max={88} step={4} value={gridCols} onChange={(e) => setGridCols(Number(e.target.value))} />
              </Field>
              <Field label={`Max shades: ${maxColors}`}>
                <input id="pf-cp-sh" type="range" min={4} max={20} value={maxColors} onChange={(e) => setMaxColors(Number(e.target.value))} />
              </Field>
              <Field label="Cell / drill gauge">
                <select id="pf-cp-mm" value={drillMm} onChange={(e) => setDrillMm(Number(e.target.value))}>
                  {slug === "diamond-painting-grid" ? (
                    <>
                      <option value={2.5}>2.5 mm Square Drill</option>
                      <option value={2.8}>2.8 mm Round Drill</option>
                    </>
                  ) : (
                    <>
                      <option value={1.8}>14-count Aida (~1.8 mm)</option>
                      <option value={2.3}>11-count Aida (~2.3 mm)</option>
                      <option value={1.4}>18-count Aida (~1.4 mm)</option>
                    </>
                  )}
                </select>
              </Field>
            </>
          )}

          <button type="button" className="tk-btn" disabled={!img} onClick={generateCraft}>
            Build Pattern
          </button>
        </section>

        <section className="pf-panel" aria-label="Craft output">
          <div className="pf-panel-head">
            <span className="pf-badge pf-badge-after">Printable Output</span>
            <div style={{ display: "flex", gap: "0.4rem" }}>
              {outBlob && img && (
                <button type="button" className="tk-btn tk-btn-sm" onClick={() => downloadBlob(outBlob, outputNameFor(img.fileName, slug, "png"))}>
                  PNG ({formatBytes(outBlob.size)})
                </button>
              )}
              {outSvg && img && (
                <button
                  type="button"
                  className="tk-btn tk-btn-ghost tk-btn-sm"
                  onClick={() => downloadBlob(new Blob([outSvg], { type: "image/svg+xml" }), outputNameFor(img.fileName, slug, "svg"))}
                >
                  SVG
                </button>
              )}
            </div>
          </div>

          {img && outUrl ? (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <SplitWandCompare beforeUrl={img.previewUrl} afterUrl={outUrl} sparkleKey={sparkle} width={img.width} height={img.height} />

              {slug === "photo-to-stencil" && (
                <div className="tk-muted pf-num" style={{ fontSize: "0.82rem" }}>
                  Structural bridges added across enclosed islands: <strong>{bridgesCount}</strong>
                </div>
              )}

              {craftSummary && (
                <div style={{ display: "grid", gap: "0.5rem" }}>
                  <div className="pf-num" style={{ fontSize: "0.84rem" }}>
                    Grid: <strong>{craftSummary.cols} x {craftSummary.rows}</strong> ({craftSummary.widthCm} x {craftSummary.heightCm} cm)
                  </div>
                  <div style={{ maxHeight: "200px", overflow: "auto", border: "1px solid var(--tk-border)", borderRadius: "10px" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.8rem" }}>
                      <thead>
                        <tr style={{ background: "var(--tk-surface-2)", textAlign: "left" }}>
                          <th style={{ padding: "0.35rem 0.5rem" }}>Symbol</th>
                          <th style={{ padding: "0.35rem 0.5rem" }}>Shade</th>
                          <th style={{ padding: "0.35rem 0.5rem" }}>Count (+10%)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {craftSummary.legend.map((l) => (
                          <tr key={l.code} style={{ borderTop: "1px solid var(--tk-border)" }}>
                            <td style={{ padding: "0.3rem 0.5rem" }}>
                              <span
                                style={{
                                  display: "inline-grid",
                                  placeItems: "center",
                                  width: "22px",
                                  height: "22px",
                                  borderRadius: "4px",
                                  background: l.hex,
                                  color: 0.299 * l.rgb[0] + 0.587 * l.rgb[1] + 0.114 * l.rgb[2] > 135 ? "#141022" : "#FFFFFF",
                                  fontWeight: 700,
                                }}
                              >
                                {l.symbol}
                              </span>
                            </td>
                            <td style={{ padding: "0.3rem 0.5rem" }}>{l.code} {l.name}</td>
                            <td style={{ padding: "0.3rem 0.5rem" }} className="pf-num">
                              {l.count} ({l.withSpareCount})
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <p className="tk-muted" style={{ fontSize: "0.9rem" }}>
              Drop a photo on the left and click Build Pattern to generate printable outlines, vector SVGs or stitch charts.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
