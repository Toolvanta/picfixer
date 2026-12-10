/**
 * Pure TypeScript EXIF / IPTC / XMP / PNG / WebP metadata parser, privacy scanner,
 * and lossless segment editor (does not re-encode JPEG or PNG pixel streams).
 */

export type SensitivityLevel = "high" | "medium" | "none";

export type MetadataTag = {
  group: "Camera" | "Date" | "GPS" | "Author" | "Image" | "Software" | "Other";
  key: string;
  value: string;
  sensitive: SensitivityLevel;
};

export type EditableExifFields = {
  make?: string;
  model?: string;
  software?: string;
  dateTimeOriginal?: string;
  artist?: string;
  copyright?: string;
  imageDescription?: string;
  orientation?: number;
};

export type ParsedMetadata = {
  format: "jpeg" | "png" | "webp" | "unknown";
  hasExif: boolean;
  hasGps: boolean;
  hasXmp: boolean;
  hasIptc: boolean;
  hasIcc: boolean;
  tags: MetadataTag[];
  gpsCoords?: { lat: number; lon: number; altMeters?: number };
  editable: EditableExifFields;
};

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ bytes[i]) & 0xff];
  }
  return (c ^ 0xffffffff) >>> 0;
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  const end = Math.min(bytes.length, start + len);
  let out = "";
  for (let i = start; i < end; i++) {
    const ch = bytes[i];
    if (ch === 0) break;
    out += ch >= 32 && ch <= 126 ? String.fromCharCode(ch) : " ";
  }
  return out.trim();
}

function u16(b: Uint8Array, off: number, le: boolean): number {
  return le ? b[off] | (b[off + 1] << 8) : (b[off] << 8) | b[off + 1];
}

function u32(b: Uint8Array, off: number, le: boolean): number {
  return le
    ? (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0
    : ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0;
}

function w16(b: Uint8Array, off: number, val: number, le: boolean) {
  if (le) {
    b[off] = val & 0xff;
    b[off + 1] = (val >>> 8) & 0xff;
  } else {
    b[off] = (val >>> 8) & 0xff;
    b[off + 1] = val & 0xff;
  }
}

function w32(b: Uint8Array, off: number, val: number, le: boolean) {
  if (le) {
    b[off] = val & 0xff;
    b[off + 1] = (val >>> 8) & 0xff;
    b[off + 2] = (val >>> 16) & 0xff;
    b[off + 3] = (val >>> 24) & 0xff;
  } else {
    b[off] = (val >>> 24) & 0xff;
    b[off + 1] = (val >>> 16) & 0xff;
    b[off + 2] = (val >>> 8) & 0xff;
    b[off + 3] = val & 0xff;
  }
}

const TAG_NAMES: Record<number, { name: string; group: MetadataTag["group"]; sensitive?: SensitivityLevel }> = {
  0x010e: { name: "ImageDescription", group: "Image" },
  0x010f: { name: "Make", group: "Camera", sensitive: "medium" },
  0x0110: { name: "Model", group: "Camera", sensitive: "medium" },
  0x0112: { name: "Orientation", group: "Image" },
  0x0131: { name: "Software", group: "Software", sensitive: "medium" },
  0x0132: { name: "DateTime", group: "Date" },
  0x013b: { name: "Artist", group: "Author", sensitive: "high" },
  0x8298: { name: "Copyright", group: "Author", sensitive: "medium" },
  0x829a: { name: "ExposureTime", group: "Camera" },
  0x829d: { name: "FNumber", group: "Camera" },
  0x8827: { name: "ISOSpeedRatings", group: "Camera" },
  0x9003: { name: "DateTimeOriginal", group: "Date" },
  0x9004: { name: "DateTimeDigitized", group: "Date" },
  0x920a: { name: "FocalLength", group: "Camera" },
  0xa420: { name: "ImageUniqueID", group: "Other", sensitive: "high" },
  0xa430: { name: "CameraOwnerName", group: "Author", sensitive: "high" },
  0xa431: { name: "BodySerialNumber", group: "Camera", sensitive: "high" },
  0xa433: { name: "LensMake", group: "Camera" },
  0xa434: { name: "LensModel", group: "Camera" },
  0xa435: { name: "LensSerialNumber", group: "Camera", sensitive: "high" },
};

const TYPE_SIZES: Record<number, number> = {
  1: 1,
  2: 1,
  3: 2,
  4: 4,
  5: 8,
  7: 1,
  9: 4,
  10: 8,
};

function readRational(tiff: Uint8Array, off: number, le: boolean, signed = false): number | null {
  if (off + 8 > tiff.length) return null;
  let num = u32(tiff, off, le);
  let den = u32(tiff, off + 4, le);
  if (signed) {
    num = num | 0;
    den = den | 0;
  }
  if (den === 0) return null;
  return num / den;
}

function readTagValue(tiff: Uint8Array, entryOff: number, le: boolean): { text: string; nums: number[] } {
  const type = u16(tiff, entryOff + 2, le);
  const count = u32(tiff, entryOff + 4, le);
  const unitSize = TYPE_SIZES[type] ?? 1;
  const totalBytes = count * unitSize;
  const valOff = totalBytes <= 4 ? entryOff + 8 : u32(tiff, entryOff + 8, le);
  if (valOff + totalBytes > tiff.length) return { text: "", nums: [] };

  if (type === 2) {
    return { text: readAscii(tiff, valOff, count), nums: [] };
  }
  if (type === 3) {
    const nums: number[] = [];
    for (let i = 0; i < Math.min(count, 8); i++) nums.push(u16(tiff, valOff + i * 2, le));
    return { text: nums.join(", "), nums };
  }
  if (type === 4) {
    const nums: number[] = [];
    for (let i = 0; i < Math.min(count, 8); i++) nums.push(u32(tiff, valOff + i * 4, le));
    return { text: nums.join(", "), nums };
  }
  if (type === 5 || type === 10) {
    const nums: number[] = [];
    for (let i = 0; i < Math.min(count, 4); i++) {
      const r = readRational(tiff, valOff + i * 8, le, type === 10);
      if (r !== null) nums.push(r);
    }
    const text = nums.map((n) => (Number.isInteger(n) ? String(n) : n.toFixed(4).replace(/0+$/, "").replace(/\.$/, ""))).join(" ");
    return { text, nums };
  }
  return { text: `(${count} bytes)`, nums: [] };
}

function dmsToDecimal(dms: number[], ref: string): number | undefined {
  if (dms.length < 3) return undefined;
  const mag = Math.abs(dms[0]) + dms[1] / 60 + dms[2] / 3600;
  if (!Number.isFinite(mag)) return undefined;
  return ref === "S" || ref === "W" ? -mag : mag;
}

export function parseTiffExif(tiff: Uint8Array): {
  tags: MetadataTag[];
  gpsCoords?: { lat: number; lon: number; altMeters?: number };
  editable: EditableExifFields;
  hasGps: boolean;
} {
  const tags: MetadataTag[] = [];
  const editable: EditableExifFields = {};
  if (tiff.length < 8) return { tags, editable, hasGps: false };

  const byteOrder = readAscii(tiff, 0, 2);
  const le = byteOrder === "II";
  if (!le && byteOrder !== "MM") return { tags, editable, hasGps: false };

  const ifd0Off = u32(tiff, 4, le);
  let exifIfdOff = 0;
  let gpsIfdOff = 0;

  const parseIfd = (off: number, cb: (tag: number, entryOff: number) => void) => {
    if (off <= 0 || off + 2 > tiff.length) return;
    const count = u16(tiff, off, le);
    const maxEntries = Math.min(count, Math.floor((tiff.length - off - 2) / 12));
    for (let i = 0; i < maxEntries; i++) {
      const eOff = off + 2 + i * 12;
      const tag = u16(tiff, eOff, le);
      cb(tag, eOff);
    }
  };

  parseIfd(ifd0Off, (tag, eOff) => {
    if (tag === 0x8769) {
      exifIfdOff = u32(tiff, eOff + 8, le);
      return;
    }
    if (tag === 0x8825) {
      gpsIfdOff = u32(tiff, eOff + 8, le);
      return;
    }
    const { text, nums } = readTagValue(tiff, eOff, le);
    if (!text) return;
    const info = TAG_NAMES[tag];
    if (tag === 0x010f) editable.make = text;
    if (tag === 0x0110) editable.model = text;
    if (tag === 0x0131) editable.software = text;
    if (tag === 0x013b) editable.artist = text;
    if (tag === 0x8298) editable.copyright = text;
    if (tag === 0x010e) editable.imageDescription = text;
    if (tag === 0x0112 && nums[0]) editable.orientation = nums[0];
    if (tag === 0x0132 && !editable.dateTimeOriginal) editable.dateTimeOriginal = text;
    if (info) {
      tags.push({ group: info.group, key: info.name, value: text, sensitive: info.sensitive ?? "none" });
    }
  });

  if (exifIfdOff) {
    parseIfd(exifIfdOff, (tag, eOff) => {
      const { text } = readTagValue(tiff, eOff, le);
      if (!text) return;
      const info = TAG_NAMES[tag];
      if (tag === 0x9003) editable.dateTimeOriginal = text;
      if (info) {
        tags.push({ group: info.group, key: info.name, value: text, sensitive: info.sensitive ?? "none" });
      }
    });
  }

  let hasGps = false;
  let latRef = "N";
  let lonRef = "E";
  let latArr: number[] = [];
  let lonArr: number[] = [];
  let altVal: number | undefined;
  let altRef = 0;

  if (gpsIfdOff) {
    parseIfd(gpsIfdOff, (tag, eOff) => {
      hasGps = true;
      const { text, nums } = readTagValue(tiff, eOff, le);
      if (tag === 1 && text) latRef = text.slice(0, 1).toUpperCase();
      if (tag === 2) latArr = nums;
      if (tag === 3 && text) lonRef = text.slice(0, 1).toUpperCase();
      if (tag === 4) lonArr = nums;
      if (tag === 5 && nums.length) altRef = nums[0];
      if (tag === 6 && nums.length) altVal = nums[0] * (altRef === 1 ? -1 : 1);
      if (tag === 7 && text) tags.push({ group: "GPS", key: "GPSTimeStamp", value: text, sensitive: "high" });
      if (tag === 29 && text) tags.push({ group: "GPS", key: "GPSDateStamp", value: text, sensitive: "high" });
    });
  }

  const lat = dmsToDecimal(latArr, latRef);
  const lon = dmsToDecimal(lonArr, lonRef);
  let gpsCoords: ParsedMetadata["gpsCoords"];
  if (lat !== undefined && lon !== undefined) {
    gpsCoords = { lat: Number(lat.toFixed(6)), lon: Number(lon.toFixed(6)), altMeters: altVal };
    tags.push({ group: "GPS", key: "GPSLatitude", value: `${gpsCoords.lat} (${latRef})`, sensitive: "high" });
    tags.push({ group: "GPS", key: "GPSLongitude", value: `${gpsCoords.lon} (${lonRef})`, sensitive: "high" });
    if (altVal !== undefined) {
      tags.push({ group: "GPS", key: "GPSAltitude", value: `${altVal.toFixed(1)} m`, sensitive: "medium" });
    }
  } else if (hasGps) {
    tags.push({ group: "GPS", key: "GPSBlockPresent", value: "GPS IFD header detected", sensitive: "high" });
  }

  return { tags, gpsCoords, editable, hasGps };
}

export function detectImageFormat(bytes: Uint8Array): ParsedMetadata["format"] {
  if (bytes.length >= 2 && bytes[0] === 0xff && bytes[1] === 0xd8) return "jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "webp";
  }
  return "unknown";
}

export function parseImageMetadata(bytes: Uint8Array): ParsedMetadata {
  const format = detectImageFormat(bytes);
  const result: ParsedMetadata = {
    format,
    hasExif: false,
    hasGps: false,
    hasXmp: false,
    hasIptc: false,
    hasIcc: false,
    tags: [],
    editable: {},
  };

  if (format === "jpeg") {
    let i = 2;
    while (i + 3 < bytes.length) {
      if (bytes[i] !== 0xff) break;
      const marker = bytes[i + 1];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
        i += 2;
        continue;
      }
      const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
      if (segLen < 2 || i + 2 + segLen > bytes.length) break;
      const segData = bytes.subarray(i + 4, i + 2 + segLen);

      if (marker === 0xe1 && segData.length > 6 && readAscii(segData, 0, 6) === "Exif") {
        result.hasExif = true;
        const parsed = parseTiffExif(segData.subarray(6));
        result.tags.push(...parsed.tags);
        result.hasGps = parsed.hasGps;
        result.gpsCoords = parsed.gpsCoords;
        Object.assign(result.editable, parsed.editable);
      } else if (marker === 0xe1 && readAscii(segData, 0, 29).includes("ns.adobe.com/xap")) {
        result.hasXmp = true;
        result.tags.push({ group: "Other", key: "XMP Packet", value: `${segData.length} bytes`, sensitive: "medium" });
      } else if (marker === 0xed) {
        result.hasIptc = true;
        result.tags.push({ group: "Author", key: "IPTC / IRB", value: `${segData.length} bytes`, sensitive: "medium" });
      } else if (marker === 0xe2 && readAscii(segData, 0, 12).startsWith("ICC_PROFILE")) {
        result.hasIcc = true;
      } else if (marker === 0xfe) {
        const com = readAscii(segData, 0, Math.min(200, segData.length));
        if (com) result.tags.push({ group: "Other", key: "JPEGComment", value: com, sensitive: "none" });
      }
      i += 2 + segLen;
    }
  } else if (format === "png") {
    let pos = 8;
    while (pos + 12 <= bytes.length) {
      const len = u32(bytes, pos, false);
      const type = readAscii(bytes, pos + 4, 4);
      const dataStart = pos + 8;
      const dataEnd = dataStart + len;
      if (dataEnd + 4 > bytes.length) break;
      const chunkData = bytes.subarray(dataStart, dataEnd);
      if (type === "eXIf") {
        result.hasExif = true;
        const parsed = parseTiffExif(chunkData);
        result.tags.push(...parsed.tags);
        result.hasGps = parsed.hasGps;
        result.gpsCoords = parsed.gpsCoords;
        Object.assign(result.editable, parsed.editable);
      } else if (type === "tEXt" || type === "iTXt") {
        const str = readAscii(chunkData, 0, Math.min(240, chunkData.length));
        if (str.includes("ns.adobe.com/xap") || str.includes("XML:com.adobe.xmp")) result.hasXmp = true;
        const parts = str.split(" ");
        result.tags.push({
          group: "Other",
          key: `PNG:${type} (${parts[0] || "text"})`,
          value: str.slice(0, 120),
          sensitive: /author|gps|location|comment|software/i.test(str) ? "medium" : "none",
        });
      } else if (type === "iCCP") {
        result.hasIcc = true;
      }
      if (type === "IEND") break;
      pos = dataEnd + 4;
    }
  } else if (format === "webp") {
    let pos = 12;
    while (pos + 8 <= bytes.length) {
      const id = readAscii(bytes, pos, 4);
      const len = u32(bytes, pos + 4, true);
      const dataStart = pos + 8;
      const dataEnd = Math.min(bytes.length, dataStart + len);
      const chunkData = bytes.subarray(dataStart, dataEnd);
      if (id === "EXIF") {
        result.hasExif = true;
        const tiff = readAscii(chunkData, 0, 6) === "Exif" ? chunkData.subarray(6) : chunkData;
        const parsed = parseTiffExif(tiff);
        result.tags.push(...parsed.tags);
        result.hasGps = parsed.hasGps;
        result.gpsCoords = parsed.gpsCoords;
        Object.assign(result.editable, parsed.editable);
      } else if (id === "XMP ") {
        result.hasXmp = true;
        result.tags.push({ group: "Other", key: "XMP Packet", value: `${len} bytes`, sensitive: "medium" });
      } else if (id === "ICCP") {
        result.hasIcc = true;
      }
      pos = dataStart + len + (len % 2);
    }
  }

  return result;
}

/** Losslessly zero out GPS IFD pointer inside a TIFF buffer so all non-GPS tags survive untouched. */
function scrubGpsFromTiffInPlace(tiff: Uint8Array): boolean {
  if (tiff.length < 8) return false;
  const byteOrder = readAscii(tiff, 0, 2);
  const le = byteOrder === "II";
  if (!le && byteOrder !== "MM") return false;
  const ifd0Off = u32(tiff, 4, le);
  if (ifd0Off <= 0 || ifd0Off + 2 > tiff.length) return false;

  const count = u16(tiff, ifd0Off, le);
  const kept: Uint8Array[] = [];
  let removed = false;
  let gpsOff = 0;

  for (let i = 0; i < count; i++) {
    const eOff = ifd0Off + 2 + i * 12;
    if (eOff + 12 > tiff.length) break;
    const tag = u16(tiff, eOff, le);
    if (tag === 0x8825) {
      gpsOff = u32(tiff, eOff + 8, le);
      removed = true;
      continue;
    }
    kept.push(tiff.slice(eOff, eOff + 12));
  }

  if (!removed) return false;

  // Overwrite GPS IFD values with zeros so coordinates are gone even on raw binary inspection.
  if (gpsOff > 0 && gpsOff + 2 <= tiff.length) {
    const gpsCount = u16(tiff, gpsOff, le);
    for (let i = 0; i < gpsCount; i++) {
      const ge = gpsOff + 2 + i * 12;
      if (ge + 12 > tiff.length) break;
      const gType = u16(tiff, ge + 2, le);
      const gCnt = u32(tiff, ge + 4, le);
      const gLen = gCnt * (TYPE_SIZES[gType] ?? 1);
      if (gLen > 4) {
        const ptr = u32(tiff, ge + 8, le);
        if (ptr + gLen <= tiff.length) tiff.fill(0, ptr, ptr + gLen);
      }
      tiff.fill(0, ge, ge + 12);
    }
  }

  // Rewrite compacted IFD0 entries + nextIFDOffset (zero padding on trailing deleted slot).
  w16(tiff, ifd0Off, kept.length, le);
  kept.forEach((entry, idx) => entry.forEach((b, k) => (tiff[ifd0Off + 2 + idx * 12 + k] = b)));
  const origNextOff = u32(tiff, ifd0Off + 2 + count * 12, le);
  w32(tiff, ifd0Off + 2 + kept.length * 12, origNextOff, le);
  const tailStart = ifd0Off + 2 + kept.length * 12 + 4;
  const tailEnd = ifd0Off + 2 + count * 12 + 4;
  if (tailEnd <= tiff.length && tailStart < tailEnd) tiff.fill(0, tailStart, tailEnd);
  return true;
}

/** Strip JPEG metadata segments losslessly (without touching compressed entropy data). */
export function stripJpegMetadata(
  bytes: Uint8Array,
  opts: { mode: "all" | "gps-only"; keepIcc?: boolean } = { mode: "all", keepIcc: true },
): Uint8Array {
  if (detectImageFormat(bytes) !== "jpeg") return bytes;
  const outChunks: Uint8Array[] = [bytes.subarray(0, 2)]; // SOI 0xFFD8
  let i = 2;

  while (i + 1 < bytes.length) {
    if (bytes[i] !== 0xff) {
      outChunks.push(bytes.subarray(i));
      break;
    }
    const marker = bytes[i + 1];
    if (marker === 0xda) {
      // SOS + compressed bitstream up to EOI: keep byte-for-byte intact.
      outChunks.push(bytes.subarray(i));
      break;
    }
    if (marker === 0xd9) {
      outChunks.push(bytes.subarray(i, i + 2));
      break;
    }
    if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
      outChunks.push(bytes.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (i + 3 >= bytes.length) {
      outChunks.push(bytes.subarray(i));
      break;
    }
    const segLen = (bytes[i + 2] << 8) | bytes[i + 3];
    if (segLen < 2 || i + 2 + segLen > bytes.length) {
      outChunks.push(bytes.subarray(i));
      break;
    }
    const segEnd = i + 2 + segLen;
    const segData = bytes.subarray(i + 4, segEnd);

    if (opts.mode === "all") {
      const isExifOrXmp = marker === 0xe1;
      const isIptc = marker === 0xed;
      const isComment = marker === 0xfe;
      const isIcc = marker === 0xe2 && readAscii(segData, 0, 12).startsWith("ICC_PROFILE");
      if (isExifOrXmp || isIptc || isComment || (marker === 0xe2 && !opts.keepIcc && isIcc)) {
        i = segEnd;
        continue;
      }
      outChunks.push(bytes.subarray(i, segEnd));
    } else {
      // gps-only mode: scrub GPS IFD from APP1 Exif; strip XMP GPS tags inside APP1 XMP if present.
      if (marker === 0xe1 && segData.length > 6 && readAscii(segData, 0, 6) === "Exif") {
        const copy = bytes.slice(i, segEnd);
        scrubGpsFromTiffInPlace(copy.subarray(10)); // skip FF E1 len(2) "Exif\0\0"(6)
        outChunks.push(copy);
      } else {
        outChunks.push(bytes.subarray(i, segEnd));
      }
    }
    i = segEnd;
  }

  const total = outChunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of outChunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

/** Losslessly strip text/EXIF metadata chunks from PNG bytes while preserving pixels. */
export function stripPngMetadata(bytes: Uint8Array): Uint8Array {
  if (detectImageFormat(bytes) !== "png") return bytes;
  const outChunks: Uint8Array[] = [bytes.subarray(0, 8)];
  let pos = 8;
  while (pos + 12 <= bytes.length) {
    const len = u32(bytes, pos, false);
    const type = readAscii(bytes, pos + 4, 4);
    const end = pos + 12 + len;
    if (end > bytes.length) break;
    if (!["eXIf", "tEXt", "iTXt", "zTXt"].includes(type)) {
      outChunks.push(bytes.subarray(pos, end));
    }
    pos = end;
    if (type === "IEND") break;
  }
  const total = outChunks.reduce((s, c) => s + c.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of outChunks) {
    out.set(c, off);
    off += c.length;
  }
  return out;
}

function encodeAsciiNull(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length + 1);
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    bytes[i] = c >= 32 && c <= 126 ? c : 63;
  }
  bytes[text.length] = 0;
  return bytes;
}

/** Build a crisp APP1 Exif segment (`FF E1 ... Exif\0\0 ...`) from edited fields. */
export function buildJpegExifApp1(fields: EditableExifFields): Uint8Array {
  const ifd0Tags: { tag: number; type: number; count: number; data: Uint8Array; inlineVal?: number }[] = [];
  const exifTags: { tag: number; type: number; count: number; data: Uint8Array; inlineVal?: number }[] = [];

  const pushStr = (arr: typeof ifd0Tags, tag: number, str?: string) => {
    if (!str || !str.trim()) return;
    const d = encodeAsciiNull(str.trim());
    arr.push({ tag, type: 2, count: d.length, data: d });
  };

  pushStr(ifd0Tags, 0x010e, fields.imageDescription);
  pushStr(ifd0Tags, 0x010f, fields.make);
  pushStr(ifd0Tags, 0x0110, fields.model);
  if (fields.orientation && fields.orientation >= 1 && fields.orientation <= 8) {
    ifd0Tags.push({ tag: 0x0112, type: 3, count: 1, data: new Uint8Array(0), inlineVal: fields.orientation });
  }
  pushStr(ifd0Tags, 0x0131, fields.software);
  pushStr(ifd0Tags, 0x0132, fields.dateTimeOriginal);
  pushStr(ifd0Tags, 0x013b, fields.artist);
  pushStr(ifd0Tags, 0x8298, fields.copyright);

  pushStr(exifTags, 0x9003, fields.dateTimeOriginal);
  pushStr(exifTags, 0x9004, fields.dateTimeOriginal);

  if (exifTags.length > 0) {
    ifd0Tags.push({ tag: 0x8769, type: 4, count: 1, data: new Uint8Array(0), inlineVal: 0 });
  }

  ifd0Tags.sort((a, b) => a.tag - b.tag);
  exifTags.sort((a, b) => a.tag - b.tag);

  const ifd0Offset = 8;
  const ifd0Size = 2 + ifd0Tags.length * 12 + 4;
  const exifOffset = ifd0Offset + ifd0Size;
  const exifSize = exifTags.length > 0 ? 2 + exifTags.length * 12 + 4 : 0;

  let dataCursor = exifOffset + exifSize;
  const dataBlocks: Uint8Array[] = [];
  const resolveOffsets = (list: typeof ifd0Tags) =>
    list.map((entry) => {
      if (entry.tag === 0x8769) return exifOffset;
      if (entry.data.length === 0) return entry.inlineVal ?? 0;
      if (entry.data.length <= 4) {
        let packed = 0;
        for (let k = 0; k < entry.data.length; k++) packed |= entry.data[k] << (k * 8);
        return packed >>> 0;
      }
      const off = dataCursor;
      dataBlocks.push(entry.data);
      dataCursor += entry.data.length + (entry.data.length % 2);
      if (entry.data.length % 2) dataBlocks.push(new Uint8Array([0]));
      return off;
    });

  const ifd0Vals = resolveOffsets(ifd0Tags);
  const exifVals = resolveOffsets(exifTags);

  const tiff = new Uint8Array(dataCursor);
  // Little-endian TIFF header "II", 42, IFD0 @ 8
  tiff[0] = 0x49;
  tiff[1] = 0x49;
  w16(tiff, 2, 42, true);
  w32(tiff, 4, ifd0Offset, true);

  const writeIfd = (off: number, list: typeof ifd0Tags, vals: number[]) => {
    w16(tiff, off, list.length, true);
    list.forEach((e, idx) => {
      const eo = off + 2 + idx * 12;
      w16(tiff, eo, e.tag, true);
      w16(tiff, eo + 2, e.type, true);
      w32(tiff, eo + 4, e.count, true);
      w32(tiff, eo + 8, vals[idx], true);
    });
    w32(tiff, off + 2 + list.length * 12, 0, true);
  };

  writeIfd(ifd0Offset, ifd0Tags, ifd0Vals);
  if (exifTags.length > 0) writeIfd(exifOffset, exifTags, exifVals);

  let writePtr = exifOffset + exifSize;
  for (const blk of dataBlocks) {
    tiff.set(blk, writePtr);
    writePtr += blk.length;
  }

  const segLen = 2 + 6 + tiff.length;
  const app1 = new Uint8Array(2 + segLen);
  app1[0] = 0xff;
  app1[1] = 0xe1;
  w16(app1, 2, segLen, false);
  app1[4] = 0x45; // E
  app1[5] = 0x78; // x
  app1[6] = 0x69; // i
  app1[7] = 0x66; // f
  app1[8] = 0;
  app1[9] = 0;
  app1.set(tiff, 10);
  return app1;
}

/** Replace or insert APP1 Exif cleanly inside a JPEG without re-encoding pixels. */
export function writeJpegExifFields(bytes: Uint8Array, fields: EditableExifFields): Uint8Array {
  if (detectImageFormat(bytes) !== "jpeg") return bytes;
  const clean = stripJpegMetadata(bytes, { mode: "all", keepIcc: true });
  const app1 = buildJpegExifApp1(fields);
  const out = new Uint8Array(clean.length + app1.length);
  out.set(clean.subarray(0, 2), 0);
  out.set(app1, 2);
  out.set(clean.subarray(2), 2 + app1.length);
  return out;
}

/** Update PNG pHYs/tEXt isn't EXIF-compatible across all viewers; keep PNG chunk helper for CRC safety. */
export function buildPngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  w32(out, 0, data.length, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  w32(out, 8 + data.length, crc, false);
  return out;
}

/** Parse capture date from common camera filenames like IMG_20240312_143022.jpg or 2024-03-12. */
export function parseDateFromFilename(filename: string): string | null {
  const mFull = filename.match(/(20\d{2}|19\d{2})[-_]?(\d{2})[-_]?(\d{2})[-_ ]?(\d{2})[-_]?(\d{2})[-_]?(\d{2})/);
  if (mFull) {
    const [, y, mo, d, h, mi, s] = mFull;
    if (+mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31 && +h <= 23 && +mi <= 59 && +s <= 59) {
      return `${y}:${mo}:${d} ${h}:${mi}:${s}`;
    }
  }
  const mDate = filename.match(/(20\d{2}|19\d{2})[-_]?(\d{2})[-_]?(\d{2})/);
  if (mDate) {
    const [, y, mo, d] = mDate;
    if (+mo >= 1 && +mo <= 12 && +d >= 1 && +d <= 31) {
      return `${y}:${mo}:${d} 12:00:00`;
    }
  }
  return null;
}

/** Shift an EXIF timestamp `"YYYY:MM:DD HH:MM:SS"` by signed minutes. */
export function shiftExifDateString(exifDate: string, offsetMinutes: number): string | null {
  const m = exifDate.trim().match(/^(\d{4}):(\d{2}):(\d{2})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (!m) return null;
  const dt = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
  if (Number.isNaN(dt.getTime())) return null;
  dt.setUTCMinutes(dt.getUTCMinutes() + offsetMinutes);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${dt.getUTCFullYear()}:${pad(dt.getUTCMonth() + 1)}:${pad(dt.getUTCDate())} ${pad(dt.getUTCHours())}:${pad(dt.getUTCMinutes())}:${pad(dt.getUTCSeconds())}`;
}
