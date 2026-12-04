import { mkdirSync, writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})

function crc32(buffer) {
  let c = 0xffffffff
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length, 0)
  const typeBuffer = Buffer.from(type, 'ascii')
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0)
  return Buffer.concat([length, typeBuffer, data, crc])
}

function pixel(size, x, y) {
  const nx = x / size
  const ny = y / size

  const inEllipse = (cx, cy, rx, ry) => ((nx - cx) / rx) ** 2 + ((ny - cy) / ry) ** 2 <= 1

  if (nx >= 0.43 && nx <= 0.57 && ny >= 0.52 && ny <= 0.81) return [245, 233, 223]
  if (nx >= 0.492 && nx <= 0.508 && ny >= 0.45 && ny <= 0.54) return [18, 11, 26]
  if (inEllipse(0.5, 0.39, 0.17, 0.23)) return [255, 157, 61]
  if (inEllipse(0.5, 0.41, 0.085, 0.14)) return [255, 207, 128]
  return [29, 18, 48]
}

function makePng(size) {
  const stride = size * 3 + 1
  const raw = Buffer.alloc(stride * size)
  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0
    for (let x = 0; x < size; x += 1) {
      const [r, g, b] = pixel(size, x, y)
      const offset = y * stride + 1 + x * 3
      raw[offset] = r
      raw[offset + 1] = g
      raw[offset + 2] = b
    }
  }

  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8
  ihdr[9] = 2

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

mkdirSync('public', { recursive: true })
writeFileSync('public/icon-192.png', makePng(192))
writeFileSync('public/icon-512.png', makePng(512))
writeFileSync('public/apple-touch-icon.png', makePng(180))
console.log('Generated PWA icons in public/')
