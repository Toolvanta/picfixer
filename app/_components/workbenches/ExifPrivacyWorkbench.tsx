"use client";

import { useState } from "react";
import { formatBytes, trackEvent } from "#shared/core";
import { Field, FileDrop, useLocalState } from "#shared/ui";
import { downloadBatchZip, downloadBlob, outputNameFor } from "../../../lib/browserCanvas";
import {
  type EditableExifFields,
  type ParsedMetadata,
  detectImageFormat,
  parseDateFromFilename,
  parseImageMetadata,
  shiftExifDateString,
  stripJpegMetadata,
  stripPngMetadata,
  writeJpegExifFields,
} from "../../../lib/exif/exifEngine";

export type ExifToolSlug =
  | "exif-viewer-remover"
  | "remove-gps-from-photos"
  | "image-metadata-editor"
  | "photo-date-fixer";

type ItemEntry = {
  id: string;
  file: File;
  bytes: Uint8Array;
  meta: ParsedMetadata;
  previewUrl: string;
  cleanedBytes?: Uint8Array;
  cleanedMeta?: ParsedMetadata;
  statusNote?: string;
};

export function ExifPrivacyWorkbench({ slug }: { slug: ExifToolSlug }) {
  const [items, setItems] = useState<ItemEntry[]>([]);
  const [activeId, setActiveId] = useState<string>("");
  const [stripMode, setStripMode] = useLocalState<"all" | "gps-only">(
    "picfixer:exif:settings",
    slug === "remove-gps-from-photos" ? "gps-only" : "all",
  );
  const [keepIcc, setKeepIcc] = useState(true);
  const [fields, setFields] = useState<EditableExifFields>({
    dateTimeOriginal: "",
    artist: "",
    copyright: "",
    make: "",
    model: "",
    imageDescription: "",
  });
  const [dateMode, setDateMode] = useState<"filename" | "shift" | "set">("filename");
  const [shiftHours, setShiftHours] = useState(0);
  const [shiftDays, setShiftDays] = useState(0);
  const [fixedDate, setFixedDate] = useState("2026:12:06 12:00:00");
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const active = items.find((i) => i.id === activeId) ?? items[0];

  async function handleFiles(files: File[]) {
    setErrorMsg("");
    const loaded: ItemEntry[] = [];
    for (const file of files) {
      const buf = new Uint8Array(await file.arrayBuffer());
      const meta = parseImageMetadata(buf);
      const previewUrl = URL.createObjectURL(file);
      loaded.push({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 7)}`,
        file,
        bytes: buf,
        meta,
        previewUrl,
      });
    }
    setItems(loaded);
    if (loaded[0]) {
      setActiveId(loaded[0].id);
      const e = loaded[0].meta.editable;
      setFields({
        dateTimeOriginal: e.dateTimeOriginal ?? "",
        artist: e.artist ?? "",
        copyright: e.copyright ?? "",
        make: e.make ?? "",
        model: e.model ?? "",
        imageDescription: e.imageDescription ?? "",
      });
      setStatusMsg(`Loaded ${loaded.length} image(s) locally. Inspect tags on the right.`);
    }
  }

  function buildSampleJpegWithExif(): File {
    // Minimal 1x1 JPEG wrapped cleanly on demand or canvas JPEG + injected APP1 Exif
    const c = document.createElement("canvas");
    c.width = 480;
    c.height = 320;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#312456";
    ctx.fillRect(0, 0, 480, 320);
    ctx.fillStyle = "#FFB59A";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("Sample EXIF JPEG", 120, 165);
    const dataUrl = c.toDataURL("image/jpeg", 0.9);
    const bin = atob(dataUrl.split(",")[1]);
    const raw = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) raw[i] = bin.charCodeAt(i);
    const withExif = writeJpegExifFields(raw, {
      make: "DemoPhone",
      model: "PixelSample X",
      artist: "Sample Photographer",
      copyright: "Example 2026",
      dateTimeOriginal: "2026:12:05 14:22:10",
      imageDescription: "Sample JPEG for local EXIF inspection",
    });
    const outArr = new Uint8Array(withExif.byteLength);
    outArr.set(withExif);
    return new File([outArr.buffer], "IMG_20261205_142210.jpg", { type: "image/jpeg" });
  }

  function processAll() {
    if (!items.length) return;
    setErrorMsg("");
    const updated = items.map((entry) => {
      const fmt = detectImageFormat(entry.bytes);
      let cleanedBytes = entry.bytes;
      let statusNote = "";

      if (slug === "exif-viewer-remover" || slug === "remove-gps-from-photos") {
        if (fmt === "jpeg") {
          cleanedBytes = stripJpegMetadata(entry.bytes, { mode: stripMode, keepIcc });
          statusNote = stripMode === "gps-only" ? "GPS tags scrubbed losslessly" : "All EXIF/XMP/IPTC stripped losslessly";
        } else if (fmt === "png") {
          cleanedBytes = stripPngMetadata(entry.bytes);
          statusNote = "PNG text & EXIF chunks stripped losslessly";
        } else {
          statusNote = "Non-JPEG/PNG: re-export via canvas to drop headers";
        }
      } else if (slug === "image-metadata-editor") {
        if (fmt !== "jpeg") {
          statusNote = "Direct header editing supports JPEG. Convert PNG/WebP to JPG in Image Studio first.";
        } else {
          cleanedBytes = writeJpegExifFields(entry.bytes, fields);
          statusNote = "Updated EXIF tags losslessly (pixels untouched)";
        }
      } else if (slug === "photo-date-fixer") {
        if (fmt !== "jpeg") {
          statusNote = "Timestamp injection requires JPEG files.";
        } else {
          let newDate = entry.meta.editable.dateTimeOriginal || "";
          if (dateMode === "filename") {
            newDate = parseDateFromFilename(entry.file.name) ?? newDate ?? fixedDate;
          } else if (dateMode === "shift") {
            const mins = shiftDays * 1440 + shiftHours * 60;
            const base = entry.meta.editable.dateTimeOriginal || fixedDate;
            newDate = shiftExifDateString(base, mins) ?? base;
          } else {
            newDate = fixedDate;
          }
          cleanedBytes = writeJpegExifFields(entry.bytes, {
            ...entry.meta.editable,
            dateTimeOriginal: newDate,
          });
          statusNote = `Timestamp set to ${newDate}`;
        }
      }

      return {
        ...entry,
        cleanedBytes,
        cleanedMeta: parseImageMetadata(cleanedBytes),
        statusNote,
      };
    });

    setItems(updated);
    setStatusMsg(`Processed ${updated.length} image(s) cleanly in your browser.`);
    trackEvent("tool_complete", { tool: slug, file_count: 1, duration_ms: 0 });
  }

  async function downloadOne(entry: ItemEntry) {
    const data = entry.cleanedBytes ?? entry.bytes;
    const ext = entry.meta.format === "png" ? "png" : entry.meta.format === "webp" ? "webp" : "jpg";
    const arr = new Uint8Array(data.byteLength);
    arr.set(data);
    const blob = new Blob([arr.buffer], { type: entry.file.type || "image/jpeg" });
    downloadBlob(blob, outputNameFor(entry.file.name, slug === "image-metadata-editor" ? "edited" : "clean", ext));
  }

  async function downloadAllZip() {
    const list = items.map((entry) => {
      const data = entry.cleanedBytes ?? entry.bytes;
      const ext = entry.meta.format === "png" ? "png" : "jpg";
      const arr = new Uint8Array(data.byteLength);
      arr.set(data);
      return {
        name: outputNameFor(entry.file.name, "clean", ext),
        blob: new Blob([arr.buffer], { type: entry.file.type || "image/jpeg" }),
      };
    });
    await downloadBatchZip(list, `${slug}-batch.zip`);
  }

  return (
    <div style={{ display: "grid", gap: "1rem" }}>
      <div className="pf-split">
        {/* Left: Input panel */}
        <section className="pf-panel" aria-label="Input photos">
          <div className="pf-panel-head">
            <span className="pf-badge">Input</span>
            <button
              type="button"
              className="tk-btn tk-btn-ghost tk-btn-sm"
              onClick={() => handleFiles([buildSampleJpegWithExif()])}
            >
              Try sample JPEG
            </button>
          </div>
          <FileDrop accept="image/jpeg,image/png,image/webp" multiple onFiles={handleFiles} label="Drop JPG, PNG or WebP files (or Ctrl+V)" />
          <p className="tk-muted" style={{ fontSize: "0.8125rem", margin: 0 }}>
            Your files stay on this device. Header edits happen directly on file bytes without re-encoding image pixels.
          </p>
          {items.length > 0 && (
            <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.4rem" }}>
              {items.map((it) => (
                <li key={it.id}>
                  <button
                    type="button"
                    className={`tk-btn tk-btn-sm ${active?.id === it.id ? "" : "tk-btn-ghost"}`}
                    style={{ width: "100%", justifyContent: "space-between" }}
                    onClick={() => setActiveId(it.id)}
                  >
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{it.file.name}</span>
                    <span className="pf-num">{formatBytes(it.file.size)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Center strip: Settings & Action */}
        <section className="pf-strip" aria-label="Metadata controls">
          <span className="pf-badge">Settings</span>

          {(slug === "exif-viewer-remover" || slug === "remove-gps-from-photos") && (
            <>
              <Field label="Cleanup preset">
                <select
                  id="pf-strip-mode"
                  value={stripMode}
                  onChange={(e) => setStripMode(e.target.value as "all" | "gps-only")}
                >
                  <option value="all">Strip all metadata (EXIF, XMP, IPTC, GPS)</option>
                  <option value="gps-only">Strip GPS location only (keep camera & date)</option>
                </select>
              </Field>
              <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.875rem" }}>
                <input type="checkbox" checked={keepIcc} onChange={(e) => setKeepIcc(e.target.checked)} />
                Keep ICC colour profile
              </label>
            </>
          )}

          {slug === "image-metadata-editor" && (
            <div style={{ display: "grid", gap: "0.55rem" }}>
              <Field label="Date Taken (YYYY:MM:DD HH:MM:SS)">
                <input
                  id="pf-exif-date"
                  type="text"
                  value={fields.dateTimeOriginal ?? ""}
                  onChange={(e) => setFields((f) => ({ ...f, dateTimeOriginal: e.target.value }))}
                  placeholder="2026:12:06 14:30:00"
                />
              </Field>
              <Field label="Photographer / Artist">
                <input
                  id="pf-exif-artist"
                  type="text"
                  value={fields.artist ?? ""}
                  onChange={(e) => setFields((f) => ({ ...f, artist: e.target.value }))}
                />
              </Field>
              <Field label="Copyright">
                <input
                  id="pf-exif-copy"
                  type="text"
                  value={fields.copyright ?? ""}
                  onChange={(e) => setFields((f) => ({ ...f, copyright: e.target.value }))}
                />
              </Field>
              <Field label="Camera Make">
                <input
                  id="pf-exif-make"
                  type="text"
                  value={fields.make ?? ""}
                  onChange={(e) => setFields((f) => ({ ...f, make: e.target.value }))}
                />
              </Field>
              <Field label="Camera Model">
                <input
                  id="pf-exif-model"
                  type="text"
                  value={fields.model ?? ""}
                  onChange={(e) => setFields((f) => ({ ...f, model: e.target.value }))}
                />
              </Field>
            </div>
          )}

          {slug === "photo-date-fixer" && (
            <div style={{ display: "grid", gap: "0.65rem" }}>
              <Field label="Timestamp source">
                <select
                  id="pf-date-mode"
                  value={dateMode}
                  onChange={(e) => setDateMode(e.target.value as "filename" | "shift" | "set")}
                >
                  <option value="filename">Read date from filename (IMG_20240312...)</option>
                  <option value="shift">Shift existing EXIF date by hours/days</option>
                  <option value="set">Apply one fixed date to entire batch</option>
                </select>
              </Field>
              {dateMode === "shift" && (
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  <Field label="Days (+/-)">
                    <input id="pf-shift-days" type="number" value={shiftDays} onChange={(e) => setShiftDays(Number(e.target.value) || 0)} />
                  </Field>
                  <Field label="Hours (+/-)">
                    <input id="pf-shift-hours" type="number" value={shiftHours} onChange={(e) => setShiftHours(Number(e.target.value) || 0)} />
                  </Field>
                </div>
              )}
              <Field label="Fallback / fixed date">
                <input id="pf-fixed-date" type="text" value={fixedDate} onChange={(e) => setFixedDate(e.target.value)} />
              </Field>
            </div>
          )}

          <button type="button" className="tk-btn" disabled={!items.length} onClick={processAll}>
            {slug === "image-metadata-editor"
              ? "Write EXIF Tags"
              : slug === "photo-date-fixer"
                ? "Fix Batch Dates"
                : stripMode === "gps-only"
                  ? "Strip GPS Location"
                  : "Remove Metadata"}
          </button>

          {items.some((i) => i.cleanedBytes) && items.length > 1 && (
            <button type="button" className="tk-btn tk-btn-ghost" onClick={downloadAllZip}>
              Download all ({items.length}) ZIP
            </button>
          )}
        </section>

        {/* Right: Output / Tag Table */}
        <section className="pf-panel" aria-label="Metadata inspection result">
          <div className="pf-panel-head">
            <span className="pf-badge pf-badge-after">After / Tags</span>
            {active?.cleanedBytes && (
              <button type="button" className="tk-btn tk-btn-sm" onClick={() => downloadOne(active)}>
                Download clean file
              </button>
            )}
          </div>

          {!active ? (
            <p className="tk-muted" style={{ fontSize: "0.9rem" }}>
              Drop a photo on the left or click &quot;Try sample JPEG&quot; to inspect embedded GPS coordinates, camera serials and timestamps.
            </p>
          ) : (
            <div style={{ display: "grid", gap: "0.75rem" }}>
              <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
                <img
                  src={active.previewUrl}
                  alt={active.file.name}
                  style={{ width: "68px", height: "68px", objectFit: "cover", borderRadius: "10px", border: "1px solid var(--tk-border)" }}
                />
                <div style={{ fontSize: "0.85rem" }} className="pf-num">
                  <div>
                    <strong>Before:</strong> {formatBytes(active.bytes.length)} ({active.meta.tags.length} tags found)
                  </div>
                  {active.cleanedBytes && active.cleanedMeta && (
                    <div style={{ color: "var(--tk-accent-2)", fontWeight: 600 }}>
                      After: {formatBytes(active.cleanedBytes.length)} ({active.cleanedMeta.tags.length} tags remaining)
                    </div>
                  )}
                  {active.statusNote && <div className="tk-muted">{active.statusNote}</div>}
                </div>
              </div>

              {active.meta.gpsCoords && (
                <div
                  style={{
                    padding: "0.65rem 0.8rem",
                    borderRadius: "10px",
                    background: "color-mix(in srgb, #B4482C 12%, var(--tk-surface))",
                    fontSize: "0.85rem",
                  }}
                >
                  <strong>GPS coordinates detected (map-free privacy list):</strong>{" "}
                  <span className="pf-num">
                    {active.meta.gpsCoords.lat}, {active.meta.gpsCoords.lon}
                  </span>
                </div>
              )}

              <div style={{ maxHeight: "290px", overflow: "auto", border: "1px solid var(--tk-border)", borderRadius: "10px" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.82rem" }}>
                  <thead>
                    <tr style={{ textAlign: "left", background: "var(--tk-surface-2)" }}>
                      <th style={{ padding: "0.45rem 0.6rem" }}>Tag</th>
                      <th style={{ padding: "0.45rem 0.6rem" }}>Before</th>
                      {active.cleanedMeta && <th style={{ padding: "0.45rem 0.6rem" }}>After</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {(active.meta.tags.length ? active.meta.tags : [{ group: "Other" as const, key: "Status", value: "No EXIF/IPTC/XMP tags present", sensitive: "none" as const }]).map((t, idx) => {
                      const afterTag = active.cleanedMeta?.tags.find((c) => c.key === t.key);
                      return (
                        <tr key={`${t.key}-${idx}`} style={{ borderTop: "1px solid var(--tk-border)" }}>
                          <td style={{ padding: "0.4rem 0.6rem", fontWeight: 600 }}>
                            {t.key}{" "}
                            {t.sensitive === "high" && (
                              <span style={{ color: "var(--tk-accent-2)", fontSize: "0.72rem" }}>[Sensitive]</span>
                            )}
                          </td>
                          <td style={{ padding: "0.4rem 0.6rem", wordBreak: "break-word" }} className="pf-num">
                            {t.value}
                          </td>
                          {active.cleanedMeta && (
                            <td style={{ padding: "0.4rem 0.6rem", color: "var(--tk-muted)" }} className="pf-num">
                              {afterTag ? afterTag.value : "Removed"}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>
      </div>

      {statusMsg && (
        <p role="status" aria-live="polite" style={{ margin: 0, fontSize: "0.875rem", color: "var(--tk-accent-2)", fontWeight: 600 }}>
          {statusMsg}
        </p>
      )}
      {errorMsg && (
        <p role="alert" style={{ margin: 0, fontSize: "0.875rem", color: "var(--tk-danger)" }}>
          {errorMsg}
        </p>
      )}
    </div>
  );
}
