import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { randomBytes, scryptSync } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import path from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import test from 'node:test'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const serverPath = path.join(projectRoot, 'server.mjs')

async function freePort() {
  const listener = createServer()
  await new Promise((resolve, reject) => listener.once('error', reject).listen(0, '127.0.0.1', resolve))
  const { port } = listener.address()
  await new Promise((resolve, reject) => listener.close((error) => error ? reject(error) : resolve()))
  return port
}

async function startServer(env, port) {
  const child = spawn(process.execPath, [serverPath], { cwd: projectRoot, env, stdio: ['ignore', 'pipe', 'pipe'] })
  child.logs = ''
  child.stdout.setEncoding('utf8').on('data', (chunk) => { child.logs += chunk })
  child.stderr.setEncoding('utf8').on('data', (chunk) => { child.logs += chunk })
  const deadline = Date.now() + 12000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Server exited during startup: ${child.logs}`)
    try {
      await fetch(`http://127.0.0.1:${port}/api/health`, { signal: AbortSignal.timeout(1000) })
      return child
    } catch {
      await delay(100)
    }
  }
  child.kill('SIGKILL')
  throw new Error(`Server did not start: ${child.logs}`)
}

async function stopServer(child) {
  if (!child || child.exitCode !== null) return
  const exited = once(child, 'exit')
  const timer = setTimeout(() => child.kill('SIGKILL'), 3000)
  child.kill('SIGTERM')
  await exited
  clearTimeout(timer)
}

function hashFor(password) {
  const salt = randomBytes(16)
  return `scrypt$16384$8$1$${salt.toString('hex')}$${scryptSync(password, salt, 64).toString('hex')}`
}

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from('fake-png-body')])
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from('fake-jpeg-body')])

test('/api/content-plan: auth, CRUD, artwork, viewer read-only, persistence and write queue', { timeout: 60000 }, async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'verdant-content-plan-'))
  const port = await freePort()
  const base = `http://127.0.0.1:${port}`
  const password = 'content-plan-test'
  const passwordHash = hashFor(password)
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    PORT: String(port),
    VERDANT_USERS_JSON: JSON.stringify(['admin', 'operator', 'viewer'].map((role) => ({ username: role, passwordHash, role, active: true }))),
    VERDANT_SESSIONS_FILE: path.join(directory, 'sessions.json'),
    VERDANT_CONTENT_PLAN_FILE: path.join(directory, 'content-plan.json'),
    VERDANT_CONTENT_ARTWORKS_DIR: path.join(directory, 'artworks'),
  }
  for (const key of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'DB_PORT']) delete env[key]
  let child
  const login = async (username) => {
    const response = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) })
    assert.equal(response.status, 200)
    return response.headers.get('set-cookie').split(';')[0]
  }
  const call = (cookie, url, method = 'GET', body, headers = {}) => fetch(`${base}${url}`, { method, headers: { Cookie: cookie, ...headers }, body })
  const json = (cookie, url, method, value) => call(cookie, url, method, value === undefined ? undefined : JSON.stringify(value), { 'Content-Type': 'application/json' })
  const sample = (title) => ({ title, scheduledAt: '2027-03-10T18:00:00-03:00', format: 'feed', status: 'waiting', event: 'GOSTOSO', instagramCaption: 'Legenda IG', facebookCaption: 'Legenda FB', channels: ['instagram', 'facebook'] })

  try {
    child = await startServer(env, port)

    assert.equal((await fetch(`${base}/api/content-plan`)).status, 401)
    assert.equal((await fetch(`${base}/api/content-plan/x/image`)).status, 401)

    const admin = await login('admin')
    const operator = await login('operator')
    const viewer = await login('viewer')

    const initial = await (await json(admin, '/api/content-plan')).json()
    assert.ok(Array.isArray(initial.items))

    const created = await json(admin, '/api/content-plan', 'POST', sample('Post de teste'))
    assert.equal(created.status, 201)
    const item = await created.json()
    assert.deepEqual(item.channels, ['instagram', 'facebook'])
    assert.equal(item.facebookCaption, 'Legenda FB')

    const updated = await json(operator, `/api/content-plan/${item.id}`, 'PUT', { ...sample('Post editado'), channels: ['facebook'], status: 'progress' })
    assert.equal(updated.status, 200)
    const edited = await updated.json()
    assert.equal(edited.title, 'Post editado')
    assert.deepEqual(edited.channels, ['facebook'])

    // Viewer reads but cannot write.
    const viewerList = await (await json(viewer, '/api/content-plan')).json()
    assert.ok(viewerList.items.some((entry) => entry.id === item.id))
    assert.equal((await json(viewer, '/api/content-plan', 'POST', sample('Nope'))).status, 403)
    assert.equal((await json(viewer, `/api/content-plan/${item.id}`, 'PUT', sample('Nope'))).status, 403)
    assert.equal((await json(viewer, `/api/content-plan/${item.id}`, 'DELETE')).status, 403)
    assert.equal((await call(viewer, `/api/content-plan/${item.id}/image`, 'PUT', PNG, { 'Content-Type': 'image/png' })).status, 403)
    assert.equal((await call(viewer, `/api/content-plan/${item.id}/image`, 'DELETE')).status, 403)

    // Artwork upload validation.
    const imageUrl = `/api/content-plan/${item.id}/image`
    assert.equal((await call(admin, imageUrl, 'GET')).status, 404)
    assert.equal((await call(admin, imageUrl, 'PUT', Buffer.from('<svg></svg>'), { 'Content-Type': 'image/png' })).status, 415)
    assert.equal((await call(admin, imageUrl, 'PUT', PNG, { 'Content-Type': 'image/jpeg' })).status, 415)
    const big = await call(admin, imageUrl, 'PUT', Buffer.concat([PNG, Buffer.alloc(12 * 1024 * 1024)]), { 'Content-Type': 'image/png' }).catch(() => ({ status: 413, text: async () => '' }))
    assert.equal(big.status, 413)
    await delay(200)
    for (let attempt = 0; attempt < 3; attempt += 1) await fetch(`${base}/api/health`).catch(() => {})
    const missing = await call(admin, '/api/content-plan/missing/image', 'PUT', PNG, { 'Content-Type': 'image/png' })
    assert.equal(missing.status, 404)
    assert.deepEqual(await readdir(env.VERDANT_CONTENT_ARTWORKS_DIR).catch(() => []), [])

    const uploaded = await call(operator, imageUrl, 'PUT', PNG, { 'Content-Type': 'image/png' })
    assert.equal(uploaded.status, 200)
    const withImage = await uploaded.json()
    assert.equal(withImage.imageUrl, imageUrl)
    assert.equal(withImage.imageType, 'image/png')

    // Protected read: needs a session, correct type, no caching, no public URL.
    assert.equal((await fetch(`${base}${imageUrl}`)).status, 401)
    const read = await call(viewer, imageUrl)
    assert.equal(read.status, 200)
    assert.equal(read.headers.get('content-type'), 'image/png')
    assert.match(read.headers.get('cache-control'), /no-store/)
    assert.equal(read.headers.get('x-content-type-options'), 'nosniff')
    assert.ok(Buffer.from(await read.arrayBuffer()).equals(PNG))
    const [pngFile] = await readdir(env.VERDANT_CONTENT_ARTWORKS_DIR)
    assert.ok(pngFile.endsWith('.png'))

    // Replace removes the old file.
    const replaced = await call(admin, imageUrl, 'PUT', JPEG, { 'Content-Type': 'image/jpeg' })
    assert.equal(replaced.status, 200)
    const files = await readdir(env.VERDANT_CONTENT_ARTWORKS_DIR)
    assert.equal(files.length, 1)
    assert.ok(files[0].endsWith('.jpg'))
    const replacedRead = await call(admin, imageUrl)
    assert.equal(replacedRead.headers.get('content-type'), 'image/jpeg')

    // Editing metadata never touches the server-controlled artwork fields.
    const keepImage = await (await json(admin, `/api/content-plan/${item.id}`, 'PUT', { ...sample('Sem trocar arte'), imageFilename: '../../etc/passwd', imageType: 'text/html' })).json()
    assert.equal(keepImage.imageUrl, imageUrl)
    assert.equal((await call(admin, imageUrl)).headers.get('content-type'), 'image/jpeg')

    // Persistence across restart.
    await stopServer(child)
    child = await startServer(env, port)
    const adminAfter = await login('admin')
    const persisted = (await (await json(adminAfter, '/api/content-plan')).json()).items.find((entry) => entry.id === item.id)
    assert.equal(persisted.title, 'Sem trocar arte')
    assert.equal(persisted.imageUrl, imageUrl)
    assert.equal((await call(adminAfter, imageUrl)).status, 200)

    // Remove artwork.
    const removed = await call(adminAfter, imageUrl, 'DELETE')
    assert.equal(removed.status, 200)
    assert.equal((await removed.json()).imageUrl, '')
    assert.equal((await call(adminAfter, imageUrl)).status, 404)
    assert.deepEqual(await readdir(env.VERDANT_CONTENT_ARTWORKS_DIR), [])

    // Concurrent writes must all survive.
    const results = await Promise.all(Array.from({ length: 20 }, (_, index) => json(adminAfter, '/api/content-plan', 'POST', sample(`Concorrente ${index}`))))
    assert.ok(results.every((response) => response.status === 201))
    const afterBurst = (await (await json(adminAfter, '/api/content-plan')).json()).items
    for (let index = 0; index < 20; index += 1) assert.ok(afterBurst.some((entry) => entry.title === `Concorrente ${index}`), `missing Concorrente ${index}`)
    const stored = JSON.parse(await readFile(env.VERDANT_CONTENT_PLAN_FILE, 'utf8'))
    assert.equal(stored.filter((entry) => entry.title.startsWith('Concorrente ')).length, 20)

    // Delete removes the item and its artwork.
    await call(adminAfter, imageUrl, 'PUT', PNG, { 'Content-Type': 'image/png' })
    assert.equal((await readdir(env.VERDANT_CONTENT_ARTWORKS_DIR)).length, 1)
    assert.equal((await json(adminAfter, `/api/content-plan/${item.id}`, 'DELETE')).status, 200)
    assert.deepEqual(await readdir(env.VERDANT_CONTENT_ARTWORKS_DIR), [])
    assert.equal((await json(adminAfter, `/api/content-plan/${item.id}`, 'DELETE')).status, 404)
    assert.equal((await (await json(adminAfter, '/api/content-plan')).json()).items.some((entry) => entry.id === item.id), false)
  } finally {
    await stopServer(child)
    await rm(directory, { recursive: true, force: true })
  }
})

test('/api/content-plan: uploads are refused in production without a safe artwork directory', { timeout: 30000 }, async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'verdant-content-prod-'))
  const port = await freePort()
  const base = `http://127.0.0.1:${port}`
  const password = 'content-plan-test'
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    PORT: String(port),
    VERDANT_USERS_JSON: JSON.stringify([{ username: 'admin', passwordHash: hashFor(password), role: 'admin', active: true }]),
    VERDANT_SESSIONS_FILE: path.join(directory, 'sessions.json'),
    VERDANT_CONTENT_PLAN_FILE: path.join(directory, 'content-plan.json'),
    VERDANT_CONTENT_ARTWORKS_DIR: path.join(directory, 'hbuilds', 'artworks'),
  }
  for (const key of ['DB_HOST', 'DB_NAME', 'DB_USER', 'DB_PASSWORD', 'DB_PORT']) delete env[key]
  let child
  try {
    child = await startServer(env, port)
    const login = await fetch(`${base}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'admin', password }) })
    const cookie = login.headers.get('set-cookie').split(';')[0]
    const created = await fetch(`${base}/api/content-plan`, { method: 'POST', headers: { Cookie: cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'X', scheduledAt: '2027-03-10T18:00:00-03:00', format: 'feed', status: 'waiting' }) })
    assert.equal(created.status, 201)
    const { id } = await created.json()
    const upload = await fetch(`${base}/api/content-plan/${id}/image`, { method: 'PUT', headers: { Cookie: cookie, 'Content-Type': 'image/png' }, body: PNG })
    assert.equal(upload.status, 503)
  } finally {
    await stopServer(child)
    await rm(directory, { recursive: true, force: true })
  }
})
