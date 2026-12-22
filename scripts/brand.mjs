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
