import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import archive from '../../data/archive.json'
import inventory from '../../docs/blog-content-inventory.json'

const prose = (markdown: string) =>
    markdown
        .replace(/!\[[^\n]*\]\([^\n]+\)/g, '')
        .replace(/\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/^#+[^\n]*/gm, '')
        .replace(/\s/g, '')

describe('블로그 여행의 전체 반영 범위', () => {
    it('남아 있는 모든 비행편이 블로그 여행에 연결된다', () => {
        const linked = new Set(archive.trips.filter((trip) => trip.blog).flatMap((trip) => trip.flights))
        expect(archive.flights).toHaveLength(24)
        expect(archive.flights.filter((flight) => !linked.has(flight.id))).toEqual([])
    })

    it('원문 68개와 사진 전체의 대응을 유지한다', () => {
        expect(new Set(inventory.sections.map((section) => section.post)).size).toBe(68)
        expect(inventory.sections.reduce((sum, section) => sum + section.photoOccurrences, 0)).toBe(5928)
        for (const trip of inventory.trips) {
            const folder = join('content/trips', trip.trip.slice(0, 4), trip.trip)
            const photos = JSON.parse(readFileSync(join(folder, 'photos.json'), 'utf8'))
            expect(photos).toHaveLength(trip.photos)
            for (const section of inventory.sections.filter((section) => section.trip === trip.trip)) {
                const markdown = readFileSync(join(folder, `${section.day}.md`), 'utf8')
                expect(markdown).toContain(`https://blog.naver.com/illusion__is/${section.post}`)
            }
        }
    })

    it('모든 일차에 이미지 설명과 링크를 제외한 본문이 500자 이상 있다', () => {
        for (const trip of archive.trips) {
            const folder = join('content/trips', trip.startDate.slice(0, 4), trip.id)
            const index = JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8'))
            for (const day of index.days) {
                const markdown = readFileSync(join(folder, `${day.id}.md`), 'utf8')
                expect(prose(markdown).length, `${trip.id}/${day.id}`).toBeGreaterThanOrEqual(500)
                if (trip.blog) expect(markdown).toContain('[이날의 여행기 원문](https://blog.naver.com/illusion__is/')
                else expect(markdown).not.toContain('[이날의 여행기 원문]')
            }
        }
    })
})
