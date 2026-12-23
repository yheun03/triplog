import { readdir, readFile, writeFile, mkdir, unlink } from 'node:fs/promises'
import { spawnSync } from 'node:child_process'
import MarkdownIt from 'markdown-it'
import { resolve, join } from 'node:path'
import { createInterface } from 'node:readline/promises'
const root = process.env.TRIPLOG_CONTENT_ROOT
    ? resolve(process.env.TRIPLOG_CONTENT_ROOT)
    : resolve(import.meta.dirname, '..')
function createMarkdown(photoRecords = []) {
    const md = new MarkdownIt({ html: false, linkify: false })
    md.renderer.rules.image = (tokens, index, _options, _env, self) => {
        const token = tokens[index]
        const path = (token.attrGet('src') || '').replace(/^\/triplog\//, '').replace(/^\/+/, '')
        const photo = photoRecords.find(
            (p) => p.approved && (p.src === path || p.variants?.some((v) => v.src === path))
        )
        if (!photo || !path.startsWith('images/trips/') || path.includes('..'))
            throw new Error(`Markdown image must reference an approved local photo: ${path}`)
        token.attrSet('src', '/triplog/' + path)
        token.attrSet('alt', self.renderInlineAsText(token.children || [], _options, _env) || photo.alt)
        token.attrSet('width', String(photo.width))
        token.attrSet('height', String(photo.height))
        token.attrSet('loading', 'lazy')
        token.attrSet('decoding', 'async')
        if (photo.variants?.length) {
            token.attrSet('srcset', photo.variants.map((v) => `/triplog/${v.src} ${v.width}w`).join(', '))
            token.attrSet('sizes', '(max-width:767px) 90vw, 45vw')
        }
        return self.renderToken(tokens, index, _options)
    }
    md.core.ruler.push('section-headings', (state) => {
        for (const token of state.tokens)
            if (/^h[1-6]$/.test(token.tag)) token.tag = `h${Math.min(6, Number(token.tag.slice(1)) + 1)}`
    })
    return md
}
const json = async (p) => JSON.parse(await readFile(p, 'utf8'))
async function discover(dir) {
    const entries = await readdir(dir, { withFileTypes: true }).catch((error) => {
        if (error.code === 'ENOENT') return []
        throw error
    })
    return (
        await Promise.all(
            entries.map((e) =>
                e.isDirectory() ? discover(join(dir, e.name)) : e.name === 'index.json' ? [join(dir, e.name)] : []
            )
        )
    ).flat()
}
const command = process.argv[2]
if (command === 'publish') {
    const id = process.argv[process.argv.indexOf('--trip') + 1]
    if (!process.argv.includes('--trip') || !/^[a-z0-9-]+$/.test(id))
        throw new Error('Usage: npm run trip:publish -- --trip ID')
    const path = (await discover(join(root, 'content/trips'))).find((file) => file.endsWith(`/${id}/index.json`))
    if (!path) throw new Error('Journey not found')
    const trip = await json(path)
    if (trip.status !== 'published' || trip.visibility !== 'public')
        throw new Error('Set status=published and visibility=public after reviewing the content')
    const result = spawnSync(process.execPath, [resolve(import.meta.dirname, 'content.mjs'), 'validate'], {
        env: process.env,
        stdio: 'inherit'
    })
    if (result.status) process.exit(result.status)
    await unlink(join(resolve(path, '..'), '.gitignore')).catch((error) => {
        if (error.code !== 'ENOENT') throw error
    })
    console.log('Public content validation passed. Review git diff before committing.')
} else if (command === 'add') {
    const rl = createInterface({ input: process.stdin, output: process.stdout })
    const title = await rl.question('여행 제목: ')
    const stem = title
        .normalize('NFKD')
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/[\s-]+/g, '-')
    const suggested = `${new Date().getFullYear()}-${stem || 'journey-' + Date.now().toString(36)}`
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
    const first = Date.parse(startDate + 'T00:00:00Z'),
        last = Date.parse(endDate + 'T00:00:00Z')
    if (
        !Number.isFinite(first) ||
        !Number.isFinite(last) ||
        last < first ||
        new Date(first).toISOString().slice(0, 10) !== startDate ||
        new Date(last).toISOString().slice(0, 10) !== endDate
    )
        throw new Error('Invalid calendar dates')
    const length = Math.round((last - first) / 86400000) + 1
    if (length > 366) throw new Error('Maximum journey length is 366 days')
    const dir = join(root, 'content/trips', startDate.slice(0, 4), id)
    await mkdir(resolve(dir, '..'), { recursive: true })
    await mkdir(dir)
    await writeFile(join(dir, '.gitignore'), '*\n', { flag: 'wx' })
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

    if (!Number.isInteger(length) || length < 1 || length > 366)
        throw new Error('여행 기간을 확인하세요. 최대 366일입니다.')
    for (let day = 1; day <= length; day++)
        await writeFile(
            join(dir, `day-${String(day).padStart(2, '0')}.md`),
            `# Day ${day}\n\n여행 기록을 작성하세요.\n`
        )

    await writeFile(join(dir, 'photos.json'), '[]\n')
    await writeFile(join(dir, 'places.json'), '[]\n')
    console.log(`초안 생성: ${dir}${photoSource ? '\n사진은 공개 승인 후 trip:import로 처리하세요.' : ''}`)
} else {
    const paths = await discover(join(root, 'content/trips'))
    const stories = []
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
        for (const country of t.countries || [])
            if (!/^[A-Z]{2}$/.test(country)) throw new Error(`${path}: countries 코드 오류`)
        if (!t.countries?.length || !t.cities?.length) throw new Error(`${path}: 공개 여행의 국가와 도시가 필요합니다`)
        for (const date of [t.startDate, t.endDate])
            if (new Date(`${date}T00:00:00Z`).toISOString().slice(0, 10) !== date)
                throw new Error(`${path}: 유효하지 않은 달력 날짜`)
        if (t.blog && !/^https:\/\//.test(t.blog)) throw new Error(`${path}: blog는 HTTPS URL이어야 합니다`)
        if (t.timeZone) new Intl.DateTimeFormat('en', { timeZone: t.timeZone })
        if (t.currency && !/^[A-Z]{3}$/.test(t.currency)) throw new Error(`${path}: currency code`)
        const originalDays = t.days || []
        const places = await json(join(resolve(path, '..'), 'places.json')).catch((e) => {
            if (e.code === 'ENOENT') return []
            throw e
        })
        t.places = places.filter((place) => place.public === true)
        for (const place of t.places)
            if (
                !place.id ||
                !place.name ||
                !Number.isFinite(place.lat) ||
                !Number.isFinite(place.lng) ||
                Math.abs(place.lat) > 90 ||
                Math.abs(place.lng) > 180
            )
                throw new Error(`${path}: places 좌표 오류`)
        const ps = await json(join(resolve(path, '..'), 'photos.json'))
        const md = createMarkdown(ps)
        t.days = await Promise.all(
            (await readdir(resolve(path, '..')))
                .filter((n) => /^day-.*\.md$/.test(n))
                .sort()
                .map(async (name) => ({
                    ...originalDays.find((day) => day.id === name.replace('.md', '')),
                    id: name.replace('.md', ''),
                    html: md.render(await readFile(join(resolve(path, '..'), name), 'utf8'))
                }))
        )
        if (!t.days.length) throw new Error(`${path}: day Markdown이 없습니다`)
        trips.push(t)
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
            if (photo.tripId !== t.id || photos.some((p) => p.id === photo.id))
                throw new Error(`${path}: 사진 연결 또는 중복 오류 ${photo.id}`)
            for (const variant of photo.variants || []) {
                if (!variant.src.startsWith('images/trips/') || variant.src.includes('..'))
                    throw new Error('이미지 경로 오류')
                await readFile(join(root, 'public', variant.src))
            }
            const fields = [
                'id',
                'tripId',
                'src',
                'width',
                'height',
                'alt',
                'approved',
                'fullSrc',
                'country',
                'city',
                'category',
                'featured',
                'capturedAt',
                'captureDate',
                'camera',
                'classification'
            ]
            const safePhoto = Object.fromEntries(
                fields.filter((key) => photo[key] !== undefined).map((key) => [key, photo[key]])
            )
            safePhoto.variants = (photo.variants || []).map((v) => ({ src: v.src, width: v.width, height: v.height }))
            if (photo.fullSrc) {
                if (!photo.fullSrc.startsWith('images/trips/') || photo.fullSrc.includes('..'))
                    throw new Error('Invalid fullSrc')
                await readFile(join(root, 'public', photo.fullSrc))
            }
            photos.push(safePhoto)
        }
    }
    for (const path of await discover(join(root, 'content/stories'))) {
        const story = await json(path)
        if (story.status !== 'published' || story.visibility !== 'public') continue
        if (
            !/^[a-z0-9-]+$/.test(story.id) ||
            !story.title ||
            !story.description ||
            stories.some((s) => s.id === story.id)
        )
            throw new Error(`${path}: 스토리 필수 값 오류`)
        if (story.externalUrl && !/^https:\/\//.test(story.externalUrl)) throw new Error(`${path}: externalUrl 오류`)
        const html = createMarkdown(photos).render(await readFile(join(resolve(path, '..'), 'body.md'), 'utf8'))
        stories.push({
            id: story.id,
            title: story.title,
            description: story.description,
            date: story.date,
            airline: story.airline,
            trips: story.trips || [],
            cover: story.cover,
            externalUrl: story.externalUrl,
            html
        })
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
    for (const trip of trips)
        for (const id of trip.flights) {
            const flight = flights.find((f) => f.id === id)
            if (!flight) throw new Error(`Missing linked flight: ${trip.id}/${id}`)
            const first = new Date(Date.parse(trip.startDate + 'T00:00:00Z') - 86400000).toISOString().slice(0, 10)
            const last = new Date(Date.parse(trip.endDate + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10)
            if (flight.date < first || flight.date > last)
                throw new Error(`Flight date outside journey period: ${trip.id}/${id}`)
        }
    const allowedPhotos = new Set(
        photos
            .flatMap((photo) => [photo.src, photo.fullSrc, ...(photo.variants || []).map((v) => v.src)])
            .filter(Boolean)
    )
    async function filesIn(dir) {
        const entries = await readdir(dir, { withFileTypes: true }).catch((e) => {
            if (e.code === 'ENOENT') return []
            throw e
        })
        return (
            await Promise.all(entries.map((e) => (e.isDirectory() ? filesIn(join(dir, e.name)) : [join(dir, e.name)])))
        ).flat()
    }
    for (const file of await filesIn(join(root, 'public/images/trips'))) {
        const relative = file.slice(join(root, 'public').length + 1)
        if (!allowedPhotos.has(relative)) throw new Error(`공개 승인 콘텐츠에서 참조하지 않는 이미지: ${relative}`)
    }
    for (const trip of trips) {
        if (trip.cover && !photos.some((p) => p.id === trip.cover || p.src === trip.cover))
            throw new Error(`대표 사진 참조 오류: ${trip.id}`)
        for (const day of trip.days)
            for (const block of day.blocks || []) {
                if (block.url && !/^https:\/\//.test(block.url)) throw new Error(`외부 링크 오류: ${trip.id}/${day.id}`)
                for (const id of block.photos || [])
                    if (!photos.some((p) => p.id === id)) throw new Error(`블록 사진 참조 오류: ${id}`)
                if (block.placeId && !trip.places.some((p) => p.id === block.placeId))
                    throw new Error(`블록 장소 참조 오류: ${block.placeId}`)
                if (block.flightId && !seen.has(block.flightId))
                    throw new Error(`블록 항공편 참조 오류: ${block.flightId}`)
            }
    }
    const tripFields = [
        'id',
        'title',
        'status',
        'visibility',
        'startDate',
        'endDate',
        'countries',
        'cities',
        'description',
        'flights',
        'cover',
        'days',
        'blog',
        'places',
        'type',
        'companion',
        'season',
        'continent',
        'tags',
        'currency',
        'timeZone',
        'nativeName',
        'englishName',
        'featured',
        'memorable',
        'epilogue'
    ]
    const safeTrips = trips.map((trip) =>
        Object.fromEntries(tripFields.filter((key) => trip[key] !== undefined).map((key) => [key, trip[key]]))
    )
    await mkdir(join(root, 'data/details'), { recursive: true })
    for (const file of await readdir(join(root, 'data/details')))
        if (file.endsWith('.json')) await unlink(join(root, 'data/details', file))
    for (const trip of safeTrips)
        await writeFile(
            join(root, 'data/details', `${trip.id}.json`),
            JSON.stringify({ ...trip, photos: photos.filter((p) => p.tripId === trip.id) }, null, 4)
        )
    await writeFile(join(root, 'data/photos.json'), JSON.stringify(photos, null, 4))
    const coverIds = new Set([...trips.map((t) => t.cover), ...stories.map((t) => t.cover)].filter(Boolean))
    const previewPhotos = photos.filter((photo) => coverIds.has(photo.id) || coverIds.has(photo.src) || photo.featured)
    const summaries = safeTrips.map((trip) => ({
        ...trip,
        days: [],
        photoCount: photos.filter((photo) => photo.tripId === trip.id).length
    }))
    await writeFile(
        join(root, 'data/archive.json'),
        JSON.stringify({ trips: summaries, photos: previewPhotos, stories, flights }, null, 4)
    )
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
        ...stories.map((story) => `stories/${story.id}/`),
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
