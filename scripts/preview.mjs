import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { resolve, extname } from 'node:path'
const root = resolve(process.env.PREVIEW_ROOT || '.output/public')
const mime = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.geojson': 'application/geo+json',
    '.svg': 'image/svg+xml',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.avif': 'image/avif',
    '.woff2': 'font/woff2',
    '.xml': 'application/xml',
    '.txt': 'text/plain'
}
createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    const path = resolve(root, '.' + decodeURIComponent(url.pathname).replace(/^\/triplog/, ''))
    if (path !== root && !path.startsWith(root + '/')) {
        res.writeHead(403).end()
        return
    }
    try {
        const info = await stat(path)
        const file = info.isDirectory() ? resolve(path, 'index.html') : path
        const data = await readFile(file)
        res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream')
        res.end(data)
    } catch {
        res.writeHead(404, { 'Content-Type': 'text/html' })
        res.end(await readFile(resolve(root, '404.html')).catch(() => '404'))
    }
}).listen(Number(process.env.PORT || 4173), '127.0.0.1', () =>
    console.log(`http://127.0.0.1:${process.env.PORT || 4173}/triplog/`)
)
