import sharp from 'sharp'
import { readFile, writeFile } from 'node:fs/promises'
const countries = JSON.parse(await readFile('public/maps/countries.geojson', 'utf8'))
const project = ([x, y]) => [(((x + 180) / 360) * 1200).toFixed(1), (((90 - y) / 180) * 600).toFixed(1)]
let paths = ''
for (const feature of countries.features) {
    const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates
    for (const polygon of polygons) {
        const d = polygon
            .map((ring) => ring.map((point, i) => `${i ? 'L' : 'M'}${project(point).join(' ')}`).join('') + 'Z')
            .join('')
        paths += `<path d="${d}"/>`
    }
}
const airports = JSON.parse(await readFile('data/airports.json', 'utf8'))
const points = Object.values(airports)
    .map((a) => {
        const [x, y] = project([a.lng, a.lat])
        return `<circle cx="${x}" cy="${y}" r="3"/>`
    })
    .join('')
await writeFile(
    'public/maps/preview.svg',
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600"><rect width="1200" height="600" fill="#151a1d"/><g fill="#343d40" stroke="#687170" stroke-width=".5">${paths}</g><g fill="#ff784e">${points}</g></svg>`
)

for (const width of [768, 1440])
    await sharp('public/maps/preview.svg')
        .resize({ width })
        .webp({ quality: 82 })
        .toFile(`public/maps/preview-${width}.webp`)
