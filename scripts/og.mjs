import sharp from 'sharp'
import { readFile, mkdir } from 'node:fs/promises'
const archive = JSON.parse(await readFile('data/archive.json', 'utf8'))
await mkdir('public/images/og', { recursive: true })
const escape = (value) =>
    String(value).replace(
        /[<>&"']/g,
        (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' })[c]
    )
for (const item of [...archive.trips, ...archive.stories]) {
    const photo = archive.photos.find((p) => p.id === item.cover || p.src === item.cover)
    const background = photo
        ? await sharp('public/' + photo.src)
              .resize(1200, 630, { fit: 'cover' })
              .toBuffer()
        : { create: { width: 1200, height: 630, channels: 4, background: '#191919' } }
    const label = escape(item.title),
        subtitle = escape(item.startDate || item.date || '')
    const overlay = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#000" opacity=".4"/><text x="70" y="110" fill="#f3f3ef" font-family="sans-serif" font-size="42">Triplog.</text><text x="70" y="390" fill="#fff" font-family="sans-serif" font-size="64" textLength="1060" lengthAdjust="spacingAndGlyphs">${label}</text><text x="70" y="540" fill="#fff" font-family="sans-serif" font-size="28">${subtitle}</text></svg>`
    )
    await sharp(background)
        .composite([{ input: overlay }])
        .png()
        .toFile(`public/images/og/${item.id}.png`)
}
