export function greatCircle(a: [number, number], b: [number, number], count = 80) {
    const rad = Math.PI / 180
    const vector = ([lon, lat]: [number, number]) => [
        Math.cos(lat * rad) * Math.cos(lon * rad),
        Math.cos(lat * rad) * Math.sin(lon * rad),
        Math.sin(lat * rad)
    ]
    const u = vector(a),
        v = vector(b)
    const angle = Math.acos(
        Math.min(
            1,
            Math.max(
                -1,
                u.reduce((s, n, i) => s + n * v[i]!, 0)
            )
        )
    )
    const points: [number, number][] = []
    for (let i = 0; i <= count; i++) {
        const t = i / count,
            sin = Math.sin(angle)
        const w = u.map((n, j) =>
            Math.abs(sin) < 1e-8 ? n : (Math.sin((1 - t) * angle) * n + Math.sin(t * angle) * v[j]!) / sin
        )
        points.push([Math.atan2(w[1]!, w[0]!) / rad, Math.atan2(w[2]!, Math.hypot(w[0]!, w[1]!)) / rad])
    }
    return points
}
export function splitDateline(points: [number, number][]) {
    const segments: [number, number][][] = [[]]
    for (const point of points) {
        const current = segments.at(-1)!
        const previous = current.at(-1)
        if (previous && Math.abs(point[0] - previous[0]) > 180) {
            const adjusted = point[0] + (point[0] < previous[0] ? 360 : -360)
            const edge = previous[0] > 0 ? 180 : -180
            const lat = previous[1] + ((point[1] - previous[1]) * (edge - previous[0])) / (adjusted - previous[0])
            current.push([edge, lat])
            segments.push([[-edge, lat]])
        }
        segments.at(-1)!.push(point)
    }
    return segments.filter((s) => s.length > 1)
}
export function bearing(a: [number, number], b: [number, number]) {
    const r = Math.PI / 180,
        delta = (b[0] - a[0]) * r
    return (
        (Math.atan2(
            Math.sin(delta) * Math.cos(b[1] * r),
            Math.cos(a[1] * r) * Math.sin(b[1] * r) - Math.sin(a[1] * r) * Math.cos(b[1] * r) * Math.cos(delta)
        ) /
            r +
            360) %
        360
    )
}
