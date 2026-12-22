export interface Airport {
    iata: string
    fullName: string
    city: string
    lat: number
    lng: number
    timeZone: string
    countryCode: string
    continent: string
}
export interface Flight {
    id: string
    date: string
    airline: string
    number: string
    status: string
    departure: { airport: string; actualAt: string | null; scheduledAt: string | null }
    arrival: { airport: string; actualAt: string | null; scheduledAt: string | null }
    aircraft: { registration: string | null; type: string | null }
    seat: string | null
    cabin: string | null
}
export interface Trip {
    id: string
    title: string
    status: string
    visibility: string
    startDate: string
    endDate: string
    countries: string[]
    cities: string[]
    description: string
    flights: string[]
    cover?: string
    days: { id: string; html: string }[]
    blog?: string
}
export interface Photo {
    id: string
    tripId: string
    src: string
    width: number
    height: number
    alt: string
    approved: boolean
}
