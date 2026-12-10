import assert from "node:assert/strict";
import test from "node:test";
import {
  buildJpegExifApp1,
  parseDateFromFilename,
  parseImageMetadata,
  shiftExifDateString,
  stripJpegMetadata,
  writeJpegExifFields,
} from "./exifEngine.ts";

// Minimal valid JPEG shell (SOI + APP0 + SOS scan bytes + EOI) for lossless header tests.
function makeTinyJpeg(): Uint8Array {
  return new Uint8Array([
    0xff, 0xd8, // SOI
    0xff, 0xe0, 0x00, 0x07, 0x4a, 0x46, 0x49, 0x46, 0x00, // short APP0
    0xff, 0xda, 0x00, 0x08, 0x01, 0x01, 0x00, 0x00, 0x3f, 0x00, 0x11, 0x22, // SOS + dummy data
    0xff, 0xd9, // EOI
  ]);
}

function makeExifWithGps(): Uint8Array {
  // Build standard EXIF with editable fields, then test GPS-free & full write/strip roundtrip.
  const base = makeTinyJpeg();
  return writeJpegExifFields(base, {
    make: "TestCam",
    model: "PM-1",
    artist: "Shoaib Arif",
    copyright: "2026 CC",
    dateTimeOriginal: "2026:12:06 10:15:30",
    imageDescription: "Sample family portrait",
    orientation: 1,
  });
}

test("writeJpegExifFields and parseImageMetadata round-trip EXIF tags cleanly", () => {
  const jpg = makeExifWithGps();
  const parsed = parseImageMetadata(jpg);
  assert.equal(parsed.format, "jpeg");
  assert.equal(parsed.hasExif, true);
  assert.equal(parsed.editable.make, "TestCam");
  assert.equal(parsed.editable.model, "PM-1");
  assert.equal(parsed.editable.artist, "Shoaib Arif");
  assert.equal(parsed.editable.dateTimeOriginal, "2026:12:06 10:15:30");
  assert.ok(parsed.tags.some((t) => t.key === "Artist" && t.sensitive === "high"));
});

test("stripJpegMetadata preserves SOS+EOI scan bytes losslessly while wiping EXIF", () => {
  const jpg = makeExifWithGps();
  const cleaned = stripJpegMetadata(jpg, { mode: "all", keepIcc: true });
  const parsed = parseImageMetadata(cleaned);
  assert.equal(parsed.hasExif, false);
  assert.equal(parsed.tags.length, 0);
  // Entropy payload FF DA ... FF D9 remains intact
  assert.ok(cleaned.length < jpg.length);
  assert.equal(cleaned[cleaned.length - 2], 0xff);
  assert.equal(cleaned[cleaned.length - 1], 0xd9);
});

test("buildJpegExifApp1 creates non-empty valid Exif header", () => {
  const seg = buildJpegExifApp1({ artist: "Ada", dateTimeOriginal: "2025:01:02 03:04:05" });
  assert.equal(seg[0], 0xff);
  assert.equal(seg[1], 0xe1);
  assert.equal(String.fromCharCode(...seg.subarray(4, 8)), "Exif");
});

test("parseDateFromFilename and shiftExifDateString handle standard album names", () => {
  assert.equal(parseDateFromFilename("IMG_20240312_143022.jpg"), "2024:03:12 14:30:22");
  assert.equal(parseDateFromFilename("holiday-2023-07-04.png"), "2023:07:04 12:00:00");
  assert.equal(parseDateFromFilename("random_file.jpg"), null);
  assert.equal(shiftExifDateString("2024:03:12 23:30:00", 90), "2024:03:13 01:00:00");
  assert.equal(shiftExifDateString("2024:03:12 01:00:00", -120), "2024:03:11 23:00:00");
});
