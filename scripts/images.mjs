import { readdir, readFile, writeFile, mkdir, stat } from 'node:fs/promises'
import { resolve, join, extname } from 'node:path'
import { createHash } from 'node:crypto'
import { localToInstant } from './time.mjs'
import sharp from 'sharp'
import exifr from 'exifr'
const args = process.argv.slice(2),
    flag = (key) => args[args.indexOf(key) + 1]
const id = args.includes('--trip') ? flag('--trip') : null,
    source = args.includes('--source') ? resolve(flag('--source')) : null
const markdown = args.includes('--markdown') ? resolve(flag('--markdown')) : null
if (!id || (!source && !markdown) || !/^[a-z0-9-]+$/.test(id))
    throw new Error('사용법: npm run trip:import -- --trip ID --source /path [--dry-run] [--approved]')
const root = process.env.TRIPLOG_CONTENT_ROOT
        ? resolve(process.env.TRIPLOG_CONTENT_ROOT)
        : resolve(import.meta.dirname, '..'),
    dry = args.includes('--dry-run'),
    approved = args.includes('--approved')
async function walk(dir) {
    return (
        await Promise.all(
            (await readdir(dir, { withFileTypes: true })).map((e) =>
                e.isDirectory() ? walk(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : []
            )
        )
    ).flat()
}
const index = (await walk(join(root, 'content/trips'))).find((p) => p.endsWith(`/${id}/index.json`))
if (!index) throw new Error('여행을 찾을 수 없습니다')
if (markdown) {
    const day = args.includes('--day') ? flag('--day') : 'day-01'
    if (!/^day-[0-9]{2,3}$/.test(day)) throw new Error('Invalid day ID')
    if (!dry)
        await writeFile(join(resolve(index, '..'), day + '.md'), await readFile(markdown, 'utf8'), {
            flag: args.includes('--replace') ? 'w' : 'wx'
        })
    console.log('Markdown import ' + (dry ? 'preview' : 'saved'))
    if (!source) process.exit(0)
}
const metadata = join(resolve(index, '..'), 'photos.json'),
    photos = JSON.parse(await readFile(metadata, 'utf8'))
const trip = JSON.parse(await readFile(index, 'utf8'))
const zone = args.includes('--timezone') ? flag('--timezone') : trip.timeZone
if (zone) new Intl.DateTimeFormat('en', { timeZone: zone })
const files = await walk(source)
const entries = await Promise.all(
    files
        .filter((p) => /\.(jpe?g|png|webp|heic)$/i.test(p))
        .map(async (file) => ({
            file,
            exif: await exifr
                .parse(await readFile(file), { pick: ['DateTimeOriginal', 'OffsetTimeOriginal'], reviveValues: false })
                .catch(() => null)
        }))
)
entries.sort((a, b) => String(a.exif?.DateTimeOriginal || '').localeCompare(String(b.exif?.DateTimeOriginal || '')))
let before = 0,
    after = 0
for (const { file, exif } of entries) {
    const bytes = await readFile(file),
        hash = createHash('sha256').update(bytes).digest('hex').slice(0, 20)
    const existing = photos.find((p) => p.id === hash)
    if (existing && (!approved || existing.approved)) continue
    const meta = await sharp(bytes).metadata()
    const rawDate = String(exif?.DateTimeOriginal || '')
        .replace(/^(\d{4}):(\d{2}):(\d{2})/, '$1-$2-$3')
        .replace(' ', 'T')
    const capturedAt =
        rawDate && (exif?.OffsetTimeOriginal || zone)
            ? localToInstant(rawDate + String(exif?.OffsetTimeOriginal || ''), zone)
            : null
    const localDate =
        capturedAt && zone
            ? new Intl.DateTimeFormat('en-CA', {
                  timeZone: zone,
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit'
              }).format(new Date(capturedAt))
            : capturedAt
              ? rawDate.slice(0, 10)
              : null
    const day =
        localDate && localDate >= trip.startDate && localDate <= trip.endDate
            ? `day-${String(Math.round((Date.parse(localDate) - Date.parse(trip.startDate)) / 86400000) + 1).padStart(2, '0')}`
            : 'unclassified'
    const originalWidth = [5, 6, 7, 8].includes(meta.orientation) ? meta.height : meta.width
    const max = args.includes('--hero') ? 2560 : 1920
    const sizes = [320, 768, 1440, max].filter((w) => w < (originalWidth || 0))
    sizes.push(Math.min(originalWidth, max))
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
    const record = {
        id: hash,
        tripId: id,
        approved,
        src: image?.src || '',
        width: image?.width || meta.width,
        height: image?.height || meta.height,
        alt: existing?.alt || '',
        variants,
        classification: day,
        captureDate: localDate,
        capturedAt
    }
    if (existing) Object.assign(existing, record)
    else photos.push(record)
    console.log(`${dry ? '미리보기' : approved ? '공개 승인됨' : '비공개 처리'}: ${hash} ${extname(file)}`)
}
if (!dry) {
    await writeFile(metadata, JSON.stringify(photos, null, 4))
    await mkdir(join(root, '.worklog'), { recursive: true })
    await writeFile(
        join(root, '.worklog/image-import.json'),
        JSON.stringify(
            {
                originalBytes: before,
                outputBytes: after,
                savedBytes: before - after,
                unclassified: photos.filter((p) => p.classification === 'unclassified').map((p) => p.id)
            },
            null,
            4
        )
    )
}
console.log(
    `원본 ${before} bytes, 출력 ${after} bytes. EXIF는 출력 파일에 포함하지 않습니다. 날짜 시간대가 불명확하면 미분류합니다.`
)
