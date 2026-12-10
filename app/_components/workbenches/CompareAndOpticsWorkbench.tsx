"use client";

import { useEffect, useRef, useState } from "react";
import { formatBytes, trackEvent } from "#shared/core";
import { Field, FileDrop, Results } from "#shared/ui";
import {
  type DecodedImage,
  decodeImageFile,
  downloadBlob,
  makeSamplePhotoFile,
  outputNameFor,
  rgbaToBlob,
  rgbaToDataUrl,
} from "../../../lib/browserCanvas";
import { type CompareMetrics, compareImages } from "../../../lib/compare/compareEngine";
import {
  SENSORS,
  calcDepthOfField,
  calcExposureTriangle,
  calcFocalEquivalent,
  calcPrintSizeRatings,
  calcSolarTimes,
} from "../../../lib/optics/cameraMath";
import { SplitWandCompare } from "../SplitWandCompare";

export type CompareOrOpticsSlug =
  | "image-similarity-compare"
  | "pixel-peeper"
  | "image-difference-highlighter"
  | "photo-print-size-chooser"
  | "depth-of-field-calculator"
  | "exposure-triangle-simulator"
  | "golden-hour-calculator"
  | "focal-length-equivalent";

export function CompareWorkbench({ slug }: { slug: "image-similarity-compare" | "pixel-peeper" | "image-difference-highlighter" }) {
  const [imgA, setImgA] = useState<DecodedImage | null>(null);
  const [imgB, setImgB] = useState<DecodedImage | null>(null);
  const [threshold, setThreshold] = useState(18);
  const [metrics, setMetrics] = useState<CompareMetrics | null>(null);
  const [diffUrl, setDiffUrl] = useState("");
  const [diffBlob, setDiffBlob] = useState<Blob | null>(null);
  const [zoom, setZoom] = useState(slug === "pixel-peeper" ? 4 : 2);
  const [pan, setPan] = useState({ x: 50, y: 50 });
  const [probe, setProbe] = useState<{ x: number; y: number; rgbA: string; rgbB: string } | null>(null);
  const [sparkle, setSparkle] = useState(0);

  async function loadSamplePair() {
    const fA = await makeSamplePhotoFile("portrait");
    const decA = await decodeImageFile(fA, 900);
    // Create slightly tweaked version B (compressed/shifted region) for immediate diff demo
    const mod = new Uint8ClampedArray(decA.data);
    for (let y = 140; y < 220; y++) {
      for (let x = 250; x < 390; x++) {
        const p = (y * decA.width + x) * 4;
        mod[p] = Math.min(255, mod[p] + 55);
        mod[p + 2] = Math.max(0, mod[p + 2] - 40);
      }
    }
    const urlB = rgbaToDataUrl(mod, decA.width, decA.height);
    setImgA(decA);
    setImgB({ ...decA, fileName: "sample-edited.png", data: mod, previewUrl: urlB });
  }

  function resizeToMatch(src: Uint8ClampedArray, sw: number, sh: number, tw: number, th: number): Uint8ClampedArray {
    if (sw === tw && sh === th) return src;
    const c = document.createElement("canvas");
    c.width = tw;
    c.height = th;
    const tmp = document.createElement("canvas");
    tmp.width = sw;
    tmp.height = sh;
    tmp.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(src), sw, sh), 0, 0);
    c.getContext("2d")!.drawImage(tmp, 0, 0, tw, th);
    return c.getContext("2d")!.getImageData(0, 0, tw, th).data;
  }

  async function runCompare() {
    if (!imgA || !imgB) return;
    const matchedB = resizeToMatch(imgB.data, imgB.width, imgB.height, imgA.width, imgA.height);
    const res = compareImages(imgA.data, matchedB, imgA.width, imgA.height, {
      threshold,
      mode: slug === "image-difference-highlighter" ? "highlight" : "heatmap",
    });
    setMetrics(res);
    setDiffUrl(rgbaToDataUrl(res.diffRgba, imgA.width, imgA.height));
    setDiffBlob(await rgbaToBlob(res.diffRgba, imgA.width, imgA.height, "image/png"));
    setSparkle((s) => s + 1);
    trackEvent("tool_complete", { tool: slug, file_count: 1, duration_ms: 0 });
  }

  function inspectPixel(e: React.PointerEvent<HTMLDivElement>) {
    if (!imgA || !imgB) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ry = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setPan({ x: Math.round(rx * 100), y: Math.round(ry * 100) });
    const px = Math.min(imgA.width - 1, Math.floor(rx * imgA.width));
    const py = Math.min(imgA.height - 1, Math.floor(ry * imgA.height));
    const idx = (py * imgA.width + px) * 4;
    const a = `rgb(${imgA.data[idx]}, ${imgA.data[idx + 1]}, ${imgA.data[idx + 2]})`;
    const bIdx = Math.min(imgB.data.length - 4, (Math.min(imgB.height - 1, Math.floor(ry * imgB.height)) * imgB.width + Math.min(imgB.width - 1, Math.floor(rx * imgB.width))) * 4);
    const b = `rgb(${imgB.data[bIdx]}, ${imgB.data[bIdx + 1]}, ${imgB.data[bIdx + 2]})`;
    setProbe({ x: px, y: py, rgbA: a, rgbB: b });
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div className="pf-split">
        <section className="pf-panel" aria-label="Image A">
          <div className="pf-panel-head">
            <span className="pf-badge">Image A (Baseline)</span>
            <button type="button" className="tk-btn tk-btn-ghost tk-btn-sm" onClick={loadSamplePair}>
              Load sample pair
            </button>
          </div>
          <FileDrop accept="image/*" onFiles={async (fs) => fs[0] && setImgA(await decodeImageFile(fs[0], 1100))} label="Drop baseline image A" />
          {imgA && <img src={imgA.previewUrl} alt="Image A preview" style={{ width: "100%", maxHeight: "180px", objectFit: "contain" }} />}
        </section>

        <section className="pf-strip" aria-label="Compare settings">
          <span className="pf-badge">Settings</span>
          {slug === "pixel-peeper" ? (
            <>
              <Field label={`Synced magnification: ${zoom * 100}%`}>
                <input id="pf-pp-zm" type="range" min={1} max={8} step={1} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
              </Field>
              {probe && (
                <div className="pf-num" style={{ fontSize: "0.82rem", background: "var(--tk-surface)", padding: "0.6rem", borderRadius: "10px" }}>
                  <div>Cursor: ({probe.x}, {probe.y})</div>
                  <div>A: {probe.rgbA}</div>
                  <div>B: {probe.rgbB}</div>
                </div>
              )}
              <p className="tk-muted" style={{ fontSize: "0.78rem", margin: 0 }}>
                Move pointer across either preview on the right to pan both zoomed crops synchronously.
              </p>
            </>
          ) : (
            <>
              <Field label={`Pixel diff sensitivity threshold: ${threshold}`}>
                <input id="pf-cmp-th" type="range" min={2} max={60} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
              </Field>
              <button type="button" className="tk-btn" disabled={!imgA || !imgB} onClick={runCompare}>
                Compare Both Images
              </button>
            </>
          )}
        </section>

        <section className="pf-panel" aria-label="Image B and results">
          <div className="pf-panel-head">
            <span className="pf-badge pf-badge-after">Image B (Candidate)</span>
            {diffBlob && imgA && (
              <button type="button" className="tk-btn tk-btn-sm" onClick={() => downloadBlob(diffBlob, outputNameFor(imgA.fileName, "diff", "png"))}>
                Download Diff PNG
              </button>
            )}
          </div>
          <FileDrop accept="image/*" onFiles={async (fs) => fs[0] && setImgB(await decodeImageFile(fs[0], 1100))} label="Drop comparison image B" />
          {imgB && <img src={imgB.previewUrl} alt="Image B preview" style={{ width: "100%", maxHeight: "180px", objectFit: "contain" }} />}
        </section>
      </div>

      {slug === "pixel-peeper" && imgA && imgB && (
        <div className="pf-split-two" dir="ltr">
          {[{ label: "Image A (Zoomed)", dec: imgA }, { label: "Image B (Zoomed)", dec: imgB }].map((side) => (
            <div
              key={side.label}
              onPointerMove={inspectPixel}
              style={{
                border: "1px solid var(--tk-border)",
                borderRadius: "14px",
                overflow: "hidden",
                height: "300px",
                position: "relative",
                background: "var(--tk-surface)",
                cursor: "crosshair",
              }}
            >
              <span className="pf-badge" style={{ position: "absolute", top: 8, left: 8, zIndex: 2 }}>
                {side.label} {zoom * 100}%
              </span>
              <img
                src={side.dec.previewUrl}
                alt={side.label}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "contain",
                  transformOrigin: `${pan.x}% ${pan.y}%`,
                  transform: `scale(${zoom})`,
                  imageRendering: "pixelated",
                }}
              />
            </div>
          ))}
        </div>
      )}

      {slug !== "pixel-peeper" && metrics && imgA && diffUrl && (
        <div style={{ display: "grid", gap: "1rem" }}>
          <Results
            items={[
              { label: "Visual Similarity (dHash)", value: `${metrics.similarityPct}%`, main: true },
              { label: "Structural SSIM", value: `${metrics.ssim}` },
              { label: "Changed Pixels", value: `${metrics.changedPct}% (${metrics.changedPixels.toLocaleString()})` },
              { label: "Changed Regions", value: `${metrics.boxes.length}` },
              { label: "RMS Delta", value: `${metrics.rmsDiff}` },
            ]}
          />
          <SplitWandCompare beforeUrl={imgA.previewUrl} afterUrl={diffUrl} beforeLabel="Original A" afterLabel="Difference Overlay" sparkleKey={sparkle} width={imgA.width} height={imgA.height} />
        </div>
      )}
    </div>
  );
}

export function OpticsAndPrintWorkbench({ slug }: { slug: Exclude<CompareOrOpticsSlug, "image-similarity-compare" | "pixel-peeper" | "image-difference-highlighter"> }) {
  // Print Size Chooser state
  const [pxW, setPxW] = useState(4000);
  const [pxH, setPxH] = useState(3000);
  const [printUnit, setPrintUnit] = useState<"cm" | "in">("cm");
  const [loadedName, setLoadedName] = useState("");

  // DoF state
  const [dofSensor, setDofSensor] = useState("ff");
  const [dofFocal, setDofFocal] = useState(50);
  const [dofAperture, setDofAperture] = useState(2.8);
  const [dofDistM, setDofDistM] = useState(2.5);
  const [distUnit, setDistUnit] = useState<"m" | "ft">("m");

  // Exposure Triangle state
  const [exAp, setExAp] = useState(2.8);
  const [exShut, setExShut] = useState(1 / 250);
  const [exIso, setExIso] = useState(400);
  const [exAmb, setExAmb] = useState(12);
  const expCanvasRef = useRef<HTMLCanvasElement>(null);

  // Golden Hour state
  const [lat, setLat] = useState(31.5204);
  const [lon, setLon] = useState(74.3587);
  const [dateStr, setDateStr] = useState("2026-12-06");
  const [geoErr, setGeoErr] = useState("");

  // Focal Equivalent state
  const [srcSensor, setSrcSensor] = useState("apsc-15");
  const [dstSensor, setDstSensor] = useState("ff");
  const [eqFocal, setEqFocal] = useState(35);
  const [eqAperture, setEqAperture] = useState(1.8);

  const expResult = calcExposureTriangle({ aperture: exAp, shutterSec: exShut, iso: exIso, ambientEv: exAmb });

  useEffect(() => {
    if (slug !== "exposure-triangle-simulator" || !expCanvasRef.current) return;
    const c = expCanvasRef.current;
    const w = c.width;
    const h = c.height;
    const ctx = c.getContext("2d")!;
    // Brightness multiplier based on delta stops
    const gain = Math.pow(2, expResult.sceneDeltaStops * 0.45);
    const skyR = Math.min(255, Math.round(90 * gain));
    const skyG = Math.min(255, Math.round(135 * gain));
    const skyB = Math.min(255, Math.round(210 * gain));
    ctx.fillStyle = `rgb(${skyR},${skyG},${skyB})`;
    ctx.fillRect(0, 0, w, h);

    // Bokeh backdrop circles scaled by aperture openness
    ctx.save();
    ctx.filter = `blur(${Math.min(14, expResult.bokehRadiusPx * 0.6)}px)`;
    ctx.fillStyle = `rgba(255, 181, 154, ${Math.min(0.95, 0.55 * gain)})`;
    [80, 175, 290, 410].forEach((bx, idx) => {
      ctx.beginPath();
      ctx.arc(bx, 110 + (idx % 2) * 35, 18 + expResult.bokehRadiusPx, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Moving subject horizontal motion-blur trail
    const streak = expResult.motionBlurPx;
    ctx.fillStyle = "#1F1830";
    for (let s = 0; s <= 4; s++) {
      ctx.globalAlpha = s === 0 ? 1 : 0.14;
      ctx.beginPath();
      ctx.arc(240 + (s * streak) / 4, 175, 34, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // ISO grain speckle overlay
    if (expResult.noiseGrainSigma > 3) {
      const id = ctx.getImageData(0, 0, w, h);
      const amp = expResult.noiseGrainSigma * 1.1;
      for (let i = 0; i < id.data.length; i += 4) {
        const n = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const delta = (n - 0.5) * amp;
        id.data[i] = Math.max(0, Math.min(255, id.data[i] + delta));
        id.data[i + 1] = Math.max(0, Math.min(255, id.data[i + 1] + delta));
        id.data[i + 2] = Math.max(0, Math.min(255, id.data[i + 2] + delta));
      }
      ctx.putImageData(id, 0, 0);
    }
  }, [slug, expResult]);

  if (slug === "photo-print-size-chooser") {
    const ratings = calcPrintSizeRatings(pxW, pxH);
    return (
      <div className="pf-split">
        <section className="pf-panel" aria-label="Drop photo or enter pixels">
          <span className="pf-badge">Photo Size</span>
          <FileDrop
            accept="image/*"
            onFiles={async (fs) => {
              if (!fs[0]) return;
              const dec = await decodeImageFile(fs[0], 8000);
              setPxW(dec.naturalWidth);
              setPxH(dec.naturalHeight);
              setLoadedName(`${dec.fileName} (${formatBytes(dec.originalBytes)})`);
              trackEvent("tool_complete", { tool: slug, file_count: 1, duration_ms: 0 });
            }}
            label="Drop photo to read exact pixel dimensions"
          />
          {loadedName && <div className="tk-muted pf-num" style={{ fontSize: "0.82rem" }}>{loadedName}</div>}
        </section>

        <section className="pf-strip" aria-label="Manual pixel inputs">
          <span className="pf-badge">Dimensions</span>
          <Field label="Width (px)">
            <input id="pf-pr-w" type="number" min={100} max={30000} value={pxW} onChange={(e) => setPxW(Math.max(100, Number(e.target.value) || 100))} />
          </Field>
          <Field label="Height (px)">
            <input id="pf-pr-h" type="number" min={100} max={30000} value={pxH} onChange={(e) => setPxH(Math.max(100, Number(e.target.value) || 100))} />
          </Field>
          <Field label="Display print size unit">
            <select id="pf-pr-u" value={printUnit} onChange={(e) => setPrintUnit(e.target.value as "cm" | "in")}>
              <option value="cm">Centimetres (cm)</option>
              <option value="in">Inches (in)</option>
            </select>
          </Field>
          <a href="https://imgshrink.netlify.app/photo-print-layout/" className="tk-btn tk-btn-ghost tk-btn-sm" target="_blank" rel="noopener">
            Arrange Print Sheet on Image Studio -&gt;
          </a>
        </section>

        <section className="pf-panel" aria-label="Print size ratings">
          <span className="pf-badge pf-badge-after">Print Quality Table</span>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.83rem" }}>
              <thead>
                <tr style={{ background: "var(--tk-surface-2)", textAlign: "left" }}>
                  <th style={{ padding: "0.45rem" }}>Size</th>
                  <th style={{ padding: "0.45rem" }}>DPI</th>
                  <th style={{ padding: "0.45rem" }}>Sharpness</th>
                </tr>
              </thead>
              <tbody>
                {ratings.map((r) => (
                  <tr key={r.label} style={{ borderTop: "1px solid var(--tk-border)" }}>
                    <td style={{ padding: "0.45rem" }}>
                      {printUnit === "cm" ? `${r.widthCm} x ${r.heightCm} cm` : `${r.widthIn} x ${r.heightIn} in`}{" "}
                      <span className="tk-muted">({r.label.split(" ")[0]})</span>
                    </td>
                    <td style={{ padding: "0.45rem" }} className="pf-num">{r.effectiveDpi}</td>
                    <td style={{ padding: "0.45rem", fontWeight: 600, color: r.effectiveDpi >= 240 ? "var(--tk-success)" : r.effectiveDpi < 150 ? "var(--tk-accent-2)" : "inherit" }}>
                      {r.tier}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  if (slug === "depth-of-field-calculator") {
    const meters = distUnit === "ft" ? dofDistM * 0.3048 : dofDistM;
    const res = calcDepthOfField({ sensorId: dofSensor, focalLengthMm: dofFocal, aperture: dofAperture, distanceM: meters });
    const fmtD = (m: number) =>
      m === Infinity ? "Infinity" : distUnit === "ft" ? `${(m / 0.3048).toFixed(2)} ft` : `${m.toFixed(2)} m`;
    return (
      <div style={{ display: "grid", gap: "1rem" }}>
        <div className="pf-split">
          <section className="pf-panel" aria-label="Camera and lens">
            <span className="pf-badge">Camera &amp; Lens</span>
            <Field label="Sensor format">
              <select id="pf-dof-sen" value={dofSensor} onChange={(e) => setDofSensor(e.target.value)}>
                {SENSORS.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </Field>
            <Field label={`Focal length: ${dofFocal} mm`}>
              <input id="pf-dof-f" type="range" min={12} max={400} value={dofFocal} onChange={(e) => setDofFocal(Number(e.target.value))} />
            </Field>
          </section>

          <section className="pf-strip" aria-label="Focus settings">
            <span className="pf-badge">Aperture &amp; Distance</span>
            <Field label={`Aperture: f/${dofAperture}`}>
              <select id="pf-dof-n" value={dofAperture} onChange={(e) => setDofAperture(Number(e.target.value))}>
                {[1.2, 1.4, 1.8, 2, 2.8, 4, 5.6, 8, 11, 16, 22].map((a) => (
                  <option key={a} value={a}>f/{a}</option>
                ))}
              </select>
            </Field>
            <Field label={`Focus distance (${distUnit})`}>
              <input id="pf-dof-d" type="number" min={0.3} step={0.1} value={dofDistM} onChange={(e) => setDofDistM(Math.max(0.3, Number(e.target.value) || 1))} />
            </Field>
            <Field label="Distance unit">
              <select id="pf-dof-u" value={distUnit} onChange={(e) => setDistUnit(e.target.value as "m" | "ft")}>
                <option value="m">Metres (m)</option>
                <option value="ft">Feet (ft)</option>
              </select>
            </Field>
          </section>

          <section className="pf-panel" aria-label="Depth of field output">
            <span className="pf-badge pf-badge-after">Sharp Focus Zone</span>
            <Results
              items={[
                { label: "Total Depth of Field", value: fmtD(res.totalDofM), main: true },
                { label: "Near Sharp Limit", value: fmtD(res.nearLimitM) },
                { label: "Far Sharp Limit", value: fmtD(res.farLimitM) },
                { label: "Hyperfocal Distance", value: fmtD(res.hyperfocalM) },
                { label: "Distribution (Front / Behind)", value: `${res.inFrontPct}% / ${res.behindPct}%` },
              ]}
            />
          </section>
        </div>
      </div>
    );
  }

  if (slug === "exposure-triangle-simulator") {
    return (
      <div className="pf-split">
        <section className="pf-panel" aria-label="Scene brightness">
          <span className="pf-badge">Lighting Scene</span>
          <Field label="Ambient lighting EV">
            <select id="pf-ex-amb" value={exAmb} onChange={(e) => setExAmb(Number(e.target.value))}>
              <option value={15}>Bright Direct Sunlight (EV 15)</option>
              <option value={12}>Overcast Daylight (EV 12)</option>
              <option value={9}>Golden Hour / Shade (EV 9)</option>
              <option value={6}>Bright Indoor Room (EV 6)</option>
              <option value={3}>Dim Night Street (EV 3)</option>
            </select>
          </Field>
          <Results
            items={[
              { label: "Exposure Meter", value: expResult.meterLabel, main: true },
              { label: "Camera EV (at ISO 100)", value: `${expResult.ev100}` },
              { label: "Bokeh blur radius", value: `${expResult.bokehRadiusPx} px` },
              { label: "Motion streak", value: `${expResult.motionBlurPx} px` },
            ]}
          />
        </section>

        <section className="pf-strip" aria-label="Triangle controls">
          <span className="pf-badge">Triangle</span>
          <Field label={`Aperture: f/${exAp}`}>
            <select id="pf-ex-ap" value={exAp} onChange={(e) => setExAp(Number(e.target.value))}>
              {[1.4, 2, 2.8, 4, 5.6, 8, 11, 16].map((a) => (
                <option key={a} value={a}>f/{a}</option>
              ))}
            </select>
          </Field>
          <Field label="Shutter speed">
            <select id="pf-ex-sh" value={exShut} onChange={(e) => setExShut(Number(e.target.value))}>
              <option value={1 / 2000}>1/2000 s (Freeze action)</option>
              <option value={1 / 500}>1/500 s</option>
              <option value={1 / 125}>1/125 s</option>
              <option value={1 / 30}>1/30 s</option>
              <option value={1 / 8}>1/8 s (Motion blur)</option>
              <option value={1 / 2}>1/2 s (Strong streak)</option>
            </select>
          </Field>
          <Field label={`ISO sensitivity: ${exIso}`}>
            <select id="pf-ex-iso" value={exIso} onChange={(e) => setExIso(Number(e.target.value))}>
              {[100, 200, 400, 800, 1600, 3200, 6400].map((v) => (
                <option key={v} value={v}>ISO {v}</option>
              ))}
            </select>
          </Field>
        </section>

        <section className="pf-panel" aria-label="Simulated camera preview">
          <span className="pf-badge pf-badge-after">Live Simulation</span>
          <canvas
            ref={expCanvasRef}
            width={480}
            height={300}
            style={{ width: "100%", height: "auto", borderRadius: "12px", border: "1px solid var(--tk-border)" }}
          />
          <p className="tk-muted" style={{ fontSize: "0.8rem", margin: 0 }}>
            Aperture softens background peach highlights, slower shutter elongates motion ghosting, and high ISO introduces grain.
          </p>
        </section>
      </div>
    );
  }

  if (slug === "golden-hour-calculator") {
    const [y, m, d] = dateStr.split("-").map((n) => Number(n) || 2026);
    const solar = calcSolarTimes({ lat, lon, year: y || 2026, month: m || 12, day: d || 6 });
    const fmtLocal = (utcMin: number | null) => {
      if (utcMin === null) return "N/A at this latitude/date";
      const dt = new Date(Date.UTC(y || 2026, (m || 12) - 1, d || 6, 0, Math.round(utcMin)));
      return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(dt);
    };

    return (
      <div className="pf-split">
        <section className="pf-panel" aria-label="Location and date">
          <span className="pf-badge">Coordinates</span>
          <Field label="Latitude (-89.8 to 89.8)">
            <input id="pf-gh-lat" type="number" step={0.01} min={-89.8} max={89.8} value={lat} onChange={(e) => setLat(Number(e.target.value))} />
          </Field>
          <Field label="Longitude (-180 to 180)">
            <input id="pf-gh-lon" type="number" step={0.01} min={-180} max={180} value={lon} onChange={(e) => setLon(Number(e.target.value))} />
          </Field>
          <button
            type="button"
            className="tk-btn tk-btn-ghost tk-btn-sm"
            onClick={() => {
              setGeoErr("");
              if (!navigator.geolocation) {
                setGeoErr("Browser geolocation unavailable.");
                return;
              }
              navigator.geolocation.getCurrentPosition(
                (pos) => {
                  setLat(Number(pos.coords.latitude.toFixed(4)));
                  setLon(Number(pos.coords.longitude.toFixed(4)));
                  trackEvent("tool_complete", { tool: slug, file_count: 1, duration_ms: 0 });
                },
                () => setGeoErr("Location permission declined. Enter latitude/longitude manually."),
              );
            }}
          >
            Use current GPS coordinates (never stored)
          </button>
          {geoErr && <p className="tk-muted" style={{ fontSize: "0.8rem", margin: 0 }}>{geoErr}</p>}
        </section>

        <section className="pf-strip" aria-label="Shoot date">
          <span className="pf-badge">Date</span>
          <Field label="Shoot date">
            <input id="pf-gh-dt" type="date" value={dateStr} onChange={(e) => setDateStr(e.target.value)} />
          </Field>
          <p className="tk-muted" style={{ fontSize: "0.8rem", margin: 0 }}>
            Times display in your device&apos;s current local timezone via browser Intl formatting.
          </p>
        </section>

        <section className="pf-panel" aria-label="Solar light windows">
          <span className="pf-badge pf-badge-after">Light Windows</span>
          <Results
            items={[
              { label: "Morning Blue Hour starts", value: fmtLocal(solar.blueMorningStartUtcMin) },
              { label: "Sunrise", value: fmtLocal(solar.sunriseUtcMin), main: true },
              { label: "Morning Golden Hour ends", value: fmtLocal(solar.goldenMorningEndUtcMin) },
              { label: "Solar Noon", value: `${fmtLocal(solar.solarNoonUtcMin)} (${solar.maxElevationDeg} deg)` },
              { label: "Evening Golden Hour starts", value: fmtLocal(solar.goldenEveningStartUtcMin), main: true },
              { label: "Sunset", value: fmtLocal(solar.sunsetUtcMin) },
              { label: "Evening Blue Hour ends", value: fmtLocal(solar.blueEveningEndUtcMin) },
            ]}
          />
        </section>
      </div>
    );
  }

  // Focal Length Equivalent
  const focalRes = calcFocalEquivalent({
    sourceSensorId: srcSensor,
    targetSensorId: dstSensor,
    focalMm: eqFocal,
    aperture: eqAperture,
  });

  return (
    <div className="pf-split">
      <section className="pf-panel" aria-label="Source lens">
        <span className="pf-badge">Source Camera &amp; Lens</span>
        <Field label="Camera sensor">
          <select id="pf-fe-src" value={srcSensor} onChange={(e) => setSrcSensor(e.target.value)}>
            {SENSORS.map((s) => (
              <option key={s.id} value={s.id}>{s.label} ({s.cropFactor}x)</option>
            ))}
          </select>
        </Field>
        <Field label="Marked lens focal length (mm)">
          <input id="pf-fe-fl" type="number" min={1} max={1200} value={eqFocal} onChange={(e) => setEqFocal(Math.max(1, Number(e.target.value) || 35))} />
        </Field>
        <Field label="Lens max aperture (f/)">
          <input id="pf-fe-ap" type="number" min={0.9} max={22} step={0.1} value={eqAperture} onChange={(e) => setEqAperture(Math.max(0.9, Number(e.target.value) || 2))} />
        </Field>
      </section>

      <section className="pf-strip" aria-label="Target camera body">
        <span className="pf-badge">Compare Against</span>
        <Field label="Target sensor">
          <select id="pf-fe-dst" value={dstSensor} onChange={(e) => setDstSensor(e.target.value)}>
            {SENSORS.map((s) => (
              <option key={s.id} value={s.id}>{s.label} ({s.cropFactor}x)</option>
            ))}
          </select>
        </Field>
        <button
          type="button"
          className="tk-btn tk-btn-ghost tk-btn-sm"
          onClick={() => {
            setSrcSensor(dstSensor);
            setDstSensor(srcSensor);
          }}
        >
          Swap Source &lt;-&gt; Target
        </button>
      </section>

      <section className="pf-panel" aria-label="Equivalent focal result">
        <span className="pf-badge pf-badge-after">Equivalent Framing &amp; AoV</span>
        <Results
          items={[
            { label: "Equivalent Focal Length on Target", value: `${focalRes.targetFocalMm} mm`, main: true },
            { label: "Equivalent Depth-of-Field Aperture", value: `f/${focalRes.targetAperture}` },
            { label: "35mm Full Frame Equivalent", value: `${focalRes.eq35FocalMm} mm` },
            { label: "Diagonal / Horizontal AoV", value: `${focalRes.diagAovDeg} deg / ${focalRes.horizAovDeg} deg` },
          ]}
        />
      </section>
    </div>
  );
}
