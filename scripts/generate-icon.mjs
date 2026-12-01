import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { deflateSync } from 'node:zlib'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const outputDirectory = join(root, 'assets')
const size = 256
const samples = 4
const crcTable = new Uint32Array(256)

for (let index = 0; index < crcTable.length; index += 1) {
  let value = index
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
  }
  crcTable[index] = value >>> 0
}

function crc32(bytes) {
  let value = 0xffffffff
  for (const byte of bytes) value = crcTable[(value ^ byte) & 0xff] ^ (value >>> 8)
  return (value ^ 0xffffffff) >>> 0
}

function pngChunk(type, data) {
  const name = Buffer.from(type, 'ascii')
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const checksum = Buffer.alloc(4)
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])))
  return Buffer.concat([length, name, data, checksum])
}

function insideRoundedSquare(x, y, radius) {
  const dx = Math.max(radius - x, 0, x - (size - radius))
  const dy = Math.max(radius - y, 0, y - (size - radius))
  return dx * dx + dy * dy <= radius * radius
}

function iconColor(x, y) {
  const dx = x - 120
  const dy = y - 140
  const distance = Math.sqrt(dx * dx + dy * dy)
  if (distance > 69 || distance < 43) {
    const starX = Math.abs(x - 183)
    const starY = Math.abs(y - 72)
    if (starX / 7.5 + starY / 14 <= 1) return [255, 255, 255, 255]
    return null
  }
  return [255, 255, 255, 255]
}

const scanlines = []
for (let y = 0; y < size; y += 1) {
  const row = Buffer.alloc(1 + size * 4)
  for (let x = 0; x < size; x += 1) {
    const total = [0, 0, 0, 0]
    for (let sampleY = 0; sampleY < samples; sampleY += 1) {
      for (let sampleX = 0; sampleX < samples; sampleX += 1) {
        const px = x + (sampleX + 0.5) / samples
        const py = y + (sampleY + 0.5) / samples
        let color = null
        if (insideRoundedSquare(px, py, 48)) {
          const overlay = iconColor(px, py)
          if (overlay) {
            color = overlay
          } else {
            const blend = Math.min(1, Math.max(0, px / size * 0.72 + (1 - py / size) * 0.28))
            color = [
              Math.round(69 + (139 - 69) * blend),
              Math.round(91 + (99 - 91) * blend),
              Math.round(222 + (246 - 222) * blend),
              255,
            ]
          }
        }
        if (color) {
          for (let channel = 0; channel < 4; channel += 1) total[channel] += color[channel]
        }
      }
    }
    const offset = 1 + x * 4
    for (let channel = 0; channel < 4; channel += 1) {
      row[offset + channel] = Math.round(total[channel] / (samples * samples))
    }
  }
  scanlines.push(row)
}

const header = Buffer.alloc(13)
header.writeUInt32BE(size, 0)
header.writeUInt32BE(size, 4)
header[8] = 8
header[9] = 6
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', header),
  pngChunk('IDAT', deflateSync(Buffer.concat(scanlines), { level: 9 })),
  pngChunk('IEND', Buffer.alloc(0)),
])

const icoHeader = Buffer.alloc(6)
icoHeader.writeUInt16LE(1, 2)
icoHeader.writeUInt16LE(1, 4)
const directoryEntry = Buffer.alloc(16)
directoryEntry[0] = 0
directoryEntry[1] = 0
directoryEntry.writeUInt16LE(1, 4)
directoryEntry.writeUInt16LE(32, 6)
directoryEntry.writeUInt32LE(png.length, 8)
directoryEntry.writeUInt32LE(22, 12)

await mkdir(outputDirectory, { recursive: true })
await writeFile(join(outputDirectory, 'omnidesk.png'), png)
await writeFile(join(outputDirectory, 'omnidesk.ico'), Buffer.concat([icoHeader, directoryEntry, png]))
console.log(`Created ${join(outputDirectory, 'omnidesk.ico')}`)
