import { cp, mkdir, readFile, writeFile, readdir, symlink, rm } from 'node:fs/promises'
import { resolve, join, basename } from 'node:path'
import { spawnSync, spawn } from 'node:child_process'

const source = resolve(import.meta.dirname, '..')
const args = process.argv.slice(2)
const id = args[args.indexOf('--trip') + 1]
const port = args.includes('--port') ? Number(args[args.indexOf('--port') + 1]) : 4180
if (
    !args.includes('--trip') ||
    !/^[a-z0-9-]+$/.test(id || '') ||
    !Number.isInteger(port) ||
    port < 1024 ||
    port > 65535
)
    throw new Error('사용법: npm run trip:preview -- --trip ID [--port 4180] [--build-only]')

async function discover(dir) {
    const entries = await readdir(dir, { withFileTypes: true })
    return (
        await Promise.all(
            entries.map((entry) =>
                entry.isDirectory()
                    ? discover(join(dir, entry.name))
                    : entry.name === 'index.json'
                      ? [join(dir, entry.name)]
                      : []
            )
        )
    ).flat()
}
const path = (await discover(join(source, 'content/trips'))).find((file) => file.endsWith(`/${id}/index.json`))
if (!path) throw new Error(`여행을 찾을 수 없습니다: ${id}`)
const relative = path.slice(source.length + 1)
const root = join(source, '.worklog/draft-preview', id)
await rm(root, { recursive: true, force: true })
await mkdir(root, { recursive: true })
for (const name of [
    'app',
    'server',
    'data',
    'i18n',
    'public',
    'scripts',
    'content',
    'nuxt.config.ts',
    'tsconfig.json',
    'package.json',
    'eslint.config.mjs'
])
    await cp(join(source, name), join(root, name), { recursive: true })
await symlink(join(source, 'node_modules'), join(root, 'node_modules'), 'dir')
const tripPath = join(root, relative)
const trip = JSON.parse(await readFile(tripPath, 'utf8'))
trip.status = 'published'
trip.visibility = 'public'
await writeFile(tripPath, JSON.stringify(trip, null, 4))
const photoPath = join(resolve(tripPath, '..'), 'photos.json')
const photos = JSON.parse(await readFile(photoPath, 'utf8'))
for (const photo of photos) {
    const paths = [...new Set([photo.src, photo.fullSrc, ...(photo.variants || []).map((v) => v.src)].filter(Boolean))]
    for (const file of paths) {
        if (!file.startsWith(`images/trips/${id}/`) || file.includes('..')) throw new Error('잘못된 초안 이미지 경로')
        if (!photo.approved) {
            const target = join(root, 'public', file)
            await mkdir(resolve(target, '..'), { recursive: true })
            await cp(join(source, 'private/processed', id, basename(file)), target)
        }
    }
    // The isolated renderer requires this flag. Source approval remains unchanged.
    photo.approved = true
}
await writeFile(photoPath, JSON.stringify(photos, null, 4))
await writeFile(
    join(root, 'app/plugins/draft-preview.ts'),
    `export default defineNuxtPlugin(() => {\n    useHead({ meta: [{ name: 'robots', content: 'noindex,nofollow' }] })\n})\n`
)
const env = { ...process.env }
delete env.TRIPLOG_CONTENT_ROOT
for (const command of [
    ['scripts/content.mjs', 'validate'],
    ['scripts/og.mjs'],
    [join(source, 'node_modules/@nuxt/cli/bin/nuxi.mjs'), 'generate']
]) {
    const result = spawnSync(process.execPath, command, { cwd: root, stdio: 'inherit', env })
    if (result.status !== 0) throw new Error(`초안 미리보기 생성 실패: ${command.join(' ')}`)
}
console.log(
    `비공개 로컬 초안입니다. 원본의 공개 상태와 운영 데이터는 변경하지 않았습니다.\nhttp://127.0.0.1:${port}/triplog/journeys/${id}/`
)
if (!args.includes('--build-only')) {
    const server = spawn(process.execPath, [join(source, 'scripts/preview.mjs')], {
        cwd: source,
        stdio: 'inherit',
        env: { ...env, PORT: String(port), PREVIEW_ROOT: join(root, '.output/public') }
    })
    for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.kill(signal))
    server.on('exit', (code) => process.exit(code ?? 0))
}
