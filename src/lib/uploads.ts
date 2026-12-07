// Keep image parsing safe in Cloudflare Workers: native sharp is loaded only
// when handling legacy non-JPEG uploads on Node.js.
function stripJpegMetadata(input: Buffer) {
  if (input.length < 4 || input[0] !== 0xff || input[1] !== 0xd8)
    throw Error("Use a JPEG, PNG or WebP image");
  const chunks: Buffer[] = [input.subarray(0, 2)];
  let offset = 2;
  let foundFrame = false;
  let width = 0;
  let height = 0;
  while (offset + 4 <= input.length) {
    if (input[offset] !== 0xff) throw Error("Invalid JPEG structure");
    const start = offset;
    while (input[offset] === 0xff) offset++;
    const marker = input[offset++];
    if (marker === 0xda) {
      if (!foundFrame || input.length < offset + 2)
        throw Error("Invalid JPEG image");
      const tail = input.subarray(start);
      if (tail[tail.length - 2] !== 0xff || tail[tail.length - 1] !== 0xd9)
        throw Error("Incomplete JPEG image");
      chunks.push(tail);
      return Buffer.concat(chunks);
    }
    if (marker === 0xd9) throw Error("Invalid JPEG image");
    const length = input.readUInt16BE(offset);
    if (length < 2 || offset + length > input.length)
      throw Error("Invalid JPEG segment");
    if ([0xc0, 0xc1, 0xc2, 0xc3].includes(marker)) {
      if (length < 7) throw Error("Invalid JPEG dimensions");
      height = input.readUInt16BE(offset + 3);
      width = input.readUInt16BE(offset + 5);
      if (!height || !width || height * width > 25_000_000)
        throw Error("Image dimensions exceed allowed limit");
      foundFrame = true;
    }
    // Strip EXIF, XMP, ICC and comment payloads. Retain JPEG coding tables.
    if (!((marker >= 0xe0 && marker <= 0xef) || marker === 0xfe))
      chunks.push(input.subarray(start, offset + length));
    offset += length;
  }
  throw Error("Invalid JPEG data");
}

export async function sanitizeImage(input: Buffer) {
  if (input.length > 5_000_000) throw Error("Maximum image size is 5 MB");
  const jpeg = input.length > 3 && input[0] === 255 && input[1] === 216 && input[2] === 255;
  if (jpeg) return stripJpegMetadata(input);
  const png = input.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  const webp = input.subarray(0, 4).toString() === "RIFF" && input.subarray(8, 12).toString() === "WEBP";
  if (!png && !webp) throw Error("Use a JPEG, PNG or WebP image");
  // Legacy non-JPEG callers still work on Node.js. On Workers, upload forms
  // should convert to JPEG in the browser to avoid native sharp imports.
  try {
    const { default: sharp } = await import("sharp");
    return await sharp(input, { limitInputPixels: 25_000_000, animated: false })
      .rotate()
      .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 85 })
      .toBuffer();
  } catch {
    throw Error("حوّل الصورة إلى JPG أو استخدم رفع الصور من لوحة الإدارة.");
  }
}
