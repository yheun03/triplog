import sharp from 'sharp'
import { writeFile } from 'node:fs/promises'
const icon =
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="#191919"/><path d="M12 14h36v8H35v30h-10V22H12z" fill="#f3f3ef"/><circle cx="53" cy="46.8" r="5" fill="#ff4500"/></svg>'
await writeFile('public/icons/favicon.svg', icon)
await sharp(Buffer.from(icon)).resize(180, 180).png().toFile('public/icons/apple-touch-icon.png')
await sharp(
    Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#191919"/><text x="80" y="270" font-family="sans-serif" font-size="140" fill="#f3f3ef" font-weight="700">Triplog</text><circle cx="550" cy="252" r="13" fill="#ff4500"/><text x="85" y="380" font-family="sans-serif" font-size="36" fill="#bdc6d1">Places I have been, moments I have kept.</text><text x="85" y="550" font-family="sans-serif" font-size="20" fill="#bdc6d1">INTERACTIVE TRAVEL ARCHIVE / YOUNGHWAN EUN</text></svg>'
    )
)
    .png()
    .toFile('public/icons/og.png')
const sizes = [16, 32, 48]
const pngs = await Promise.all(sizes.map((size) => sharp(Buffer.from(icon)).resize(size, size).png().toBuffer()))
const header = Buffer.alloc(6 + 16 * sizes.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = header.length
pngs.forEach((png, i) => {
    const p = 6 + i * 16
    header[p] = sizes[i]
    header[p + 1] = sizes[i]
    header.writeUInt16LE(1, p + 4)
    header.writeUInt16LE(32, p + 6)
    header.writeUInt32LE(png.length, p + 8)
    header.writeUInt32LE(offset, p + 12)
    offset += png.length
})
await writeFile('public/icons/favicon.ico', Buffer.concat([header, ...pngs]))
