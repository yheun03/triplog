import { cp, mkdir, writeFile, symlink, rm } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { spawnSync } from 'node:child_process'
import sharp from 'sharp'
const source = resolve(import.meta.dirname, '..'),
    root = join(source, '.worklog/fixture-site')
await rm(root, { recursive: true, force: true })
await mkdir(root, { recursive: true })
for (const path of [
    'app',
    'server',
    'data',
    'public',
    'i18n',
    'scripts',
    'nuxt.config.ts',
    'tsconfig.json',
    'package.json',
    'eslint.config.mjs'
])
    await cp(join(source, path), join(root, path), { recursive: true })
// Keep approved personal photos out of the isolated demo archive.
await rm(join(root, 'public/images/trips'), { recursive: true, force: true })
await rm(join(root, 'public/images/og'), { recursive: true, force: true })
await symlink(join(source, 'node_modules'), join(root, 'node_modules'), 'dir')
await mkdir(join(root, 'content/trips/2026'), { recursive: true })
await mkdir(join(root, 'content/stories'), { recursive: true })
const demoFlight = {
    id: 'demo-flight-2026-03-01',
    date: '2026-03-01',
    airline: 'KE',
    number: '0000',
    status: 'completed',
    departure: { airport: 'ICN', actualAt: '2026-03-01T09:00:00+09:00', scheduledAt: '2026-03-01T09:00:00+09:00' },
    arrival: { airport: 'HND', actualAt: '2026-03-01T11:00:00+09:00', scheduledAt: '2026-03-01T11:00:00+09:00' },
    aircraft: { registration: null, type: 'DEMO Aircraft' },
    seat: null,
    cabin: 'Economy'
}
const flightData = { flights: [demoFlight] }
await writeFile(join(root, 'data/flights.json'), JSON.stringify({ source: 'TEST FIXTURE ONLY', ...flightData }))
for (let n = 0; n < 101; n++) {
    const id = `fixture-${String(n).padStart(3, '0')}`,
        dir = join(root, 'content/trips/2026', id),
        photoId = `demo-photo-${n}`
    await mkdir(dir, { recursive: true })
    const src = `images/trips/${id}/demo.webp`
    await mkdir(join(root, 'public/images/trips', id), { recursive: true })
    const svg = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="${n % 2 ? '#b7c5bb' : '#c9b4a0'}"/><path d="M0 480L240 190L420 390L600 140L800 440V600H0Z" fill="#344e4e"/><text x="50" y="550" font-family="sans-serif" fill="white" font-size="42">DEMO ONLY / ${n}</text></svg>`
    )
    await sharp(svg)
        .webp()
        .toFile(join(root, 'public', src))
    await writeFile(
        join(dir, 'index.json'),
        JSON.stringify({
            id,
            title: `DEMO Journey ${n}`,
            status: 'published',
            visibility: 'public',
            startDate: '2026-03-01',
            endDate: '2026-03-02',
            countries: ['JP'],
            cities: [`DEMO City ${n}`],
            description: 'TEST FIXTURE. Not a personal journey.',
            flights: [flightData.flights[0].id],
            cover: photoId,
            days: [
                {
                    id: 'day-01',
                    date: '2026-03-01',
                    blocks: [
                        { type: 'pair', photos: [photoId] },
                        { type: 'tip', title: 'DEMO Tip', text: 'A fixture note.' }
                    ]
                }
            ],
            season: 'spring',
            companion: 'solo',
            type: 'international',
            continent: 'AS',
            timeZone: 'Asia/Tokyo',
            currency: 'JPY',
            featured: n === 0,
            memorable: n === 0
        })
    )
    await writeFile(
        join(dir, 'day-01.md'),
        `# Demo first day\n\nFixture journal body.\n\n![DEMO local image](${src})\n\n<script>unsafe()</script>\n`
    )
    await writeFile(join(dir, 'day-02.md'), '# Demo second day\n\nThe second fixture day.\n')
    await writeFile(
        join(dir, 'places.json'),
        JSON.stringify([
            {
                id: `place-${n}-1`,
                name: 'DEMO City Center',
                city: `DEMO City ${n}`,
                country: 'JP',
                lat: 38.2682,
                lng: 140.8694,
                day: 'day-01',
                order: 1,
                public: true
            },
            {
                id: `place-${n}-2`,
                name: 'DEMO Public Place',
                city: `DEMO City ${n}`,
                country: 'JP',
                lat: 38.28,
                lng: 140.88,
                day: 'day-02',
                order: 2,
                public: true
            }
        ])
    )
    await writeFile(
        join(dir, 'photos.json'),
        JSON.stringify([
            {
                id: photoId,
                tripId: id,
                approved: true,
                src,
                width: 800,
                height: 600,
                alt: `DEMO landscape ${n}`,
                city: `DEMO City ${n}`,
                country: 'JP',
                category: 'Landscape',
                capturedAt: '2026-03-01T03:00:00Z',
                featured: n === 0
            }
        ])
    )
}
const draft = join(root, 'content/trips/2026/private-draft')
await mkdir(draft, { recursive: true })
await writeFile(
    join(draft, 'index.json'),
    JSON.stringify({
        id: 'private-draft',
        title: 'PRIVATE_SENTINEL',
        status: 'draft',
        visibility: 'private',
        startDate: '2026-01-01',
        endDate: '2026-01-01'
    })
)
const story = join(root, 'content/stories/demo-story')
await mkdir(story, { recursive: true })
await writeFile(
    join(story, 'index.json'),
    JSON.stringify({
        id: 'demo-story',
        title: 'DEMO Story',
        description: 'Fixture story only',
        date: '2026-03-01',
        status: 'published',
        visibility: 'public',
        airline: 'KE'
    })
)
await writeFile(join(story, 'body.md'), '# Demo story\n\nFixture article body.\n')
for (const args of [
    ['scripts/content.mjs', 'validate'],
    ['scripts/og.mjs'],
    [join(source, 'node_modules/@nuxt/cli/bin/nuxi.mjs'), 'generate']
]) {
    const result = spawnSync(process.execPath, args, { cwd: root, stdio: 'inherit', env: process.env })
    if (result.status) process.exit(result.status)
}
console.log('격리된 데모 여행 101건의 정적 빌드 완료. 운영 데이터는 변경하지 않았습니다.')
