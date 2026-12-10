"use client";

import { replaceExtension, uniqueNames, zipBlobs } from "#shared/core";

export type DecodedImage = {
  fileName: string;
  originalBytes: number;
  width: number;
  height: number;
  naturalWidth: number;
  naturalHeight: number;
  data: Uint8ClampedArray;
  previewUrl: string;
};

/** Decode any browser-supported image File into capped RGBA buffers for fast mobile/desktop processing. */
export async function decodeImageFile(file: File, maxSide = 1600): Promise<DecodedImage> {
  const url = URL.createObjectURL(file);
  try {
    let source: CanvasImageSource;
    let natW = 0;
    let natH = 0;

    if (typeof createImageBitmap === "function") {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => createImageBitmap(file));
      source = bmp;
      natW = bmp.width;
      natH = bmp.height;
    } else {
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error("Could not read this image format. Try JPG, PNG or WebP."));
        el.src = url;
      });
      source = img;
      natW = img.naturalWidth;
      natH = img.naturalHeight;
    }

    const scale = Math.min(1, maxSide / Math.max(1, natW, natH));
    const width = Math.max(1, Math.round(natW * scale));
    const height = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw new Error("Canvas 2D context is not available in this browser.");
    ctx.drawImage(source, 0, 0, width, height);
    if ("close" in source && typeof source.close === "function") source.close();

    const imgData = ctx.getImageData(0, 0, width, height);
    return {
      fileName: file.name,
      originalBytes: file.size,
      width,
      height,
      naturalWidth: natW,
      naturalHeight: natH,
      data: imgData.data,
      previewUrl: canvas.toDataURL("image/png"),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function rgbaToDataUrl(rgba: Uint8ClampedArray, width: number, height: number): string {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const copy = new Uint8ClampedArray(rgba);
  ctx.putImageData(new ImageData(copy, width, height), 0, 0);
  return canvas.toDataURL("image/png");
}

export async function rgbaToBlob(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  mime: "image/png" | "image/jpeg" | "image/webp" = "image/png",
  quality = 0.92,
  flattenBg?: string,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  if (mime === "image/jpeg" || flattenBg) {
    ctx.fillStyle = flattenBg ?? "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }

  const tmp = document.createElement("canvas");
  tmp.width = width;
  tmp.height = height;
  const tctx = tmp.getContext("2d")!;
  tctx.putImageData(new ImageData(new Uint8ClampedArray(rgba), width, height), 0, 0);
  ctx.drawImage(tmp, 0, 0);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Browser failed to encode the output image."))),
      mime,
      mime === "image/png" ? undefined : quality,
    );
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function downloadBatchZip(items: { name: string; blob: Blob }[], zipName: string) {
  const safeNames = uniqueNames(items.map((i) => i.name));
  const archive = await zipBlobs(items.map((item, idx) => ({ name: safeNames[idx], blob: item.blob })));
  downloadBlob(archive, zipName);
}

export function outputNameFor(originalName: string, suffix: string, ext: string): string {
  const withExt = replaceExtension(originalName, ext);
  const dot = withExt.lastIndexOf(".");
  return dot > 0 ? `${withExt.slice(0, dot)}-${suffix}${withExt.slice(dot)}` : `${withExt}-${suffix}`;
}

/** Generate a crisp studio-lit geometric portrait/still-life sample File for instant one-click testing. */
export async function makeSamplePhotoFile(kind: "portrait" | "document" | "landscape" = "portrait"): Promise<File> {
  const w = 640;
  const h = 480;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  if (kind === "document") {
    ctx.fillStyle = "#F7F5FC";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(48, 36, 544, 408);
    ctx.strokeStyle = "#8B5CF6";
    ctx.lineWidth = 3;
    ctx.strokeRect(48, 36, 544, 408);
    ctx.fillStyle = "#1F1830";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("Sample Payment Receipt", 84, 96);
    ctx.font = "18px monospace";
    ctx.fillText("Account: 4532 8810 9902 1408", 84, 152);
    ctx.fillText("Email:   sara.khan@example.com", 84, 196);
    ctx.fillText("Phone:   +92 301 555 0198", 84, 240);
    ctx.fillText("CNIC:    35202-1234567-1", 84, 284);
    ctx.fillStyle = "#675E73";
    ctx.fillText("Total Paid: $48.00 (Approved)", 84, 356);
  } else {
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, kind === "landscape" ? "#1E295E" : "#3E2A6E");
    grad.addColorStop(0.55, kind === "landscape" ? "#E88D67" : "#D49CE8");
    grad.addColorStop(1, "#FFB59A");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    if (kind === "landscape") {
      ctx.fillStyle = "#FFF3C4";
      ctx.beginPath();
      ctx.arc(460, 140, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2A2044";
      ctx.beginPath();
      ctx.moveTo(0, 380);
      ctx.lineTo(180, 220);
      ctx.lineTo(350, 340);
      ctx.lineTo(520, 195);
      ctx.lineTo(w, 330);
      ctx.lineTo(w, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
    } else {
      // Backdrop halo & shoulders silhouette for segmentation / sketch / pixel / colouring demos
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      ctx.beginPath();
      ctx.arc(320, 210, 165, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#312456";
      ctx.beginPath();
      ctx.ellipse(320, 460, 155, 130, 0, Math.PI, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#F5B89E";
      ctx.beginPath();
      ctx.arc(320, 195, 78, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22183A";
      ctx.beginPath();
      ctx.arc(320, 168, 82, Math.PI, Math.PI * 2);
      ctx.fill();
    }
  }

  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
  return new File([blob], `sample-${kind}.png`, { type: "image/png" });
}
