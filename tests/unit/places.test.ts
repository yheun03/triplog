import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import type { Trip } from '../../app/types/archive'
import archive from '../../data/archive.json'

describe('여행 상세의 공개 방문 지점', () => {
    for (const summary of archive.trips) {
        const trip = JSON.parse(
            readFileSync(new URL(`../../data/details/${summary.id}.json`, import.meta.url), 'utf8')
        ) as Trip
        it(`${trip.id}: 유효한 공개 좌표와 실제 일차의 방문 순서를 사용한다`, () => {
            const places = trip.places || []
            expect(places.length).toBeGreaterThan(1)
            expect(new Set(places.map((p) => `${p.lng},${p.lat}`)).size).toBeGreaterThan(1)
            expect(new Set(places.map((p) => p.id)).size).toBe(places.length)
            const days = places.map((p) => trip.days.findIndex((day) => day.id === p.day))
            expect(days.every((day) => day >= 0)).toBe(true)
            expect(days).toEqual([...days].sort((a, b) => a - b))
            for (const place of places) {
                expect(place.public).toBe(true)
                expect(Number.isFinite(place.lat) && Math.abs(place.lat) <= 90).toBe(true)
                expect(Number.isFinite(place.lng) && Math.abs(place.lng) <= 180).toBe(true)
                expect(place.coordinateSource).toMatch(
                    /^https:\/\/(?:[a-z]+\.wikipedia\.org\/wiki\/|www\.wikidata\.org\/wiki\/|blog\.naver\.com\/illusion__is\/\d+$)/
                )
            }
        })
    }
})
