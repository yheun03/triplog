import raw from '../../data/archive.json'
import airportData from '../../data/airports.json'
import type { Trip, Photo, Flight, Airport, Story } from '~/types/archive'
import { statistics } from '~/utils/statistics'
export function useArchive() {
    const flights = raw.flights as Flight[]
    const trips = raw.trips as Trip[]
    const photos = raw.photos as Photo[]
    const airports: Record<string, Airport> = airportData
    const stories = raw.stories as Story[]
    return { flights, trips, photos, stories, airports, stats: statistics(flights, trips, airports) }
}
