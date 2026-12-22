import { describe, it, expect } from 'vitest'
import { localToInstant, parseCsv } from '../../scripts/time.mjs'
import { greatCircle, splitDateline } from '../../app/utils/geo'
describe('현지 시각과 데이터 가져오기', () => {
    it('DST 중복 시각과 존재하지 않는 시각은 추정하지 않는다', () => {
        expect(localToInstant('2026-11-01T01:30:00', 'America/New_York')).toBeNull()
        expect(localToInstant('2026-03-08T02:30:00', 'America/New_York')).toBeNull()
    })
    it('30분과 45분 시차를 변환한다', () => {
        expect(localToInstant('2026-01-01T12:00:00', 'Asia/Kolkata')).toBe('2026-01-01T06:30:00.000Z')
        expect(localToInstant('2026-01-01T12:00:00', 'Asia/Kathmandu')).toBe('2026-01-01T06:15:00.000Z')
    })
    it('날짜 변경선과 명시 오프셋을 보존한다', () => {
        expect(localToInstant('2026-01-01T00:30:00', 'Pacific/Auckland')).toBe('2025-12-31T11:30:00.000Z')
        expect(localToInstant('2026-11-01T01:30:00-04:00', 'America/New_York')).toBe('2026-11-01T05:30:00.000Z')
    })
    it('CSV 쉼표, 따옴표와 줄바꿈을 처리한다', () => {
        expect(parseCsv('Date,Notes\r\n2026-01-01,"hello, ""world""\nsecond line"\r\n')).toEqual([
            { Date: '2026-01-01', Notes: 'hello, "world"\nsecond line' }
        ])
        expect(() => parseCsv('A\n"broken')).toThrow()
    })
    it('대권 경로를 날짜 변경선에서 경계점으로 나눈다', () => {
        const segments = splitDateline(greatCircle([170, 30], [-170, 30]))
        expect(segments.length).toBe(2)
        expect(Math.abs(segments[0]!.at(-1)![0])).toBe(180)
        for (const segment of segments)
            for (let i = 1; i < segment.length; i++)
                expect(Math.abs(segment[i]![0] - segment[i - 1]![0])).toBeLessThanOrEqual(180)
    })
})

describe('달력 경계', () => {
    it('연말을 넘는 여행은 해당 연도의 일수만 센다', async () => {
        const { daysInYear, days } = await import('../../app/utils/statistics')
        expect(daysInYear('2026-12-30', '2027-01-02', '2026')).toBe(2)
        expect(daysInYear('2026-12-30', '2027-01-02', '2027')).toBe(2)
        expect(() => days('2026-02-30', '2026-03-03')).toThrow()
    })
})
