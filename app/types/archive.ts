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
    seatPosition?: 'window' | 'aisle' | 'middle'
    seatPositionSource?: string
    distanceKm?: number
    distanceSource?: 'actual' | 'great-circle'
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
    type?: string
    companion?: string
    season?: string
    continent?: string
    tags?: string[]
    currency?: string
    timeZone?: string
    nativeName?: string
    englishName?: string
    photos?: Photo[]
    photoCount?: number
    featured?: boolean
    memorable?: boolean
    epilogue?: string
    places?: Place[]
    cover?: string
    days: { id: string; html: string; date?: string; title?: string; blocks?: ContentBlock[] }[]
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
    variants?: { src: string; width: number; height: number }[]
    fullSrc?: string
    country?: string
    city?: string
    category?: string
    featured?: boolean
    captureDate?: string | null
    capturedAt?: string | null
    camera?: string
}
export interface Place {
    coordinateSource?: string
    id: string
    name: string
    city: string
    country: string
    lat: number
    lng: number
    day: string
    order: number
    public: boolean
}
export interface Story {
    id: string
    title: string
    description: string
    date: string
    html: string
    airline?: string
    trips?: string[]
    cover?: string
    externalUrl?: string
}
export interface ContentBlock {
    type:
        | 'text'
        | 'quote'
        | 'photo'
        | 'panorama'
        | 'pair'
        | 'asymmetric'
        | 'slideshow'
        | 'place'
        | 'flight'
        | 'tip'
        | 'cost'
        | 'stay'
        | 'food'
        | 'link'
        | 'divider'
    text?: string
    title?: string
    photos?: string[]
    placeId?: string
    flightId?: string
    url?: string
    amount?: number
    currency?: string
}
