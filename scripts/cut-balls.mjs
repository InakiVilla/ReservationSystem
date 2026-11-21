// Cuts one ball out of a photo as a 512x512 circular WebP with a transparent
// background. Usage: node scripts/cut-balls.mjs <input> <output> <cx> <cy> <r>
// (centre and radius in source pixels).
import { mkdir, stat } from 'node:fs/promises'
import { dirname } from 'node:path'
import sharp from 'sharp'

const [input, output, cx, cy, r] = process.argv.slice(2)
const [x, y, rad] = [cx, cy, r].map(Number)
if (!input || !output || [x, y, rad].some((n) => !Number.isFinite(n) || n <= 0)) {
  console.error('Usage: node scripts/cut-balls.mjs <input> <output> <cx> <cy> <r>')
  process.exit(1)
}

const size = 512
const mask = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`,
)

await mkdir(dirname(output), { recursive: true })
await sharp(input)
  .extract({ left: Math.round(x - rad), top: Math.round(y - rad), width: Math.round(rad * 2), height: Math.round(rad * 2) })
  .resize(size, size)
  .ensureAlpha()
  .composite([{ input: mask, blend: 'dest-in' }])
  .webp({ quality: 85 })
  .toFile(output)
console.log(output, (await stat(output)).size, 'bytes')
