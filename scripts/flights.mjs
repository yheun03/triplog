import { readFile, writeFile } from 'node:fs/promises'
const source = process.argv[2]
if (!source) throw new Error('사용법: npm run flight:import -- /path/to/flights.json [--dry-run]')
const input = JSON.parse(await readFile(source, 'utf8'))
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
console.log(`신규 ${added}, 검토 ${conflicts}, 유지 ${previous.flights.length}`)
const output = {
    source: 'https://github.com/yheun03/clone-flighty',
    referenceDate: input.referenceDate,
    flights: [...existing.values()]
}
if (!process.argv.includes('--dry-run'))
    await writeFile(new URL('../data/flights.json', import.meta.url), JSON.stringify(output, null, 4))
console.log(`${flights.length}편 확인, 예약번호, 메모, 동행자, 게이트 제외. 예정편은 변환하지 않음.`)
