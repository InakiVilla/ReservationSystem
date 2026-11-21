// Re-encodes the sticker and logo PNGs in src/assets/processed as small WebP
// files in src/assets/web. Run with `npm run art` after changing source art.
import { mkdir, stat } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const srcDir = join(root, 'src/assets/processed')
const outDir = join(root, 'src/assets/web')

const jobs = [
  ...['basketball', 'football', 'pickleball', 'volleyball'].map((name) => ({
    input: `court-club-${name}-sticker.png`,
    output: `${name}-sticker.webp`,
    width: 720,
    quality: 82,
  })),
  { input: 'court-club-logo.png', output: 'logo.webp', width: 128, quality: 82 },
]

await mkdir(outDir, { recursive: true })

for (const job of jobs) {
  const from = join(srcDir, job.input)
  const to = join(outDir, job.output)
  await sharp(from)
    .resize({ width: job.width, fit: 'inside' })
    .webp({ quality: job.quality })
    .toFile(to)
  const { size } = await stat(to)
  console.log(`${to}  ${(size / 1024).toFixed(1)} KB`)
}
