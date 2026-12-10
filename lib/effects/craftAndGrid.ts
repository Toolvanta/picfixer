/**
 * Pure TypeScript effects engine for Pixel Art, ASCII Art, Emoji Mosaic,
 * Halftone / CMYK SVG Generator, and Cross-Stitch / Diamond Painting Grids.
 */

export type RgbTuple = [number, number, number];

export const PIXEL_PALETTES: Record<string, RgbTuple[]> = {
  gameboy: [
    [15, 56, 15],
    [48, 98, 48],
    [139, 172, 15],
    [155, 188, 15],
  ],
  pico8: [
    [0, 0, 0],
    [29, 43, 83],
    [126, 37, 83],
    [0, 135, 81],
    [171, 82, 54],
    [95, 87, 79],
    [194, 195, 199],
    [255, 241, 232],
    [255, 0, 77],
    [255, 163, 0],
    [255, 236, 39],
    [0, 228, 54],
    [41, 173, 255],
    [131, 118, 156],
    [255, 119, 168],
    [255, 204, 170],
  ],
  nes: [
    [124, 124, 124],
    [0, 0, 252],
    [188, 0, 188],
    [228, 0, 88],
    [248, 56, 0],
    [228, 92, 16],
    [0, 168, 0],
    [0, 136, 136],
    [248, 248, 248],
    [0, 0, 0],
    [60, 188, 252],
    [248, 120, 248],
    [248, 184, 0],
    [184, 248, 24],
    [88, 216, 84],
    [248, 216, 176],
  ],
  sweetie16: [
    [26, 28, 44],
    [93, 39, 93],
    [177, 62, 83],
    [239, 125, 87],
    [255, 205, 117],
    [167, 240, 112],
    [56, 183, 100],
    [37, 113, 121],
    [41, 54, 111],
    [59, 93, 201],
    [65, 166, 246],
    [115, 239, 247],
    [244, 244, 244],
    [148, 176, 194],
    [86, 108, 134],
    [51, 60, 87],
  ],
  bw: [
    [18, 18, 24],
    [248, 248, 252],
  ],
};

function nearestColor(r: number, g: number, b: number, palette: RgbTuple[]): RgbTuple {
  let best = palette[0];
  let bestD = Infinity;
  for (const c of palette) {
    const dr = r - c[0];
    const dg = g - c[1];
    const db = b - c[2];
    const d = dr * dr * 0.299 + dg * dg * 0.587 + db * db * 0.114;
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

export function toPixelArt(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { blockSize?: number; paletteId?: keyof typeof PIXEL_PALETTES; dither?: boolean } = {},
): Uint8ClampedArray {
  const bs = Math.max(2, Math.min(32, opts.blockSize ?? 8));
  const palette = PIXEL_PALETTES[opts.paletteId ?? "pico8"] ?? PIXEL_PALETTES.pico8;
  const out = new Uint8ClampedArray(w * h * 4);

  for (let by = 0; by < h; by += bs) {
    const cy = Math.floor(by / bs);
    const yEnd = Math.min(h, by + bs);
    for (let bx = 0; bx < w; bx += bs) {
      const cx = Math.floor(bx / bs);
      const xEnd = Math.min(w, bx + bs);
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const p = (y * w + x) * 4;
          sr += rgba[p];
          sg += rgba[p + 1];
          sb += rgba[p + 2];
          cnt++;
        }
      }
      let r = sr / (cnt || 1);
      let g = sg / (cnt || 1);
      let b = sb / (cnt || 1);

      if (opts.dither) {
        const bayer = (BAYER_4X4[cy & 3][cx & 3] / 16 - 0.5) * 44;
        r += bayer;
        g += bayer;
        b += bayer;
      }

      const chosen = nearestColor(r, g, b, palette);
      for (let y = by; y < yEnd; y++) {
        for (let x = bx; x < xEnd; x++) {
          const p = (y * w + x) * 4;
          out[p] = chosen[0];
          out[p + 1] = chosen[1];
          out[p + 2] = chosen[2];
          out[p + 3] = 255;
        }
      }
    }
  }
  return out;
}

const ASCII_RAMPS: Record<string, string> = {
  standard: " .:-=+*#%@",
  detailed: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  blocks: " \u2591\u2592\u2593\u2588",
  binary: " 01",
};

export type AsciiCell = { ch: string; r: number; g: number; b: number };

export function toAsciiArt(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { cols?: number; ramp?: keyof typeof ASCII_RAMPS; invert?: boolean } = {},
): { text: string; html: string; rows: AsciiCell[][]; cols: number; rowCount: number } {
  const cols = Math.max(16, Math.min(180, opts.cols ?? 80));
  const ramp = ASCII_RAMPS[opts.ramp ?? "standard"] ?? ASCII_RAMPS.standard;
  // Monospace character height is ~2x character width
  const cellW = w / cols;
  const cellH = cellW * 2;
  const rowCount = Math.max(4, Math.floor(h / cellH));
  const lines: string[] = [];
  const htmlLines: string[] = [];
  const rows: AsciiCell[][] = [];

  for (let r = 0; r < rowCount; r++) {
    const y0 = Math.floor(r * cellH);
    const y1 = Math.min(h, Math.floor((r + 1) * cellH));
    let line = "";
    let hLine = "";
    const rowCells: AsciiCell[] = [];
    for (let c = 0; c < cols; c++) {
      const x0 = Math.floor(c * cellW);
      const x1 = Math.min(w, Math.floor((c + 1) * cellW));
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let y = y0; y < Math.max(y0 + 1, y1); y++) {
        for (let x = x0; x < Math.max(x0 + 1, x1); x++) {
          const p = (y * w + x) * 4;
          sr += rgba[p];
          sg += rgba[p + 1];
          sb += rgba[p + 2];
          cnt++;
        }
      }
      const mr = Math.round(sr / (cnt || 1));
      const mg = Math.round(sg / (cnt || 1));
      const mb = Math.round(sb / (cnt || 1));
      let lum = (0.299 * mr + 0.587 * mg + 0.114 * mb) / 255;
      if (opts.invert) lum = 1 - lum;
      const idx = Math.min(ramp.length - 1, Math.floor(lum * (ramp.length - 0.001)));
      const ch = ramp[idx];
      line += ch;
      const safe = ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : ch === "&" ? "&amp;" : ch;
      hLine += `<span style="color:rgb(${mr},${mg},${mb})">${safe}</span>`;
      rowCells.push({ ch, r: mr, g: mg, b: mb });
    }
    lines.push(line);
    htmlLines.push(hLine);
    rows.push(rowCells);
  }

  return {
    text: lines.join("\n"),
    html: `<pre style="background:#0b0518;padding:12px;line-height:1.05;font-size:10px;overflow:auto">${htmlLines.join("\n")}</pre>`,
    rows,
    cols,
    rowCount,
  };
}

const EMOJI_PALETTE: { emoji: string; rgb: RgbTuple }[] = [
  { emoji: "⬛", rgb: [24, 24, 30] },
  { emoji: "⬜", rgb: [242, 242, 244] },
  { emoji: "🟫", rgb: [120, 74, 48] },
  { emoji: "🟥", rgb: [220, 48, 48] },
  { emoji: "🟧", rgb: [242, 132, 34] },
  { emoji: "🟨", rgb: [248, 212, 48] },
  { emoji: "🟩", rgb: [64, 176, 82] },
  { emoji: "🟦", rgb: [48, 128, 232] },
  { emoji: "🟪", rgb: [148, 84, 224] },
  { emoji: "🌸", rgb: [244, 176, 198] },
  { emoji: "🍑", rgb: [248, 178, 138] },
  { emoji: "🍊", rgb: [246, 140, 28] },
  { emoji: "🍋", rgb: [248, 224, 72] },
  { emoji: "🍀", rgb: [74, 168, 62] },
  { emoji: "🌲", rgb: [38, 102, 54] },
  { emoji: "🌊", rgb: [54, 146, 206] },
  { emoji: "💎", rgb: [104, 204, 244] },
  { emoji: "🍇", rgb: [126, 62, 164] },
  { emoji: "🌺", rgb: [224, 72, 118] },
  { emoji: "🍫", rgb: [98, 56, 36] },
  { emoji: "🌾", rgb: [212, 186, 124] },
  { emoji: "🌕", rgb: [244, 224, 142] },
  { emoji: "🌑", rgb: [58, 56, 68] },
  { emoji: "☁️", rgb: [220, 226, 234] },
];

export function toEmojiMosaic(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { cols?: number } = {},
): { text: string; grid: string[][]; cols: number; rows: number } {
  const cols = Math.max(8, Math.min(72, opts.cols ?? 32));
  const cell = w / cols;
  const rowCount = Math.max(4, Math.floor(h / cell));
  const grid: string[][] = [];
  const paletteRgb = EMOJI_PALETTE.map((e) => e.rgb);

  for (let r = 0; r < rowCount; r++) {
    const y0 = Math.floor(r * cell);
    const y1 = Math.min(h, Math.floor((r + 1) * cell));
    const row: string[] = [];
    for (let c = 0; c < cols; c++) {
      const x0 = Math.floor(c * cell);
      const x1 = Math.min(w, Math.floor((c + 1) * cell));
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let y = y0; y < Math.max(y0 + 1, y1); y++) {
        for (let x = x0; x < Math.max(x0 + 1, x1); x++) {
          const p = (y * w + x) * 4;
          sr += rgba[p];
          sg += rgba[p + 1];
          sb += rgba[p + 2];
          cnt++;
        }
      }
      const mr = sr / (cnt || 1);
      const mg = sg / (cnt || 1);
      const mb = sb / (cnt || 1);
      let bestIdx = 0;
      let bestDist = Infinity;
      for (let k = 0; k < paletteRgb.length; k++) {
        const [pr, pg, pb] = paletteRgb[k];
        const d = (mr - pr) ** 2 + (mg - pg) ** 2 + (mb - pb) ** 2;
        if (d < bestDist) {
          bestDist = d;
          bestIdx = k;
        }
      }
      row.push(EMOJI_PALETTE[bestIdx].emoji);
    }
    grid.push(row);
  }
  return { text: grid.map((r) => r.join("")).join("\n"), grid, cols, rows: rowCount };
}

export type HalftoneShape = "round" | "square" | "line";

export function toHalftoneSvg(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { spacing?: number; angleDeg?: number; shape?: HalftoneShape; mode?: "mono" | "cmyk" } = {},
): { svg: string; dotCount: number } {
  const spacing = Math.max(5, Math.min(28, opts.spacing ?? 10));
  const shape = opts.shape ?? "round";
  const mode = opts.mode ?? "mono";
  const rad = ((opts.angleDeg ?? 45) * Math.PI) / 180;
  const shapes: string[] = [];

  const emitGrid = (channelAngle: number, color: string, sampleFn: (r: number, g: number, b: number) => number, opacity = 1) => {
    const cos = Math.cos(channelAngle);
    const sin = Math.sin(channelAngle);
    const cx = w / 2, cy = h / 2;
    const diag = Math.ceil(Math.hypot(w, h) / 2) + spacing;
    for (let u = -diag; u <= diag; u += spacing) {
      for (let v = -diag; v <= diag; v += spacing) {
        const px = Math.round(cx + u * cos - v * sin);
        const py = Math.round(cy + u * sin + v * cos);
        if (px < 0 || py < 0 || px >= w || py >= h) continue;
        const idx = (py * w + px) * 4;
        const density = sampleFn(rgba[idx], rgba[idx + 1], rgba[idx + 2]);
        const radius = (spacing * 0.48) * Math.sqrt(Math.max(0, Math.min(1, density)));
        if (radius < 0.45) continue;
        const op = opacity < 1 ? ` fill-opacity="${opacity}"` : "";
        if (shape === "square") {
          const s = radius * 1.85;
          shapes.push(`<rect x="${(px - s / 2).toFixed(1)}" y="${(py - s / 2).toFixed(1)}" width="${s.toFixed(1)}" height="${s.toFixed(1)}" fill="${color}"${op}/>`);
        } else if (shape === "line") {
          const thick = radius * 1.8;
          shapes.push(`<rect x="${(px - spacing * 0.48).toFixed(1)}" y="${(py - thick / 2).toFixed(1)}" width="${(spacing * 0.96).toFixed(1)}" height="${thick.toFixed(1)}" transform="rotate(${((channelAngle * 180) / Math.PI).toFixed(1)} ${px} ${py})" fill="${color}"${op}/>`);
        } else {
          shapes.push(`<circle cx="${px}" cy="${py}" r="${radius.toFixed(1)}" fill="${color}"${op}/>`);
        }
      }
    }
  };

  if (mode === "mono") {
    emitGrid(rad, "#1F1830", (r, g, b) => 1 - (0.299 * r + 0.587 * g + 0.114 * b) / 255);
  } else {
    emitGrid((15 * Math.PI) / 180 + rad, "#00A8E8", (r, g, b) => {
      const k = 1 - Math.max(r, g, b) / 255;
      return k >= 1 ? 0 : (1 - r / 255 - k) / (1 - k);
    }, 0.85);
    emitGrid((75 * Math.PI) / 180 + rad, "#EC008C", (r, g, b) => {
      const k = 1 - Math.max(r, g, b) / 255;
      return k >= 1 ? 0 : (1 - g / 255 - k) / (1 - k);
    }, 0.85);
    emitGrid(rad, "#FFF200", (r, g, b) => {
      const k = 1 - Math.max(r, g, b) / 255;
      return k >= 1 ? 0 : (1 - b / 255 - k) / (1 - k);
    }, 0.85);
    emitGrid((45 * Math.PI) / 180 + rad, "#1E1830", (r, g, b) => 1 - Math.max(r, g, b) / 255, 0.9);
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="#FFFFFF"/>${shapes.join("")}</svg>`;
  return { svg, dotCount: shapes.length };
}

export type ThreadShade = { code: string; name: string; hex: string; rgb: RgbTuple; symbol: string };

const OPEN_THREAD_PALETTE: Omit<ThreadShade, "symbol">[] = [
  { code: "T01", name: "Onyx Black", hex: "#1B1922", rgb: [27, 25, 34] },
  { code: "T02", name: "Paper White", hex: "#FAF8F5", rgb: [250, 248, 245] },
  { code: "T03", name: "Stone Grey", hex: "#8B8894", rgb: [139, 136, 148] },
  { code: "T04", name: "Silver Mist", hex: "#CFCBD6", rgb: [207, 203, 214] },
  { code: "T05", name: "Crimson Thread", hex: "#C8323C", rgb: [200, 50, 60] },
  { code: "T06", name: "Blush Rose", hex: "#F2A8B8", rgb: [242, 168, 184] },
  { code: "T07", name: "Terracotta", hex: "#C45B38", rgb: [196, 91, 56] },
  { code: "T08", name: "Soft Peach", hex: "#FFB59A", rgb: [255, 181, 154] },
  { code: "T09", name: "Warm Ochre", hex: "#D6943A", rgb: [214, 148, 58] },
  { code: "T10", name: "Butter Gold", hex: "#F5D252", rgb: [245, 210, 82] },
  { code: "T11", name: "Leaf Green", hex: "#4D9E52", rgb: [77, 158, 82] },
  { code: "T12", name: "Pine Moss", hex: "#28593B", rgb: [40, 89, 59] },
  { code: "T13", name: "Mint Sage", hex: "#98D4AA", rgb: [152, 212, 170] },
  { code: "T14", name: "Sky Cerulean", hex: "#499AD8", rgb: [73, 154, 216] },
  { code: "T15", name: "Navy Ink", hex: "#233668", rgb: [35, 54, 104] },
  { code: "T16", name: "Magic Violet", hex: "#8B5CF6", rgb: [139, 92, 246] },
  { code: "T17", name: "Plum Dusk", hex: "#62357A", rgb: [98, 53, 122] },
  { code: "T18", name: "Chestnut", hex: "#7A4832", rgb: [122, 72, 50] },
  { code: "T19", name: "Sand Linen", hex: "#DFC39F", rgb: [223, 195, 159] },
  { code: "T20", name: "Teal Lagoon", hex: "#247F84", rgb: [36, 127, 132] },
];

const CRAFT_SYMBOLS = ["●", "▲", "■", "◆", "★", "+", "×", "○", "▼", "◇", "✦", "❖", "▣", "△", "□", "▽", "◈", "☀", "☾", "⊕"];

export type CraftLegendItem = ThreadShade & { count: number; withSpareCount: number };

export function toCraftPattern(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  opts: { gridCols?: number; maxColors?: number; cellMm?: number } = {},
): {
  cols: number;
  rows: number;
  widthCm: number;
  heightCm: number;
  cells: CraftLegendItem[][];
  legend: CraftLegendItem[];
} {
  const cols = Math.max(12, Math.min(120, opts.gridCols ?? 48));
  const maxColors = Math.max(4, Math.min(OPEN_THREAD_PALETTE.length, opts.maxColors ?? 14));
  const cellMm = opts.cellMm ?? 2.5;
  const cellSize = w / cols;
  const rows = Math.max(8, Math.floor(h / cellSize));

  // Pass 1: assign each cell to nearest full palette color and count frequencies
  const rawIdxGrid: number[][] = [];
  const freq = new Map<number, number>();
  const paletteRgb = OPEN_THREAD_PALETTE.map((t) => t.rgb);

  for (let r = 0; r < rows; r++) {
    const y0 = Math.floor(r * cellSize);
    const y1 = Math.min(h, Math.floor((r + 1) * cellSize));
    const rowIdx: number[] = [];
    for (let c = 0; c < cols; c++) {
      const x0 = Math.floor(c * cellSize);
      const x1 = Math.min(w, Math.floor((c + 1) * cellSize));
      let sr = 0, sg = 0, sb = 0, cnt = 0;
      for (let y = y0; y < Math.max(y0 + 1, y1); y++) {
        for (let x = x0; x < Math.max(x0 + 1, x1); x++) {
          const p = (y * w + x) * 4;
          sr += rgba[p];
          sg += rgba[p + 1];
          sb += rgba[p + 2];
          cnt++;
        }
      }
      const mr = sr / (cnt || 1), mg = sg / (cnt || 1), mb = sb / (cnt || 1);
      let best = 0, bestD = Infinity;
      for (let k = 0; k < paletteRgb.length; k++) {
        const [pr, pg, pb] = paletteRgb[k];
        const d = (mr - pr) ** 2 + (mg - pg) ** 2 + (mb - pb) ** 2;
        if (d < bestD) {
          bestD = d;
          best = k;
        }
      }
      rowIdx.push(best);
      freq.set(best, (freq.get(best) ?? 0) + 1);
    }
    rawIdxGrid.push(rowIdx);
  }

  // Keep top N most frequent thread shades and remap any rare shades to nearest active shade
  const activeIndices = [...freq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxColors)
    .map(([k]) => k);
  const activeSet = new Set(activeIndices);

  const legendMap = new Map<number, CraftLegendItem>();
  activeIndices.forEach((pIdx, symIdx) => {
    const base = OPEN_THREAD_PALETTE[pIdx];
    legendMap.set(pIdx, {
      ...base,
      symbol: CRAFT_SYMBOLS[symIdx % CRAFT_SYMBOLS.length],
      count: 0,
      withSpareCount: 0,
    });
  });

  const cells: CraftLegendItem[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowOut: CraftLegendItem[] = [];
    for (let c = 0; c < cols; c++) {
      let chosenIdx = rawIdxGrid[r][c];
      if (!activeSet.has(chosenIdx)) {
        const [sr, sg, sb] = paletteRgb[chosenIdx];
        let best = activeIndices[0], bestD = Infinity;
        for (const cand of activeIndices) {
          const [cr, cg, cb] = paletteRgb[cand];
          const d = (sr - cr) ** 2 + (sg - cg) ** 2 + (sb - cb) ** 2;
          if (d < bestD) {
            bestD = d;
            best = cand;
          }
        }
        chosenIdx = best;
      }
      const item = legendMap.get(chosenIdx)!;
      item.count++;
      rowOut.push(item);
    }
    cells.push(rowOut);
  }

  const legend = [...legendMap.values()]
    .filter((i) => i.count > 0)
    .map((i) => ({ ...i, withSpareCount: Math.ceil(i.count * 1.1) }))
    .sort((a, b) => b.count - a.count);

  return {
    cols,
    rows,
    widthCm: Number(((cols * cellMm) / 10).toFixed(1)),
    heightCm: Number(((rows * cellMm) / 10).toFixed(1)),
    cells,
    legend,
  };
}
