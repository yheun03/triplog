import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { resolve, join, extname } from 'node:path'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import exifr from 'exifr'
const args = process.argv.slice(2),
    flag = (key) => args[args.indexOf(key) + 1]
const id = args.includes('--trip') ? flag('--trip') : null,
    source = args.includes('--source') ? resolve(flag('--source')) : null
if (!id || !source || !/^[a-z0-9-]+$/.test(id))
    throw new Error('사용법: npm run trip:import -- --trip ID --source /path [--dry-run] [--approved]')
const root = resolve(import.meta.dirname, '..'),
    dry = args.includes('--dry-run'),
    approved = args.includes('--approved')
async function walk(dir) {
    return (
        await Promise.all(
            (await readdir(dir, { withFileTypes: true })).map((e) =>
                e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]
            )
        )
    ).flat()
}
const index = (await walk(join(root, 'content/trips'))).find((p) => p.endsWith(`/${id}/index.json`))
if (!index) throw new Error('여행을 찾을 수 없습니다')
const metadata = join(resolve(index, '..'), 'photos.json'),
    photos = JSON.parse(await readFile(metadata, 'utf8'))
let before = 0,
    after = 0
for (const file of (await walk(source)).filter((p) => /\.(jpe?g|png|webp|heic)$/i.test(p))) {
    const bytes = await readFile(file),
        hash = createHash('sha256').update(bytes).digest('hex').slice(0, 20)
    if (photos.some((p) => p.id === hash)) continue
    const meta = await sharp(bytes).metadata()
    const exif = await exifr.parse(bytes, ['DateTimeOriginal', 'OffsetTimeOriginal']).catch(() => null)
    const sizes = [320, 768, 1440, 1920].filter((w) => w < (meta.width || 0))
    sizes.push(meta.width > 1920 ? 1920 : meta.width)
    before += bytes.length
    const variants = []
    if (!dry)
        for (const width of [...new Set(sizes)].filter(Boolean)) {
            const path = join(root, approved ? 'public/images/trips' : 'private/processed', id, `${hash}-${width}.webp`)
            await mkdir(resolve(path, '..'), { recursive: true })
            const result = await sharp(bytes)
                .rotate()
                .resize({ width, withoutEnlargement: true })
                .webp({ quality: 82 })
                .toFile(path)
            after += (await stat(path)).size
            variants.push({
                src: `images/trips/${id}/${hash}-${width}.webp`,
                width: result.width,
                height: result.height
            })
        }
    const image = variants.at(-1)
    photos.push({
        id: hash,
        tripId: id,
        approved,
        src: image?.src || '',
        width: image?.width || meta.width,
        height: image?.height || meta.height,
        alt: '',
        variants,
        classification: 'unclassified',
        capturedAt: exif?.OffsetTimeOriginal ? exif.DateTimeOriginal?.toISOString() : null
    })
    console.log(`${dry ? '미리보기' : approved ? '공개 승인됨' : '비공개 처리'}: ${hash} ${extname(file)}`)
}
if (!dry) await writeFile(metadata, JSON.stringify(photos, null, 4))
console.log(
    `원본 ${before} bytes, 출력 ${after} bytes. EXIF는 출력 파일에 포함하지 않습니다. 날짜 시간대가 불명확하면 미분류합니다.`
)
