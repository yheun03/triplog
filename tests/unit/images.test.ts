import { it, expect } from 'vitest'
import { mkdtemp, mkdir, writeFile, readFile, rm, readdir } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { spawnSync } from 'node:child_process'
import sharp from 'sharp'
it('사진 dry-run, 비공개 가공, 공개 승격과 중복 방지 및 EXIF 제거', async () => {
    const root = await mkdtemp(join(tmpdir(), 'triplog-image-'))
    try {
        const dir = join(root, 'content/trips/2026/demo'),
            source = join(root, 'originals')
        await mkdir(dir, { recursive: true })
        await mkdir(source)
        await writeFile(
            join(dir, 'index.json'),
            JSON.stringify({ id: 'demo', startDate: '2026-01-01', endDate: '2026-01-02' })
        )
        await writeFile(join(dir, 'photos.json'), '[]')
        const original = await sharp({ create: { width: 1200, height: 800, channels: 3, background: '#4a7767' } })
            .jpeg()
            .withExif({ IFD0: { Artist: 'PRIVATE_SENTINEL' } })
            .withMetadata({ orientation: 6 })
            .toBuffer()
        await writeFile(join(source, 'original.jpg'), original)
        const run = (flags: string[]) =>
            spawnSync(
                process.execPath,
                [resolve('scripts/images.mjs'), '--trip', 'demo', '--source', source, ...flags],
                { encoding: 'utf8', env: { ...process.env, TRIPLOG_CONTENT_ROOT: root } }
            )
        expect(run(['--dry-run']).status).toBe(0)
        expect(JSON.parse(await readFile(join(dir, 'photos.json'), 'utf8'))).toHaveLength(0)
        const pending = run([])
        expect(pending.status, pending.stderr).toBe(0)
        let photos = JSON.parse(await readFile(join(dir, 'photos.json'), 'utf8'))
        expect(photos).toHaveLength(1)
        expect(photos[0].approved).toBe(false)
        const approved = run(['--approved'])
        expect(approved.status, approved.stderr).toBe(0)
        photos = JSON.parse(await readFile(join(dir, 'photos.json'), 'utf8'))
        expect(photos).toHaveLength(1)
        expect(photos[0].approved).toBe(true)
        const output = await sharp(join(root, 'public', photos[0].src)).metadata()
        expect(output.width).toBeLessThanOrEqual(800)
        expect(output.exif).toBeUndefined()
        expect(await readFile(join(source, 'original.jpg'))).toEqual(original)
        expect(run(['--approved']).status).toBe(0)
        expect(JSON.parse(await readFile(join(dir, 'photos.json'), 'utf8'))).toHaveLength(1)
        expect(await readdir(source)).toEqual(['original.jpg'])
    } finally {
        await rm(root, { recursive: true, force: true })
    }
})
