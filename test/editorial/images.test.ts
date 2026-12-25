import { expect, test } from 'vitest';

import { imageSize } from '@/lib/editorial/image-size';

import { png } from '../support/png.ts';

function jpeg(width: number, height: number) {
  // SOI, an APP0 segment to skip, then SOF0 with the frame size.
  const bytes = Buffer.alloc(2 + 4 + 2 + 19);
  bytes.writeUInt16BE(0xffd8, 0);
  bytes.writeUInt16BE(0xffe0, 2);
  bytes.writeUInt16BE(4, 4);
  bytes.writeUInt16BE(0xffc0, 8);
  bytes.writeUInt16BE(17, 10);
  bytes.writeUInt16BE(height, 13);
  bytes.writeUInt16BE(width, 15);
  return bytes;
}
function webp(kind: 'VP8 ' | 'VP8L' | 'VP8X', width: number, height: number) {
  const bytes = Buffer.alloc(40);
  bytes.write('RIFF', 0);
  bytes.write('WEBP', 8);
  bytes.write(kind, 12);
  if (kind === 'VP8 ') {
    bytes.writeUInt16LE(width, 26);
    bytes.writeUInt16LE(height, 28);
  } else if (kind === 'VP8L') {
    bytes.writeUInt32LE(((width - 1) | ((height - 1) << 14)) >>> 0, 21);
  } else {
    bytes.writeUIntLE(width - 1, 24, 3);
    bytes.writeUIntLE(height - 1, 27, 3);
  }
  return bytes;
}

test('image sizes are read from PNG, JPEG and WebP headers', () => {
  expect(imageSize(png(320, 240))).toStrictEqual({ width: 320, height: 240 });
  expect(imageSize(jpeg(640, 480))).toStrictEqual({ width: 640, height: 480 });
  expect(imageSize(webp('VP8 ', 800, 600))).toStrictEqual({ width: 800, height: 600 });
  expect(imageSize(webp('VP8L', 800, 600))).toStrictEqual({ width: 800, height: 600 });
  expect(imageSize(webp('VP8X', 800, 600))).toStrictEqual({ width: 800, height: 600 });
});

test('other or damaged files have no size instead of failing', () => {
  expect(imageSize(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe(undefined);
  expect(imageSize(Buffer.from('GIF89a'))).toBe(undefined);
  expect(imageSize(Buffer.alloc(0))).toBe(undefined);
  expect(imageSize(png(320, 240).subarray(0, 12))).toBe(undefined);
  // The last byte of the signature.
  expect(imageSize(png(320, 240).fill(0, 7, 8))).toBe(undefined);
  expect(imageSize(png(0, 240))).toBe(undefined);
  expect(imageSize(jpeg(1, 1).subarray(0, 10))).toBe(undefined);
});
