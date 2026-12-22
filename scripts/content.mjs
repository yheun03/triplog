import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises'
import MarkdownIt from 'markdown-it'
import { resolve, join } from 'node:path'
import { createInterface } from 'node:readline/promises'
const root = process.env.TRIPLOG_CONTENT_ROOT
    ? resolve(process.env.TRIPLOG_CONTENT_ROOT)
    : resolve(import.meta.dirname, '..')
const json = async (p) => JSON.parse(await readFile(p, 'utf8'))
async function discover(dir) {
    const entries = await readdir(dir, { withFileTypes: true })
    return (
        await Promise.all(
            entries.map((e) =>
                e.isDirectory() ? discover(join(dir, e.name)) : e.name === 'index.json' ? [join(dir, e.name)] : []
            )
        )
    ).flat()
}
const command = process.argv[2]
if (command === 'add') {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const title = await rl.question('여행 제목: ')
    const suggested = `${new Date().getFullYear()}-journey`
    const id = (await rl.question(`영문 slug (${suggested}): `)) || suggested
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error('slug는 영문 소문자, 숫자, 하이픈만 허용')
    const countries = (await rl.question('국가 코드 (쉼표 구분): '))
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    const cities = (await rl.question('도시 (쉼표 구분): '))
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    const startDate = await rl.question('시작일 YYYY-MM-DD: '),
        endDate = await rl.question('종료일 YYYY-MM-DD: ')
    const type = await rl.question('국내 또는 해외: '),
        companion = await rl.question('동행 유형: '),
        description = await rl.question('여행 설명: ')
    const flights = (await rl.question('연결 항공편 ID (쉼표 구분): '))
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    const blog = await rl.question('블로그 URL (선택): '),
        photoSource = await rl.question('원본 사진 폴더 (선택): ')
    const visibility = (await rl.question('공개 여부 public/private (private): ')) || 'private'
    rl.close()
    const dir = join(root, 'content/trips', startDate.slice(0, 4), id)
    await mkdir(dir, { recursive: true })
    await writeFile(
        join(dir, 'index.json'),
        JSON.stringify(
            {
                id,
                title,
                status: 'draft',
                visibility,
                startDate,
                endDate,
                countries,
                cities,
                type,
                companion,
                description,
                flights,
                blog
            },
            null,
            4
        ),
        { flag: 'wx' }
    )
    await writeFile(join(dir, 'day-01.md'), '# 첫날\n\n여행 기록을 작성하세요.\n')
    await writeFile(join(dir, 'photos.json'), '[]\n')
    await writeFile(join(dir, 'places.json'), '[]\n')
    console.log(`초안 생성: ${dir}${photoSource ? '\n사진은 공개 승인 후 trip:import로 처리하세요.' : ''}`)
} else {
    const paths = await discover(join(root, 'content/trips'))
    const trips = [],
        photos = [],
        ids = new Set()
    for (const path of paths) {
        const t = await json(path)
        if (!/^[a-z0-9-]+$/.test(t.id) || ids.has(t.id)) throw new Error(`잘못된 여행 ID: ${t.id}`)
        ids.add(t.id)
        if (
            !t.title ||
            !/^\d{4}-\d{2}-\d{2}$/.test(t.startDate) ||
            !/^\d{4}-\d{2}-\d{2}$/.test(t.endDate) ||
            t.endDate < t.startDate
        )
            throw new Error(`여행 필수 값 오류: ${t.id}`)
        if (t.status !== 'published' || t.visibility !== 'public') continue
        const md = new MarkdownIt({ html: false, linkify: false })
        t.days = await Promise.all(
            (await readdir(resolve(path, '..')))
                .filter((n) => /^day-.*\.md$/.test(n))
                .sort()
                .map(async (name) => ({
                    id: name.replace('.md', ''),
                    html: md.render(await readFile(join(resolve(path, '..'), name), 'utf8'))
                }))
        )
        trips.push(t)
        const ps = await json(join(resolve(path, '..'), 'photos.json'))
        for (const photo of ps.filter((p) => p.approved === true)) {
            if (
                !photo.alt ||
                !photo.src.startsWith('images/trips/') ||
                photo.src.includes('..') ||
                !photo.width ||
                !photo.height
            )
                throw new Error(`공개 사진 메타데이터 오류: ${photo.id}`)
            await readFile(join(root, 'public', photo.src))
            photos.push(photo)
        }
    }
    const { flights } = await json(join(root, 'data/flights.json'))
    const airports = await json(join(root, 'data/airports.json'))
    const seen = new Set()
    for (const f of flights) {
        if (seen.has(f.id) || f.status !== 'completed') throw new Error(`항공 기록 오류: ${f.id}`)
        seen.add(f.id)
        for (const endpoint of [f.departure, f.arrival]) {
            const a = airports[endpoint.airport]
            if (!a || Math.abs(a.lat) > 90 || Math.abs(a.lng) > 180)
                throw new Error(`공항 좌표 오류: ${endpoint.airport}`)
            new Intl.DateTimeFormat('en', { timeZone: a.timeZone })
        }
    }
    for (const t of trips) for (const id of t.flights) if (!seen.has(id)) throw new Error(`항공편 연결 오류: ${id}`)
    await writeFile(join(root, 'data/archive.json'), JSON.stringify({ trips, photos, stories: [], flights }, null, 4))
    const routes = [
        '',
        'atlas/',
        'journeys/',
        'flights/',
        'gallery/',
        'passport/',
        'wrapped/',
        'stories/',
        ...flights.map((f) => `flights/${f.id}/`),
        ...trips.map((t) => `journeys/${t.id}/`),
        ...[...new Set(flights.map((f) => f.date.slice(0, 4)))].map((y) => `wrapped/${y}/`)
    ]
    await writeFile(
        join(root, 'public/sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['', 'en/'].flatMap((lang) => routes.map((r) => `<url><loc>https://yheun03.github.io/triplog/${lang}${r}</loc></url>`)).join('')}</urlset>`
    )
    await writeFile(
        join(root, 'public/robots.txt'),
        'User-agent: *\nAllow: /triplog/\nSitemap: https://yheun03.github.io/triplog/sitemap.xml\n'
    )
    console.log(
        `공개 여행 ${trips.length}, 사진 ${photos.length}, 탑승 완료 ${flights.length}, 공항 ${Object.keys(airports).length}`
    )
}
