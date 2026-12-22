import raw from '../../data/archive.json'
import airportData from '../../data/airports.json'
import type { Trip, Photo, Flight, Airport } from '~/types/archive'
import { statistics } from '~/utils/statistics'
export function useArchive() {
    const flights = raw.flights as Flight[]
    const trips = raw.trips as Trip[]
    const photos = raw.photos as Photo[]
    const airports: Record<string, Airport> = airportData
    return { flights, trips, photos, airports, stats: statistics(flights, trips, airports) }
}
