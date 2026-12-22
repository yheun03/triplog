import { readdir, stat, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
async function walk(dir) {
    const entries = await readdir(dir, { withFileTypes: true }).catch((e) => {
        if (e.code === 'ENOENT') return []
        throw e
    })
    return (
        await Promise.all(
            entries.map(async (e) =>
                e.isDirectory()
                    ? walk(join(dir, e.name))
                    : [{ file: join(dir, e.name), bytes: (await stat(join(dir, e.name))).size }]
            )
        )
    ).flat()
}
const output = await walk('.output/public'),
    images = output.filter((f) => /\.(webp|png|jpe?g|avif)$/i.test(f.file)),
    bytes = output.reduce((s, f) => s + f.bytes, 0)
const report = {
    files: output.length,
    bytes,
    imageCount: images.length,
    imageBytes: images.reduce((s, f) => s + f.bytes, 0),
    largestImages: images.sort((a, b) => b.bytes - a.bytes).slice(0, 10)
}
await mkdir('.worklog', { recursive: true })
await writeFile('.worklog/build-size.json', JSON.stringify(report, null, 4))
console.log(JSON.stringify(report, null, 2))
if (bytes > 1024 ** 3) throw new Error('GitHub Pages 게시 사이트 1GB 한도 초과')
