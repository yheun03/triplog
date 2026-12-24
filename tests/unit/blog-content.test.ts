import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import archive from '../../data/archive.json'
import inventory from '../../docs/blog-content-inventory.json'
import mapInventory from '../../docs/blog-map-inventory.json'

const prose = (markdown: string) =>
    markdown
        .replace(/!\[[^\n]*\]\([^\n]+\)/g, '')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/^#+\s*/gm, '')
        .trim()

describe('여행 요약과 블로그 원문 연결', () => {
    it('남아 있는 모든 비행편이 블로그 여행에 연결된다', () => {
        const linked = new Set(archive.trips.filter((trip) => trip.blog).flatMap((trip) => trip.flights))
        expect(archive.flights).toHaveLength(24)
        expect(archive.flights.filter((flight) => !linked.has(flight.id))).toEqual([])
    })

    it('원문 68개의 링크와 전체 사진을 유지한다', () => {
        expect(new Set(inventory.sections.map((section) => section.post)).size).toBe(68)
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

    it('전체 여행을 짧게 요약하고 상세 내용은 해당 블로그로 안내한다', () => {
        for (const trip of archive.trips) {
            const folder = join('content/trips', trip.startDate.slice(0, 4), trip.id)
            const index = JSON.parse(readFileSync(join(folder, 'index.json'), 'utf8'))
            let characters = prose(trip.description).length + prose(trip.epilogue || '').length
            for (const day of index.days) {
                const markdown = readFileSync(join(folder, `${day.id}.md`), 'utf8')
                expect(prose(markdown).length, `${trip.id}/${day.id}`).toBeGreaterThan(0)
                expect(markdown).not.toContain('## 블로그의 하루 기록')
                expect(markdown).not.toContain('![')
                if (trip.blog) {
                    expect(markdown).toContain('자세한 이야기와 사진은 블로그에서 볼 수 있습니다.')
                    expect(markdown).toContain('[이날의 여행기 읽기](https://blog.naver.com/illusion__is/')
                } else expect(markdown).not.toContain('https://blog.naver.com/')
                characters += prose(markdown).length
            }
            expect(characters, trip.id).toBeLessThanOrEqual(2000)
        }
    })

    it('블로그 지도 카드의 모든 좌표를 실제 일차의 지도 지점으로 연결한다', () => {
        expect(mapInventory.sourcePosts).toBe(68)
        expect(mapInventory.sections.length).toBe(550)
        for (const record of mapInventory.trips) {
            const trip = JSON.parse(readFileSync(join('data/details', `${record.trip}.json`), 'utf8'))
            const cards = mapInventory.sections.filter((section) => section.trip === record.trip)
            expect(cards).toHaveLength(record.sourceMapCards)
            for (const card of cards) {
                const place = trip.places.find((item: { id: string }) => item.id === card.placeId)
                expect(place, `${record.trip}/${card.name}`).toMatchObject({
                    day: card.day,
                    lat: card.lat,
                    lng: card.lng,
                    public: true,
                    coordinateSource: `https://blog.naver.com/illusion__is/${card.post}`
                })
            }
        }
    })
})
