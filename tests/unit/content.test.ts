import { describe, it, expect } from 'vitest'
import { mkdtemp, mkdir, writeFile, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { spawnSync } from 'node:child_process'
import MarkdownIt from 'markdown-it'
import { statistics } from '../../app/utils/statistics'
import flights from '../../data/flights.json'
import airports from '../../data/airports.json'
describe('콘텐츠와 가져오기 경계', () => {
    it('Markdown의 직접 HTML과 javascript 링크를 비활성화한다', () => {
        const md = new MarkdownIt({ html: false })
        const result = md.render('<script>alert(1)</script>\n\n[x](javascript:alert(1))')
        expect(result).not.toContain('<script>')
        expect(result).not.toContain('href="javascript:')
    })
    it('100개 중복 항공편을 하나의 탑승으로 센다', () => {
        expect(
            statistics(
                Array.from({ length: 100 }, () => flights.flights[0]!),
                [],
                airports
            ).flights
        ).toBe(1)
    })
    it('가져오기 dry-run은 원본과 운영 데이터를 바꾸지 않는다', async () => {
        const dir = await mkdtemp(join(tmpdir(), 'triplog-import-'))
        try {
            const fixture = {
                referenceDate: '2026-01-01',
                flights: [flights.flights[0], { ...flights.flights[0], id: 'future', status: 'scheduled' }]
            }
            const path = join(dir, 'fixture.json')
            await writeFile(path, JSON.stringify(fixture))
            const before = await readFile('data/flights.json', 'utf8')
            const result = spawnSync(process.execPath, ['scripts/flights.mjs', path, '--dry-run'], { encoding: 'utf8' })
            expect(result.status).toBe(0)
            expect(result.stdout).toContain('1편')
            expect(await readFile('data/flights.json', 'utf8')).toBe(before)
        } finally {
            await rm(dir, { recursive: true, force: true })
        }
    })
    it('공개 컴파일에 draft와 private 본문을 포함하지 않는다', async () => {
        const dir = await mkdtemp(join(tmpdir(), 'triplog-publish-'))
        try {
            for (const path of ['content/trips/2026/draft', 'content/trips/2026/private', 'data', 'public'])
                await mkdir(join(dir, path), { recursive: true })
            for (const name of ['draft', 'private'])
                await writeFile(
                    join(dir, `content/trips/2026/${name}/index.json`),
                    JSON.stringify({
                        id: name,
                        title: '비공개 본문',
                        startDate: '2026-01-01',
                        endDate: '2026-01-02',
                        status: name === 'draft' ? 'draft' : 'published',
                        visibility: name === 'private' ? 'private' : 'public'
                    })
                )
            await writeFile(join(dir, 'data/flights.json'), JSON.stringify({ flights: [] }))
            await writeFile(join(dir, 'data/airports.json'), '{}')
            const result = spawnSync(process.execPath, [resolve('scripts/content.mjs'), 'validate'], {
                encoding: 'utf8',
                env: { ...process.env, TRIPLOG_CONTENT_ROOT: dir }
            })
            expect(result.status, result.stderr).toBe(0)
            const output = await readFile(join(dir, 'data/archive.json'), 'utf8')
            expect(output).not.toContain('비공개')
            expect(JSON.parse(output).trips).toHaveLength(0)
        } finally {
            await rm(dir, { recursive: true, force: true })
        }
    })
})
