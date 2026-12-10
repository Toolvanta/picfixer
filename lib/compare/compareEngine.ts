/**
 * Perceptual dHash, SSIM structural similarity, heatmap & screenshot bounding-box diff engine
 * powering Image Similarity Compare, Pixel Peeper and Image Difference Highlighter.
 */

export type DiffBox = { x: number; y: number; w: number; h: number; pixels: number };

export type CompareMetrics = {
  dhashA: string;
  dhashB: string;
  hammingDistance: number;
  similarityPct: number;
  ssim: number;
  rmsDiff: number;
  changedPixels: number;
  changedPct: number;
  diffRgba: Uint8ClampedArray;
  boxes: DiffBox[];
};

export function computeDHash(rgba: Uint8ClampedArray, w: number, h: number): string {
  // Resample onto 9x8 grayscale grid for 64 horizontal gradient bits.
  const gw = 9, gh = 8;
  const grid = new Float64Array(gw * gh);
  for (let y = 0; y < gh; y++) {
    const sy = Math.min(h - 1, Math.floor(((y + 0.5) * h) / gh));
    for (let x = 0; x < gw; x++) {
      const sx = Math.min(w - 1, Math.floor(((x + 0.5) * w) / gw));
      const p = (sy * w + sx) * 4;
      grid[y * gw + x] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
    }
  }
  let hex = "";
  for (let y = 0; y < gh; y++) {
    let nibble = 0;
    for (let x = 0; x < 8; x++) {
      const bit = grid[y * gw + x] > grid[y * gw + x + 1] ? 1 : 0;
      nibble = (nibble << 1) | bit;
      if (x === 3 || x === 7) {
        hex += nibble.toString(16);
        nibble = 0;
      }
    }
  }
  return hex;
}

export function hammingDistance(hexA: string, hexB: string): number {
  let d = 0;
  for (let i = 0; i < Math.min(hexA.length, hexB.length); i++) {
    let x = parseInt(hexA[i], 16) ^ parseInt(hexB[i], 16);
    while (x > 0) {
      d += x & 1;
      x >>>= 1;
    }
  }
  return d;
}

export function compareImages(
  rgbaA: Uint8ClampedArray,
  rgbaB: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { threshold?: number; mode?: "heatmap" | "highlight" } = {},
): CompareMetrics {
  const threshold = opts.threshold ?? 18;
  const mode = opts.mode ?? "heatmap";
  const count = w * h;
  const lumA = new Float64Array(count);
  const lumB = new Float64Array(count);
  const diffRgba = new Uint8ClampedArray(count * 4);
  const changedMask = new Uint8Array(count);

  let sqErr = 0;
  let changedPixels = 0;

  for (let i = 0; i < count; i++) {
    const p = i * 4;
    const dr = Math.abs(rgbaA[p] - rgbaB[p]);
    const dg = Math.abs(rgbaA[p + 1] - rgbaB[p + 1]);
    const db = Math.abs(rgbaA[p + 2] - rgbaB[p + 2]);
    const mag = (dr + dg + db) / 3;
    sqErr += (dr * dr + dg * dg + db * db) / 3;
    lumA[i] = 0.299 * rgbaA[p] + 0.587 * rgbaA[p + 1] + 0.114 * rgbaA[p + 2];
    lumB[i] = 0.299 * rgbaB[p] + 0.587 * rgbaB[p + 1] + 0.114 * rgbaB[p + 2];

    const isChanged = Math.max(dr, dg, db) > threshold;
    if (isChanged) {
      changedPixels++;
      changedMask[i] = 1;
    }

    if (mode === "highlight") {
      if (isChanged) {
        diffRgba[p] = 239;
        diffRgba[p + 1] = 48;
        diffRgba[p + 2] = 84;
        diffRgba[p + 3] = 255;
      } else {
        // Dim unchanged screenshot pixels for high contrast against red overlay
        diffRgba[p] = Math.round(rgbaA[p] * 0.38);
        diffRgba[p + 1] = Math.round(rgbaA[p + 1] * 0.38);
        diffRgba[p + 2] = Math.round(rgbaA[p + 2] * 0.38);
        diffRgba[p + 3] = 255;
      }
    } else {
      const t = Math.min(1, mag / 120);
      // Black -> Violet -> Peach -> White heatmap
      diffRgba[p] = Math.round(t < 0.5 ? t * 2 * 139 : 139 + (t - 0.5) * 2 * 116);
      diffRgba[p + 1] = Math.round(t < 0.5 ? t * 2 * 92 : 92 + (t - 0.5) * 2 * 140);
      diffRgba[p + 2] = Math.round(t < 0.5 ? 24 + t * 2 * 222 : 246);
      diffRgba[p + 3] = 255;
    }
  }

  // Global/windowed luminance SSIM (fast 8x8 tile approximation)
  const tile = 8;
  const C1 = (0.01 * 255) ** 2;
  const C2 = (0.03 * 255) ** 2;
  let ssimSum = 0;
  let ssimTiles = 0;
  for (let ty = 0; ty < h; ty += tile) {
    for (let tx = 0; tx < w; tx += tile) {
      let muA = 0, muB = 0, n = 0;
      const yEnd = Math.min(h, ty + tile);
      const xEnd = Math.min(w, tx + tile);
      for (let y = ty; y < yEnd; y++) {
        for (let x = tx; x < xEnd; x++) {
          muA += lumA[y * w + x];
          muB += lumB[y * w + x];
          n++;
        }
      }
      muA /= n;
      muB /= n;
      let varA = 0, varB = 0, cov = 0;
      for (let y = ty; y < yEnd; y++) {
        for (let x = tx; x < xEnd; x++) {
          const da = lumA[y * w + x] - muA;
          const db = lumB[y * w + x] - muB;
          varA += da * da;
          varB += db * db;
          cov += da * db;
        }
      }
      varA /= n;
      varB /= n;
      cov /= n;
      const num = (2 * muA * muB + C1) * (2 * cov + C2);
      const den = (muA * muA + muB * muB + C1) * (varA + varB + C2);
      ssimSum += num / den;
      ssimTiles++;
    }
  }

  // Connected component bounding boxes on 4x4 grid cells so nearby screenshot diffs cluster nicely.
  const cw = Math.ceil(w / 4);
  const ch = Math.ceil(h / 4);
  const cellChanged = new Uint8Array(cw * ch);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (changedMask[y * w + x]) cellChanged[(y >> 2) * cw + (x >> 2)] = 1;
    }
  }
  const visited = new Uint8Array(cw * ch);
  const boxes: DiffBox[] = [];
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      const start = cy * cw + cx;
      if (!cellChanged[start] || visited[start]) continue;
      const q = [start];
      visited[start] = 1;
      let minX = cx, maxX = cx, minY = cy, maxY = cy, cells = 0;
      while (q.length) {
        const cur = q.pop()!;
        const x = cur % cw;
        const y = Math.floor(cur / cw);
        cells++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= cw || ny >= ch) continue;
          const ni = ny * cw + nx;
          if (cellChanged[ni] && !visited[ni]) {
            visited[ni] = 1;
            q.push(ni);
          }
        }
      }
      boxes.push({
        x: minX * 4,
        y: minY * 4,
        w: Math.min(w - minX * 4, (maxX - minX + 1) * 4),
        h: Math.min(h - minY * 4, (maxY - minY + 1) * 4),
        pixels: cells * 16,
      });
    }
  }

  const dhashA = computeDHash(rgbaA, w, h);
  const dhashB = computeDHash(rgbaB, w, h);
  const dist = hammingDistance(dhashA, dhashB);

  return {
    dhashA,
    dhashB,
    hammingDistance: dist,
    similarityPct: Number((((64 - dist) / 64) * 100).toFixed(1)),
    ssim: Number((ssimTiles ? ssimSum / ssimTiles : 1).toFixed(4)),
    rmsDiff: Number(Math.sqrt(sqErr / Math.max(1, count)).toFixed(2)),
    changedPixels,
    changedPct: Number(((changedPixels / Math.max(1, count)) * 100).toFixed(2)),
    diffRgba,
    boxes,
  };
}
