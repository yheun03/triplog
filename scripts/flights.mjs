import { localToInstant, parseCsv } from './time.mjs'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const source = process.argv[2]
if (!source) throw new Error('사용법: npm run flight:import -- /path/to/flights.json [--dry-run]')
const raw = await readFile(source, 'utf8')
const review = []
let input
if (source.toLowerCase().endsWith('.csv')) {
    const airports = JSON.parse(await readFile(new URL('../data/airports.json', import.meta.url), 'utf8'))
    const airlines = JSON.parse(await readFile(new URL('../data/airlines.json', import.meta.url), 'utf8'))
    const approvedPath = process.argv.includes('--completed')
        ? process.argv[process.argv.indexOf('--completed') + 1]
        : null
    const approved = new Set(approvedPath ? JSON.parse(await readFile(approvedPath, 'utf8')) : [])
    input = {
        referenceDate: null,
        flights: parseCsv(raw).map((row) => {
            const airline =
                Object.values(airlines).find((a) => a.icao === row.Airline || a.iata === row.Airline)?.iata ||
                row.Airline
            const date = row.Date,
                number = row.Flight,
                from = row.From,
                to = row.To
            const id = `${airline}-${number}-${date}`.toLowerCase()
            const status =
                String(row.Status || '').toLowerCase() === 'completed' || approved.has(id) ? 'completed' : 'unconfirmed'
            if (status !== 'completed')
                review.push({ id, reason: '탑승 완료 확인 필요. 날짜로 자동 승격하지 않습니다.' })
            const endpoint = (airport, prefix) => {
                if (!airports[airport]) throw new Error(`공항 기준 정보가 없습니다: ${airport}`)
                const zone = airports[airport].timeZone
                const convert = (key) => {
                    const raw = row[key]
                    const value = localToInstant(raw, zone)
                    if (raw && !value)
                        review.push({ id, field: key, reason: '시각 누락, 중복 또는 존재하지 않는 현지 시각' })
                    return value
                }
                return {
                    airport,
                    actualAt: convert(`Gate ${prefix} (Actual)`),
                    scheduledAt: convert(`Gate ${prefix} (Scheduled)`)
                }
            }
            return {
                id,
                date,
                airline,
                number,
                status,
                canceled: /^(true|yes|1)$/i.test(row.Canceled),
                departure: endpoint(from, 'Departure'),
                arrival: endpoint(to, 'Arrival'),
                aircraft: { registration: row['Tail Number'] || null, type: row['Aircraft Type Name'] || null },
                booking: { seat: row.Seat || null, cabin: row['Cabin Class'] || null }
            }
        })
    }
} else input = JSON.parse(raw)
const seen = new Set()
const flights = input.flights
    .filter((f) => f.status === 'completed' && !f.canceled && !f.friend)
    .map((f) => {
        if (seen.has(f.id)) throw new Error(`중복 항공편: ${f.id}`)
        seen.add(f.id)
        const endpoint = (p) => ({
            airport: p.airport,
            actualAt: p.actualAt || null,
            scheduledAt: p.scheduledAt || null
        })
        return {
            id: f.id,
            date: f.date,
            airline: f.airline,
            number: f.number,
            status: 'completed',
            departure: endpoint(f.departure),
            arrival: endpoint(f.arrival),
            aircraft: { registration: f.aircraft?.registration || null, type: f.aircraft?.type || null },
            seat: f.booking?.seat || null,
            cabin: f.booking?.cabin || null
        }
    })
const target = new URL('../data/flights.json', import.meta.url)
const previous = await readFile(target, 'utf8')
    .then(JSON.parse)
    .catch((error) => {
        if (error.code === 'ENOENT') return { flights: [] }
        throw error
    })
const existing = new Map(previous.flights.map((f) => [f.id, f]))
let added = 0,
    conflicts = 0
for (const flight of flights) {
    if (!existing.has(flight.id)) {
        existing.set(flight.id, flight)
        added++
    } else if (JSON.stringify(existing.get(flight.id)) !== JSON.stringify(flight)) {
        conflicts++
        console.log(`기존 수정값 보존, 검토 필요: ${flight.id}`)
    }
}
if (review.length) {
    await mkdir(new URL('../.worklog/', import.meta.url), { recursive: true })
    await writeFile(new URL('../.worklog/flight-review.json', import.meta.url), JSON.stringify(review, null, 4))
    console.log(`확인 필요 ${review.length}건, .worklog/flight-review.json 참조`)
}
console.log(`신규 ${added}, 검토 ${conflicts}, 유지 ${previous.flights.length}`)
const output = {
    source: 'https://github.com/yheun03/clone-flighty',
    referenceDate: input.referenceDate,
    flights: [...existing.values()]
}
if (!process.argv.includes('--dry-run'))
    await writeFile(new URL('../data/flights.json', import.meta.url), JSON.stringify(output, null, 4))
console.log(`${flights.length}편 확인, 예약번호, 메모, 동행자, 게이트 제외. 예정편은 변환하지 않음.`)
