/**
 * Irreversible image redaction (solid black default, mosaic pixelate, multi-pass blur)
 * plus regex sensitive-data detectors (emails, phones, cards, CNIC, Aadhaar).
 */

export type RedactMode = "solid" | "pixelate" | "blur";

export type RedactBox = {
  kind: "rect";
  x: number;
  y: number;
  w: number;
  h: number;
  mode: RedactMode;
  strength: number;
  color?: [number, number, number];
};

export type RedactStroke = {
  kind: "stroke";
  points: { x: number; y: number }[];
  radius: number;
  mode: RedactMode;
  strength: number;
  color?: [number, number, number];
};

export type RedactRegion = RedactBox | RedactStroke;

export type SensitiveMatch = {
  type: "email" | "phone" | "card" | "cnic" | "aadhaar";
  label: string;
  match: string;
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function fillPixelateBlock(out: Uint8ClampedArray, w: number, h: number, mask: Uint8Array, blockSize: number) {
  const bs = Math.max(4, Math.round(blockSize));
  for (let by = 0; by < h; by += bs) {
    for (let bx = 0; bx < w; bx += bs) {
      let hasHit = false;
      let r = 0, g = 0, b = 0, cnt = 0;
      const yEnd = Math.min(h, by + bs);
      const xEnd = Math.min(w, bx + bs);
      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const idx = y * w + x;
          if (mask[idx]) hasHit = true;
          const p = idx * 4;
          r += out[p];
          g += out[p + 1];
          b += out[p + 2];
          cnt++;
        }
      }
      if (!hasHit || cnt === 0) continue;
      const mr = Math.round(r / cnt);
      const mg = Math.round(g / cnt);
      const mb = Math.round(b / cnt);
      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const idx = y * w + x;
          if (!mask[idx]) continue;
          const p = idx * 4;
          out[p] = mr;
          out[p + 1] = mg;
          out[p + 2] = mb;
        }
      }
    }
  }
}

function fillHeavyBlur(out: Uint8ClampedArray, w: number, h: number, mask: Uint8Array, radius: number) {
  const rad = clamp(Math.round(radius), 2, 36);
  const src = new Uint8ClampedArray(out);
  const tmp = new Uint8ClampedArray(out);

  // Two-pass box blur only writing masked pixels so unmasked crisp text stays untouched.
  for (let pass = 0; pass < 2; pass++) {
    const readBuf = pass === 0 ? src : out;
    // Horizontal
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        let r = 0, g = 0, b = 0, cnt = 0;
        const x0 = Math.max(0, x - rad);
        const x1 = Math.min(w - 1, x + rad);
        for (let xx = x0; xx <= x1; xx++) {
          const p = (y * w + xx) * 4;
          r += readBuf[p];
          g += readBuf[p + 1];
          b += readBuf[p + 2];
          cnt++;
        }
        const p = (y * w + x) * 4;
        tmp[p] = Math.round(r / cnt);
        tmp[p + 1] = Math.round(g / cnt);
        tmp[p + 2] = Math.round(b / cnt);
      }
    }
    // Vertical
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        let r = 0, g = 0, b = 0, cnt = 0;
        const y0 = Math.max(0, y - rad);
        const y1 = Math.min(h - 1, y + rad);
        for (let yy = y0; yy <= y1; yy++) {
          const p = (yy * w + x) * 4;
          r += tmp[p];
          g += tmp[p + 1];
          b += tmp[p + 2];
          cnt++;
        }
        const p = (y * w + x) * 4;
        out[p] = Math.round(r / cnt);
        out[p + 1] = Math.round(g / cnt);
        out[p + 2] = Math.round(b / cnt);
      }
    }
  }
}

export function applyRedactionRegions(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  regions: RedactRegion[],
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  for (const reg of regions) {
    const mask = new Uint8Array(width * height);
    if (reg.kind === "rect") {
      const x0 = clamp(Math.floor(Math.min(reg.x, reg.x + reg.w)), 0, width);
      const x1 = clamp(Math.ceil(Math.max(reg.x, reg.x + reg.w)), 0, width);
      const y0 = clamp(Math.floor(Math.min(reg.y, reg.y + reg.h)), 0, height);
      const y1 = clamp(Math.ceil(Math.max(reg.y, reg.y + reg.h)), 0, height);
      for (let y = y0; y < y1; y++) {
        mask.fill(1, y * width + x0, y * width + x1);
      }
    } else {
      const r2 = reg.radius * reg.radius;
      for (const pt of reg.points) {
        const x0 = clamp(Math.floor(pt.x - reg.radius), 0, width - 1);
        const x1 = clamp(Math.ceil(pt.x + reg.radius), 0, width - 1);
        const y0 = clamp(Math.floor(pt.y - reg.radius), 0, height - 1);
        const y1 = clamp(Math.ceil(pt.y + reg.radius), 0, height - 1);
        for (let y = y0; y <= y1; y++) {
          for (let x = x0; x <= x1; x++) {
            const dx = x - pt.x;
            const dy = y - pt.y;
            if (dx * dx + dy * dy <= r2) mask[y * width + x] = 1;
          }
        }
      }
    }

    if (reg.mode === "solid") {
      const [cr, cg, cb] = reg.color ?? [0, 0, 0];
      for (let i = 0; i < mask.length; i++) {
        if (!mask[i]) continue;
        const p = i * 4;
        out[p] = cr;
        out[p + 1] = cg;
        out[p + 2] = cb;
      }
    } else if (reg.mode === "pixelate") {
      fillPixelateBlock(out, width, height, mask, reg.strength);
    } else {
      fillHeavyBlur(out, width, height, mask, reg.strength);
    }
  }
  return out;
}

/** Detect personal identifiers in extracted screenshot text (B5 #14 & B12 regional formats). */
export function findSensitiveTextPatterns(text: string): SensitiveMatch[] {
  const hits: SensitiveMatch[] = [];
  const patterns: { type: SensitiveMatch["type"]; label: string; re: RegExp }[] = [
    { type: "email", label: "Email address", re: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g },
    { type: "cnic", label: "National ID (CNIC)", re: /\b\d{5}-\d{7}-\d\b/g },
    { type: "aadhaar", label: "12-digit ID", re: /\b\d{4}[\s-]\d{4}[\s-]\d{4}\b/g },
    { type: "card", label: "Card number", re: /\b(?:\d[ -]*?){13,19}\b/g },
    { type: "phone", label: "Phone number", re: /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3,4}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g },
  ];
  for (const p of patterns) {
    const matches = text.match(p.re);
    if (!matches) continue;
    for (const m of matches) {
      hits.push({ type: p.type, label: p.label, match: m.trim() });
    }
  }
  return hits;
}
