import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { readFile, mkdir } from 'node:fs/promises'
process.env.FONTCONFIG_FILE = fileURLToPath(new URL('./assets/fonts.conf', import.meta.url))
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
        `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#000" opacity=".4"/><text x="70" y="110" fill="#f3f3ef" font-family="sans-serif" font-size="42">Triplog.</text><text x="70" y="540" fill="#fff" font-family="sans-serif" font-size="28">${subtitle}</text></svg>`
    )
    const titleImage = await sharp({
        text: {
            text: `<span foreground="#ffffff">${label}</span>`,
            font: 'Pretendard Variable 64',
            fontfile: 'scripts/assets/PretendardVariable.ttf',
            width: 1060,
            height: 220,
            rgba: true
        }
    })
        .png()
        .toBuffer()
    await sharp(background)
        .composite([{ input: overlay }, { input: titleImage, left: 70, top: 250 }])
        .png()
        .toFile(`public/images/og/${item.id}.png`)
}
