import type { Flight, Trip, Airport } from '~/types/archive'
export function days(start: string, end: string) {
    const a = Date.parse(`${start}T00:00:00Z`),
        b = Date.parse(`${end}T00:00:00Z`)
    if (
        !Number.isFinite(a) ||
        !Number.isFinite(b) ||
        b < a ||
        new Date(a).toISOString().slice(0, 10) !== start ||
        new Date(b).toISOString().slice(0, 10) !== end
    )
        throw new Error('잘못된 여행 기간')
    return Math.round((b - a) / 86400000) + 1
}
export function distance(a: Pick<Airport, 'lat' | 'lng'>, b: Pick<Airport, 'lat' | 'lng'>) {
    const r = Math.PI / 180
    const h =
        Math.sin(((b.lat - a.lat) * r) / 2) ** 2 +
        Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
    return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(1, h)))
}
export function duration(f: Flight): number | null {
    if (!f.departure.actualAt || !f.arrival.actualAt) return null
    const minutes = (Date.parse(f.arrival.actualAt) - Date.parse(f.departure.actualAt)) / 60000
    return Number.isFinite(minutes) && minutes > 0 ? minutes : null
}
export function statistics(flights: Flight[], trips: Trip[], airports: Record<string, Airport>) {
    const completed = [...new Map(flights.filter((f) => f.status === 'completed').map((f) => [f.id, f])).values()]
    const published = [
        ...new Map(
            trips.filter((t) => t.status === 'published' && t.visibility === 'public').map((t) => [t.id, t])
        ).values()
    ]
    return {
        flights: completed.length,
        trips: published.length,
        countries: new Set(published.flatMap((t) => t.countries)).size,
        cities: new Set(published.flatMap((t) => t.cities)).size,
        days: published.reduce((n, t) => n + days(t.startDate, t.endDate), 0),
        airlines: new Set(completed.map((f) => f.airline)).size,
        aircraft: new Set(completed.map((f) => f.aircraft.registration).filter(Boolean)).size,
        km: completed.reduce((n, f) => n + (flightKm(f, airports) || 0), 0),
        minutes: completed.reduce((n, f) => n + (duration(f) || 0), 0),
        timedFlights: completed.filter((f) => duration(f) !== null).length
    }
}
export function flightKm(f: Flight, airports: Record<string, Airport>) {
    if (f.distanceSource === 'actual' && f.distanceKm !== undefined) return f.distanceKm
    const a = airports[f.departure.airport],
        b = airports[f.arrival.airport]
    return a && b ? distance(a, b) : null
}
export function ranking(flights: Flight[], key: (flight: Flight) => string | null) {
    const groups = new Map<string, Flight[]>()
    for (const flight of flights) {
        const value = key(flight)
        if (value) groups.set(value, [...(groups.get(value) || []), flight])
    }
    return [...groups]
        .map(([name, records]) => ({ name, records, count: records.length }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
}
export function offsetAt(zone: string, date: string) {
    return (
        new Intl.DateTimeFormat('en', { timeZone: zone, timeZoneName: 'longOffset' })
            .formatToParts(new Date(`${date}T12:00:00Z`))
            .find((part) => part.type === 'timeZoneName')?.value || ''
    )
}

export function daysInYear(start: string, end: string, year: string) {
    const first = `${year}-01-01`,
        last = `${year}-12-31`
    if (end < first || start > last) return 0
    return days(start > first ? start : first, end < last ? end : last)
}
