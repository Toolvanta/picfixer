/**
 * Pure TypeScript effects engine for Pencil Sketch, Cartoon, Colouring Page,
 * Vector Line Art SVG tracer, Stencil Cutout with Island Bridges, and Mirror Symmetry.
 */

function clamp8(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

function toLuminance(rgba: Uint8ClampedArray, n: number): Float32Array {
  const lum = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    lum[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
  }
  return lum;
}

function boxBlurGray(src: Float32Array, w: number, h: number, radius: number): Float32Array {
  const r = Math.max(1, Math.round(radius));
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      let sum = 0, cnt = 0;
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(w - 1, x + r);
      for (let xx = x0; xx <= x1; xx++) {
        sum += src[row + xx];
        cnt++;
      }
      tmp[row + x] = sum / cnt;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0, cnt = 0;
      const y0 = Math.max(0, y - r);
      const y1 = Math.min(h - 1, y + r);
      for (let yy = y0; yy <= y1; yy++) {
        sum += tmp[yy * w + x];
        cnt++;
      }
      out[y * w + x] = sum / cnt;
    }
  }
  return out;
}

function sobelMagnitude(lum: Float32Array, w: number, h: number): Float32Array {
  const grad = new Float32Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const tl = lum[i - w - 1], tc = lum[i - w], tr = lum[i - w + 1];
      const ml = lum[i - 1], mr = lum[i + 1];
      const bl = lum[i + w - 1], bc = lum[i + w], br = lum[i + w + 1];
      const gx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const gy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      grad[i] = Math.hypot(gx, gy);
    }
  }
  return grad;
}

/** Dodge-blended graphite pencil sketch (optional warm cream paper tint). */
export function toPencilSketch(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { radius?: number; darkness?: number; paperTint?: boolean } = {},
): Uint8ClampedArray {
  const n = w * h;
  const lum = toLuminance(rgba, n);
  const inv = new Float32Array(n);
  for (let i = 0; i < n; i++) inv[i] = 255 - lum[i];
  const blurInv = boxBlurGray(inv, w, h, opts.radius ?? 5);
  const darkness = opts.darkness ?? 1.0;

  const out = new Uint8ClampedArray(rgba.length);
  for (let i = 0; i < n; i++) {
    const base = lum[i];
    const b = blurInv[i];
    const dodge = b >= 254 ? 255 : Math.min(255, (base * 255) / (255 - b));
    // Push strokes subtly darker according to darkness factor
    const toned = clamp8(255 - (255 - dodge) * darkness);
    const p = i * 4;
    if (opts.paperTint) {
      out[p] = toned;
      out[p + 1] = Math.max(0, Math.round(toned * 0.985));
      out[p + 2] = Math.max(0, Math.round(toned * 0.94));
    } else {
      out[p] = out[p + 1] = out[p + 2] = toned;
    }
    out[p + 3] = rgba[p + 3];
  }
  return out;
}

/** Edge-preserving quantised cartoon effect with crisp ink outlines. */
export function toCartoon(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { levels?: number; edgeThreshold?: number; smoothRadius?: number } = {},
): Uint8ClampedArray {
  const n = w * h;
  const levels = Math.max(3, Math.min(12, opts.levels ?? 6));
  const edgeThreshold = opts.edgeThreshold ?? 75;
  const lum = toLuminance(rgba, n);
  const blurredLum = boxBlurGray(lum, w, h, 1);
  const edges = sobelMagnitude(blurredLum, w, h);

  // Separate blurred RGB via separable box blur scaled to cartoon flat shading
  const rad = Math.max(1, Math.min(4, opts.smoothRadius ?? 2));
  const out = new Uint8ClampedArray(rgba.length);
  const step = 255 / (levels - 1);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const p = i * 4;
      if (edges[i] > edgeThreshold) {
        out[p] = 20;
        out[p + 1] = 16;
        out[p + 2] = 28;
        out[p + 3] = rgba[p + 3];
        continue;
      }
      let sr = 0, sg = 0, sb = 0, sw = 0;
      const centerL = lum[i];
      for (let dy = -rad; dy <= rad; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -rad; dx <= rad; dx++) {
          const nx = x + dx;
          if (nx < 0 || nx >= w) continue;
          const ni = ny * w + nx;
          if (Math.abs(lum[ni] - centerL) < 38) {
            const np = ni * 4;
            sr += rgba[np];
            sg += rgba[np + 1];
            sb += rgba[np + 2];
            sw++;
          }
        }
      }
      const r = sr / (sw || 1);
      const g = sg / (sw || 1);
      const b = sb / (sw || 1);
      out[p] = clamp8(Math.round(r / step) * step);
      out[p + 1] = clamp8(Math.round(g / step) * step);
      out[p + 2] = clamp8(Math.round(b / step) * step);
      out[p + 3] = rgba[p + 3];
    }
  }
  return out;
}

/** Crisp printable black-on-white colouring page with line thickness & despeckle. */
export function toColouringPage(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { detail?: number; lineThickness?: number; despeckle?: boolean } = {},
): Uint8ClampedArray {
  const n = w * h;
  const lum = toLuminance(rgba, n);
  const smooth = boxBlurGray(lum, w, h, 1);
  const grad = sobelMagnitude(smooth, w, h);
  // Detail 1 (clean simple kids contours) .. 10 (dense adult contours)
  const detail = Math.max(1, Math.min(10, opts.detail ?? 5));
  const threshold = 135 - detail * 9.5;
  const binary = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    binary[i] = grad[i] >= threshold ? 1 : 0;
  }

  // Optional 3x3 isolated speckle removal
  if (opts.despeckle !== false) {
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (!binary[i]) continue;
        const sum =
          binary[i - w - 1] + binary[i - w] + binary[i - w + 1] +
          binary[i - 1] + binary[i + 1] +
          binary[i + w - 1] + binary[i + w] + binary[i + w + 1];
        if (sum <= 1) binary[i] = 0;
      }
    }
  }

  // Binary dilation for thick bold outlines
  const dilatePasses = Math.max(0, Math.min(3, (opts.lineThickness ?? 2) - 1));
  let cur = binary;
  for (let pass = 0; pass < dilatePasses; pass++) {
    const next = new Uint8Array(cur);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (cur[i] || cur[i - 1] || cur[i + 1] || cur[i - w] || cur[i + w]) {
          next[i] = 1;
        }
      }
    }
    cur = next;
  }

  const out = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const v = cur[i] ? 18 : 255;
    const p = i * 4;
    out[p] = v;
    out[p + 1] = v;
    out[p + 2] = v;
    out[p + 3] = 255;
  }
  return out;
}

/** Simplify a polyline via Ramer-Douglas-Peucker for compact SVG line art paths. */
function simplifyPoints(pts: [number, number][], eps: number): [number, number][] {
  if (pts.length <= 2) return pts;
  const [x1, y1] = pts[0];
  const [x2, y2] = pts[pts.length - 1];
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  let maxDist = 0;
  let maxIdx = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i];
    const d = len === 0 ? Math.hypot(px - x1, py - y1) : Math.abs(dy * px - dx * py + x2 * y1 - y2 * x1) / len;
    if (d > maxDist) {
      maxDist = d;
      maxIdx = i;
    }
  }
  if (maxDist > eps) {
    const left = simplifyPoints(pts.slice(0, maxIdx + 1), eps);
    const right = simplifyPoints(pts.slice(maxIdx), eps);
    return [...left.slice(0, -1), ...right];
  }
  return [pts[0], pts[pts.length - 1]];
}

/** Trace smooth vector polylines as crisp SVG + matching preview raster. */
export function traceLineArtSvg(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { threshold?: number; strokeWidth?: number; transparentBg?: boolean; smoothing?: number } = {},
): { svg: string; pathCount: number; raster: Uint8ClampedArray } {
  const n = w * h;
  const lum = toLuminance(rgba, n);
  const smooth = boxBlurGray(lum, w, h, 1);
  const grad = sobelMagnitude(smooth, w, h);
  const threshold = opts.threshold ?? 75;
  const strokeWidth = opts.strokeWidth ?? 1.8;
  const eps = opts.smoothing ?? 1.4;

  const edge = new Uint8Array(n);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (grad[i] >= threshold) edge[i] = 1;
    }
  }

  const visited = new Uint8Array(n);
  const paths: string[] = [];
  const nbrOffsets = [
    [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1],
  ];

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const start = y * w + x;
      if (!edge[start] || visited[start]) continue;
      const pts: [number, number][] = [[x, y]];
      visited[start] = 1;
      let cx = x, cy = y;
      for (let step = 0; step < 600; step++) {
        let moved = false;
        for (const [dx, dy] of nbrOffsets) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 1 || ny < 1 || nx >= w - 1 || ny >= h - 1) continue;
          const ni = ny * w + nx;
          if (edge[ni] && !visited[ni]) {
            visited[ni] = 1;
            pts.push([nx, ny]);
            cx = nx;
            cy = ny;
            moved = true;
            break;
          }
        }
        if (!moved) break;
      }
      if (pts.length >= 4) {
        const simp = simplifyPoints(pts, eps);
        const d = simp.map(([px, py], idx) => `${idx === 0 ? "M" : "L"}${px} ${py}`).join(" ");
        paths.push(d);
      }
    }
  }

  const bgRect = opts.transparentBg ? "" : `<rect width="${w}" height="${h}" fill="#FFFFFF"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none">${bgRect}<g stroke="#1F1830" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${paths.map((d) => `<path d="${d}"/>`).join("")}</g></svg>`;

  const raster = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const isInk = edge[i] === 1;
    const p = i * 4;
    if (isInk) {
      raster[p] = 31;
      raster[p + 1] = 24;
      raster[p + 2] = 48;
      raster[p + 3] = 255;
    } else if (opts.transparentBg) {
      raster[p] = 255;
      raster[p + 1] = 255;
      raster[p + 2] = 255;
      raster[p + 3] = 0;
    } else {
      raster[p] = 255;
      raster[p + 1] = 255;
      raster[p + 2] = 255;
      raster[p + 3] = 255;
    }
  }

  return { svg, pathCount: paths.length, raster };
}

/**
 * Stencil / cutout maker: 1 or 2-layer threshold, speckle island removal,
 * and automatic structural bridge lines across interior enclosed white cutouts.
 */
export function toStencilCutout(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { threshold?: number; layers?: 1 | 2; minIslandPx?: number; bridgeWidth?: number } = {},
): { raster: Uint8ClampedArray; svg: string; bridgesAdded: number } {
  const n = w * h;
  const lum = toLuminance(rgba, n);
  const thr = opts.threshold ?? 128;
  const layers = opts.layers ?? 1;
  const minIsland = opts.minIslandPx ?? Math.max(12, Math.round(n * 0.0005));
  const bridgeW = Math.max(1, Math.min(8, opts.bridgeWidth ?? 3));

  // Layer grid: 0 = white cut-away, 1 = dark solid material, 2 = midtone second layer
  const grid = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (layers === 1) {
      grid[i] = lum[i] < thr ? 1 : 0;
    } else {
      grid[i] = lum[i] < thr * 0.72 ? 1 : lum[i] < thr * 1.18 ? 2 : 0;
    }
  }

  // Flood-fill white components NOT touching the image border -> enclosed holes that need bridges.
  const whiteSeen = new Uint8Array(n);
  let bridgesAdded = 0;

  const markBorderWhite = () => {
    const q: number[] = [];
    for (let x = 0; x < w; x++) {
      if (grid[x] === 0 && !whiteSeen[x]) {
        whiteSeen[x] = 1;
        q.push(x);
      }
      const b = (h - 1) * w + x;
      if (grid[b] === 0 && !whiteSeen[b]) {
        whiteSeen[b] = 1;
        q.push(b);
      }
    }
    for (let y = 0; y < h; y++) {
      const l = y * w;
      if (grid[l] === 0 && !whiteSeen[l]) {
        whiteSeen[l] = 1;
        q.push(l);
      }
      const r = y * w + (w - 1);
      if (grid[r] === 0 && !whiteSeen[r]) {
        whiteSeen[r] = 1;
        q.push(r);
      }
    }
    while (q.length) {
      const cur = q.pop()!;
      const x = cur % w;
      const y = Math.floor(cur / w);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const ni = ny * w + nx;
        if (grid[ni] === 0 && !whiteSeen[ni]) {
          whiteSeen[ni] = 1;
          q.push(ni);
        }
      }
    }
  };
  markBorderWhite();

  // Remove isolated tiny solid islands AND add bridges through interior cut-out holes.
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (grid[i] === 0 && !whiteSeen[i]) {
        const comp: number[] = [i];
        whiteSeen[i] = 1;
        let ptr = 0;
        let sumX = 0, sumY = 0;
        while (ptr < comp.length) {
          const cur = comp[ptr++];
          const cx = cur % w, cy = Math.floor(cur / w);
          sumX += cx;
          sumY += cy;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = cx + dx, ny = cy + dy;
            if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
            const ni = ny * w + nx;
            if (grid[ni] === 0 && !whiteSeen[ni]) {
              whiteSeen[ni] = 1;
              comp.push(ni);
            }
          }
        }
        if (comp.length < minIsland) {
          for (const ci of comp) grid[ci] = 1;
        } else {
          // Carve a vertical bridge across the hole's centroid so enclosed centres stay anchored!
          const midX = Math.round(sumX / comp.length);
          const halfB = Math.floor(bridgeW / 2);
          for (const ci of comp) {
            const cx = ci % w;
            if (Math.abs(cx - midX) <= halfB) grid[ci] = 1;
          }
          bridgesAdded++;
        }
      }
    }
  }

  const raster = new Uint8ClampedArray(n * 4);
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (grid[i] === 1) {
      raster[p] = 18;
      raster[p + 1] = 15;
      raster[p + 2] = 28;
      raster[p + 3] = 255;
    } else if (grid[i] === 2) {
      raster[p] = 139;
      raster[p + 1] = 92;
      raster[p + 2] = 246;
      raster[p + 3] = 255;
    } else {
      raster[p] = 255;
      raster[p + 1] = 255;
      raster[p + 2] = 255;
      raster[p + 3] = 255;
    }
  }

  // Compact SVG encoding run-length horizontal scan strips for exact stencil cutting
  const rects: string[] = [];
  for (let y = 0; y < h; y++) {
    let x = 0;
    while (x < w) {
      const val = grid[y * w + x];
      if (val === 0) {
        x++;
        continue;
      }
      let xEnd = x + 1;
      while (xEnd < w && grid[y * w + xEnd] === val) xEnd++;
      rects.push(`<rect x="${x}" y="${y}" width="${xEnd - x}" height="1" fill="${val === 1 ? "#120F1C" : "#8B5CF6"}"/>`);
      x = xEnd;
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${rects.join("")}</svg>`;

  return { raster, svg, bridgesAdded };
}

export type SymmetryMode = "left-to-right" | "right-to-left" | "top-to-bottom" | "bottom-to-top" | "quad" | "kaleidoscope";

export function applyMirrorSymmetry(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { mode: SymmetryMode; splitRatio?: number; wedges?: number },
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba.length);
  const split = Math.max(0.1, Math.min(0.9, opts.splitRatio ?? 0.5));
  const midX = Math.round(w * split);
  const midY = Math.round(h * split);

  if (opts.mode === "kaleidoscope") {
    const wedges = Math.max(4, Math.min(16, opts.wedges ?? 8));
    const slice = (2 * Math.PI) / wedges;
    const cx = w * split;
    const cy = h * 0.5;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x - cx;
        const dy = y - cy;
        const r = Math.hypot(dx, dy);
        let a = Math.atan2(dy, dx);
        if (a < 0) a += 2 * Math.PI;
        const sector = Math.floor(a / slice);
        let local = a - sector * slice;
        if (sector % 2 === 1) local = slice - local;
        const sx = clamp8Coord(Math.round(cx + r * Math.cos(local)), w - 1);
        const sy = clamp8Coord(Math.round(cy + r * Math.sin(local)), h - 1);
        const dp = (y * w + x) * 4;
        const sp = (sy * w + sx) * 4;
        out[dp] = rgba[sp];
        out[dp + 1] = rgba[sp + 1];
        out[dp + 2] = rgba[sp + 2];
        out[dp + 3] = rgba[sp + 3];
      }
    }
    return out;
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sx = x;
      let sy = y;
      if (opts.mode === "left-to-right" && x >= midX) {
        sx = clamp8Coord(2 * midX - x - 1, w - 1);
      } else if (opts.mode === "right-to-left" && x < midX) {
        sx = clamp8Coord(2 * midX - x - 1, w - 1);
      } else if (opts.mode === "top-to-bottom" && y >= midY) {
        sy = clamp8Coord(2 * midY - y - 1, h - 1);
      } else if (opts.mode === "bottom-to-top" && y < midY) {
        sy = clamp8Coord(2 * midY - y - 1, h - 1);
      } else if (opts.mode === "quad") {
        if (x >= midX) sx = clamp8Coord(2 * midX - x - 1, w - 1);
        if (y >= midY) sy = clamp8Coord(2 * midY - y - 1, h - 1);
      }
      const dp = (y * w + x) * 4;
      const sp = (sy * w + sx) * 4;
      out[dp] = rgba[sp];
      out[dp + 1] = rgba[sp + 1];
      out[dp + 2] = rgba[sp + 2];
      out[dp + 3] = rgba[sp + 3];
    }
  }
  return out;
}

function clamp8Coord(v: number, max: number): number {
  return v < 0 ? 0 : v > max ? max : v;
}
