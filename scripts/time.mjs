// Ambiguous or nonexistent local times need manual review rather than a guessed offset.
export function localToInstant(value, timeZone) {
    if (!value) return null
    if (/([zZ]|[+-]\d{2}:?\d{2})$/.test(value))
        return Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null
    const match = value.match(/^(\d{4})[-:](\d\d)[-:](\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?$/)
    if (!match) return null
    const target = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6] || '00'}`
    const wall = Date.parse(target + 'Z')
    const formatter = new Intl.DateTimeFormat('en-CA', {
        timeZone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hourCycle: 'h23'
    })
    const parts = (ms) => {
        const fields = Object.fromEntries(formatter.formatToParts(new Date(ms)).map((p) => [p.type, p.value]))
        return `${fields.year}-${fields.month}-${fields.day}T${fields.hour}:${fields.minute}:${fields.second}`
    }
    const candidates = new Set()
    for (let h = -36; h <= 36; h += 6) {
        const sample = wall + h * 3600000
        const offset = Date.parse(parts(sample) + 'Z') - sample
        const instant = wall - offset
        if (parts(instant) === target) candidates.add(instant)
    }
    return candidates.size === 1 ? new Date([...candidates][0]).toISOString() : null
}
export function parseCsv(text) {
    const rows = []
    let row = [],
        cell = '',
        quoted = false
    for (let i = 0; i < text.length; i++) {
        const c = text[i]
        if (c === '"') {
            if (quoted && text[i + 1] === '"') {
                cell += '"'
                i++
            } else quoted = !quoted
        } else if (c === ',' && !quoted) {
            row.push(cell)
            cell = ''
        } else if ((c === '\n' || c === '\r') && !quoted) {
            if (c === '\r' && text[i + 1] === '\n') i++
            row.push(cell)
            if (row.some(Boolean)) rows.push(row)
            row = []
            cell = ''
        } else cell += c
    }
    if (quoted) throw new Error('CSV 따옴표가 닫히지 않았습니다')
    row.push(cell)
    if (row.some(Boolean)) rows.push(row)
    const headers = rows.shift()?.map((s) => s.replace(/^\uFEFF/, '').trim()) || []
    return rows.map((values) => Object.fromEntries(headers.map((h, i) => [h, values[i]?.trim() || ''])))
}
