/**
 * Vintage photo restoration (auto histogram stretch + yellow fade balance)
 * and onion-peel exemplar/patch-guided inpainting for scratch removal & object erasing.
 */

function clamp8(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/** Stretch contrast per RGB channel using low/high percentiles to restore faded prints. */
export function autoLevelsAndFadeFix(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  opts: { strength?: number; warmFix?: number } = {},
): Uint8ClampedArray {
  const strength = opts.strength ?? 0.85;
  const warmFix = opts.warmFix ?? 0.5;
  const n = width * height;
  const out = new Uint8ClampedArray(rgba);
  if (n === 0) return out;

  const histR = new Uint32Array(256);
  const histG = new Uint32Array(256);
  const histB = new Uint32Array(256);
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    if (rgba[p + 3] === 0) continue;
    histR[rgba[p]]++;
    histG[rgba[p + 1]]++;
    histB[rgba[p + 2]]++;
  }

  const findBounds = (hist: Uint32Array) => {
    const loTarget = Math.max(1, Math.floor(n * 0.008));
    const hiTarget = Math.max(1, Math.floor(n * 0.992));
    let acc = 0, lo = 0, hi = 255;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= loTarget) {
        lo = v;
        break;
      }
    }
    acc = 0;
    for (let v = 0; v < 256; v++) {
      acc += hist[v];
      if (acc >= hiTarget) {
        hi = v;
        break;
      }
    }
    if (hi <= lo) hi = Math.min(255, lo + 1);
    return { lo, hi };
  };

  const bR = findBounds(histR);
  const bG = findBounds(histG);
  const bB = findBounds(histB);

  for (let i = 0; i < n; i++) {
    const p = i * 4;
    const sr = ((rgba[p] - bR.lo) * 255) / (bR.hi - bR.lo);
    const sg = ((rgba[p + 1] - bG.lo) * 255) / (bG.hi - bG.lo);
    const sb = ((rgba[p + 2] - bB.lo) * 255) / (bB.hi - bB.lo);

    // Optional neutralisation of vintage amber paper cast into midtones
    const rAdj = sr - warmFix * 6;
    const bAdj = sb + warmFix * 8;

    out[p] = clamp8(rgba[p] * (1 - strength) + rAdj * strength);
    out[p + 1] = clamp8(rgba[p + 1] * (1 - strength) + sg * strength);
    out[p + 2] = clamp8(rgba[p + 2] * (1 - strength) + bAdj * strength);
  }
  return out;
}

/**
 * Onion-peel boundary exemplar/harmonic inpainting.
 * Keeps patch search bounded for interactive phone speeds and eliminates masked scratches/objects.
 */
export function inpaintMask(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  maskInput: Uint8Array,
  opts: { patchRadius?: number; blendSmooth?: number } = {},
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba);
  const filled = new Uint8Array(width * height);
  let remaining = 0;

  for (let i = 0; i < filled.length; i++) {
    if (maskInput[i]) {
      filled[i] = 0;
      remaining++;
    } else {
      filled[i] = 1;
    }
  }
  if (remaining === 0) return out;

  const pRad = Math.max(2, Math.min(5, opts.patchRadius ?? 3));
  const sRad = Math.max(10, Math.min(24, pRad * 5));
  const nbrs = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];

  // Iterative onion peeling with fast local exemplar / harmonic match.
  let guard = width + height + 10;
  while (remaining > 0 && guard-- > 0) {
    const frontier: number[] = [];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = y * width + x;
        if (filled[idx]) continue;
        let knownNbrs = 0;
        for (const [dx, dy] of nbrs) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && ny >= 0 && nx < width && ny < height && filled[ny * width + nx]) {
            knownNbrs++;
          }
        }
        if (knownNbrs > 0) frontier.push(idx);
      }
    }
    if (frontier.length === 0) break;

    for (const idx of frontier) {
      const x = idx % width;
      const y = Math.floor(idx / width);

      // Estimate harmonic color average from already-known neighbors first.
      let sr = 0, sg = 0, sb = 0, sw = 0;
      for (const [dx, dy] of nbrs) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const nIdx = ny * width + nx;
        if (!filled[nIdx]) continue;
        const w = dx === 0 || dy === 0 ? 1.4 : 1.0;
        const p = nIdx * 4;
        sr += out[p] * w;
        sg += out[p + 1] * w;
        sb += out[p + 2] * w;
        sw += w;
      }

      let bestR = sw > 0 ? sr / sw : 128;
      let bestG = sw > 0 ? sg / sw : 128;
      let bestB = sw > 0 ? sb / sw : 128;

      // Best nearby unmasked exemplar pixel matching surrounding known ring
      if (frontier.length < 3500) {
        let bestScore = Infinity;
        const step = Math.max(2, Math.floor(pRad));
        const y0 = Math.max(pRad, y - sRad);
        const y1 = Math.min(height - 1 - pRad, y + sRad);
        const x0 = Math.max(pRad, x - sRad);
        const x1 = Math.min(width - 1 - pRad, x + sRad);
        for (let cy = y0; cy <= y1; cy += step) {
          for (let cx = x0; cx <= x1; cx += step) {
            const cIdx = cy * width + cx;
            if (!filled[cIdx] || maskInput[cIdx]) continue;
            let diff = 0;
            let matches = 0;
            for (const [dx, dy] of nbrs) {
              const ax = x + dx, ay = y + dy;
              const bx = cx + dx, by = cy + dy;
              if (ax < 0 || ay < 0 || ax >= width || ay >= height) continue;
              if (bx < 0 || by < 0 || bx >= width || by >= height) continue;
              const aIdx = ay * width + ax;
              const bIdx = by * width + bx;
              if (!filled[aIdx] || maskInput[bIdx]) continue;
              const ap = aIdx * 4, bp = bIdx * 4;
              diff += Math.abs(out[ap] - out[bp]) + Math.abs(out[ap + 1] - out[bp + 1]) + Math.abs(out[ap + 2] - out[bp + 2]);
              matches++;
            }
            if (matches >= 2) {
              const norm = diff / matches;
              if (norm < bestScore) {
                bestScore = norm;
                const cp = cIdx * 4;
                bestR = bestR * 0.35 + out[cp] * 0.65;
                bestG = bestG * 0.35 + out[cp + 1] * 0.65;
                bestB = bestB * 0.35 + out[cp + 2] * 0.65;
              }
            }
          }
        }
      }

      const dp = idx * 4;
      out[dp] = clamp8(bestR);
      out[dp + 1] = clamp8(bestG);
      out[dp + 2] = clamp8(bestB);
      out[dp + 3] = 255;
      filled[idx] = 1;
      remaining--;
    }
  }
  return out;
}
