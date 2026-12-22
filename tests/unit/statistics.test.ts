import { describe, it, expect } from 'vitest'
import { days, distance, duration, statistics } from '../../app/utils/statistics'
import archive from '../../data/archive.json'
import airports from '../../data/airports.json'
import type { Flight, Trip } from '../../app/types/archive'
describe('통계의 데이터 경계', () => {
    it('현지 달력 일수는 DST와 관계없다', () => {
        expect(days('2026-03-07', '2026-03-09')).toBe(3)
        expect(() => days('2026-05-01', '2026-04-01')).toThrow()
    })
    it('대권거리는 날짜 변경선 양쪽에서도 짧은 거리를 선택한다', () => {
        expect(distance({ lat: 0, lng: 179 }, { lat: 0, lng: -179 })).toBeCloseTo(222.39, 1)
    })
    it('탑승 완료를 날짜만으로 추정하지 않고 ID 중복을 제거한다', () => {
        const f = archive.flights[0]! as Flight
        expect(statistics([f, f, { ...f, id: 'scheduled', status: 'scheduled' }], [], airports).flights).toBe(1)
    })
    it('공항 이용을 방문 국가로 계산하지 않는다', () => {
        expect(statistics(archive.flights, [], airports).countries).toBe(0)
    })
    it('등록번호 누락을 동일 기체로 합산하지 않는다', () => {
        const f = archive.flights[0]!
        expect(statistics([{ ...f, aircraft: { registration: null, type: null } }], [], airports).aircraft).toBe(0)
    })
    it('시간 누락은 0시간으로 표시하지 않는다', () => {
        expect(
            duration({ ...archive.flights[0]!, departure: { airport: 'GMP', actualAt: null, scheduledAt: null } })
        ).toBeNull()
    })
    it('서머타임과 날짜 변경선은 명시된 UTC 오프셋으로 계산한다', () => {
        const f = archive.flights[0]!
        expect(
            duration({
                ...f,
                departure: { ...f.departure, actualAt: '2026-11-01T01:30:00-07:00' },
                arrival: { ...f.arrival, actualAt: '2026-11-01T01:30:00-08:00' }
            })
        ).toBe(60)
    })
    it('비공개와 초안 여행은 통계에 들어가지 않는다', () => {
        const t: Trip = {
            id: 'a',
            title: 'fixture',
            startDate: '2026-01-01',
            endDate: '2026-01-02',
            countries: ['JP'],
            cities: ['Tokyo'],
            description: '',
            flights: [],
            days: [],
            status: 'draft',
            visibility: 'public'
        }
        expect(statistics([], [t], airports).trips).toBe(0)
        expect(statistics([], [{ ...t, status: 'published', visibility: 'private' }], airports).trips).toBe(0)
    })
})
