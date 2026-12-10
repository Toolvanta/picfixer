/**
 * LSB image steganography for PNG RGB channels + optional WebCrypto AES-GCM encryption.
 * Note: Alpha channel is left untouched (255/original) to prevent browser premultiplication loss.
 */

const MAGIC = [0x50, 0x4d, 0x53, 0x54]; // "PMST"
const HEADER_BYTES = 10; // 4 magic + 1 flags + 4 payloadLen + 1 checksum

function checksum8(data: Uint8Array): number {
  let s = 0;
  for (let i = 0; i < data.length; i++) s = (s + data[i]) & 0xff;
  return s;
}

export function stegoCapacityBytes(width: number, height: number): number {
  const totalBits = width * height * 3;
  const maxBytes = Math.floor(totalBits / 8) - HEADER_BYTES;
  return Math.max(0, maxBytes);
}

async function deriveAesKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return globalThis.crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as unknown as BufferSource, iterations: 60000, hash: "SHA-256" },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function buildStegoPayload(message: string, password?: string): Promise<Uint8Array> {
  const plain = new TextEncoder().encode(message);
  let flags = 0;
  let body: Uint8Array;

  if (password && password.length > 0) {
    flags = 1;
    const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(password, salt);
    const cipherBuf = await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      plain as unknown as BufferSource,
    );
    const cipher = new Uint8Array(cipherBuf);
    body = new Uint8Array(16 + 12 + cipher.length);
    body.set(salt, 0);
    body.set(iv, 16);
    body.set(cipher, 28);
  } else {
    body = plain;
  }

  const packet = new Uint8Array(HEADER_BYTES + body.length);
  packet[0] = MAGIC[0];
  packet[1] = MAGIC[1];
  packet[2] = MAGIC[2];
  packet[3] = MAGIC[3];
  packet[4] = flags;
  packet[5] = (body.length >>> 24) & 0xff;
  packet[6] = (body.length >>> 16) & 0xff;
  packet[7] = (body.length >>> 8) & 0xff;
  packet[8] = body.length & 0xff;
  packet[9] = checksum8(body);
  packet.set(body, HEADER_BYTES);
  return packet;
}

export function embedPacketInRgba(rgba: Uint8ClampedArray, width: number, height: number, packet: Uint8Array): Uint8ClampedArray {
  const maxTotal = Math.floor((width * height * 3) / 8);
  if (packet.length > maxTotal) {
    throw new Error(`Message is ${packet.length} bytes, but image capacity is ${maxTotal} bytes. Choose a larger PNG or shorter text.`);
  }
  const out = new Uint8ClampedArray(rgba);
  const totalBits = packet.length * 8;
  let bitIdx = 0;

  for (let p = 0; p < out.length && bitIdx < totalBits; p += 4) {
    // Ensure alpha stays fully opaque on encoded pixels so browsers never alter RGB via premultiplication.
    if (out[p + 3] === 0) out[p + 3] = 255;
    for (let ch = 0; ch < 3 && bitIdx < totalBits; ch++) {
      const byteVal = packet[bitIdx >>> 3];
      const bit = (byteVal >>> (7 - (bitIdx & 7))) & 1;
      out[p + ch] = (out[p + ch] & 0xfe) | bit;
      bitIdx++;
    }
  }
  return out;
}

export async function extractMessageFromRgba(
  rgba: Uint8ClampedArray,
  password?: string,
): Promise<{ encrypted: boolean; message: string }> {
  const totalBytesAvailable = Math.floor(((rgba.length / 4) * 3) / 8);
  if (totalBytesAvailable < HEADER_BYTES) {
    throw new Error("No hidden Photo Magic message was found in this image.");
  }

  const readBytes = (byteCount: number, byteOffset = 0): Uint8Array => {
    const out = new Uint8Array(byteCount);
    let bitIdx = byteOffset * 8;
    const endBit = bitIdx + byteCount * 8;
    let p = Math.floor(bitIdx / 3) * 4;
    let ch = bitIdx % 3;
    while (bitIdx < endBit && p + ch < rgba.length) {
      const bit = rgba[p + ch] & 1;
      const outByte = Math.floor((bitIdx - byteOffset * 8) / 8);
      const outBitPos = 7 - ((bitIdx - byteOffset * 8) & 7);
      out[outByte] |= bit << outBitPos;
      bitIdx++;
      ch++;
      if (ch === 3) {
        ch = 0;
        p += 4;
      }
    }
    return out;
  };

  const hdr = readBytes(HEADER_BYTES, 0);
  if (hdr[0] !== MAGIC[0] || hdr[1] !== MAGIC[1] || hdr[2] !== MAGIC[2] || hdr[3] !== MAGIC[3]) {
    throw new Error("No hidden Photo Magic message found. Remember: re-saving as JPG removes hidden LSB bits.");
  }
  const flags = hdr[4];
  const len = ((hdr[5] << 24) | (hdr[6] << 16) | (hdr[7] << 8) | hdr[8]) >>> 0;
  if (len + HEADER_BYTES > totalBytesAvailable) {
    throw new Error("Hidden message header is corrupted or truncated.");
  }
  const body = readBytes(len, HEADER_BYTES);
  if (checksum8(body) !== hdr[9]) {
    throw new Error("Hidden message checksum failed. The PNG pixels may have been re-encoded.");
  }

  if ((flags & 1) === 1) {
    if (!password) {
      throw new Error("This hidden message is password-protected. Enter the password to unlock it.");
    }
    if (body.length < 28) throw new Error("Encrypted payload is malformed.");
    const salt = body.subarray(0, 16);
    const iv = body.subarray(16, 28);
    const cipher = body.subarray(28);
    try {
      const key = await deriveAesKey(password, salt);
      const plainBuf = await globalThis.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: iv as unknown as BufferSource },
        key,
        cipher as unknown as BufferSource,
      );
      return { encrypted: true, message: new TextDecoder().decode(plainBuf) };
    } catch {
      throw new Error("Incorrect password for this hidden message.");
    }
  }

  return { encrypted: false, message: new TextDecoder().decode(body) };
}
