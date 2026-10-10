import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { createHash, randomBytes, scryptSync } from 'node:crypto'
import { once } from 'node:events'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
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
  const url = `http://127.0.0.1:${port}`
  const deadline = Date.now() + 12000
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`O servidor encerrou durante a inicialização: ${child.logs}`)
    try {
      await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(1000) })
      return child
    } catch {
      await delay(100)
    }
  }
  child.kill('SIGKILL')
  throw new Error(`O servidor não iniciou no prazo: ${child.logs}`)
}

async function stopServer(child) {
  if (!child || child.exitCode !== null) return
  const exited = once(child, 'exit')
  let timeoutId
  const timeout = new Promise((resolve) => {
    timeoutId = setTimeout(() => {
      child.kill('SIGKILL')
      resolve()
    }, 3000)
  })
  child.kill('SIGTERM')
  await Promise.race([exited, timeout])
  clearTimeout(timeoutId)
}

test('state conflicts, trusted client IPs, and sessions survive restarts without replacing corrupt JSON', { timeout: 45000 }, async () => {
  const directory = await mkdtemp(path.join(tmpdir(), 'verdant-server-test-'))
  const port = await freePort()
  const password = 'verdant-test-password-2026'
  const salt = randomBytes(16)
  const derived = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
  const passwordHash = `scrypt$16384$8$1$${salt.toString('hex')}$${derived.toString('hex')}`
  const statePath = path.join(directory, 'verdant.json')
  const sessionsPath = path.join(directory, 'sessions.json')
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    PORT: String(port),
    TRUST_PROXY_HOPS: '0',
    VERDANT_USERS_JSON: JSON.stringify([{ username: 'test-user', email: 'test@example.com', passwordHash }]),
    VERDANT_DATA_FILE: statePath,
    VERDANT_SESSIONS_FILE: sessionsPath,
    VERDANT_TASKS_FILE: path.join(directory, 'tasks.json'),
    VERDANT_PREFERENCES_FILE: path.join(directory, 'preferences.json'),
    VERDANT_TEAM_USERS_FILE: path.join(directory, 'team-users.json'),
    VERDANT_CUSTOMERS_FILE: path.join(directory, 'customers.json'),
  }
  for (const key of ['DB_HOST', 'DB_PORT', 'DB_NAME', 'DB_USER', 'DB_PASSWORD']) delete env[key]

  let child
  const baseUrl = `http://127.0.0.1:${port}`
  try {
    child = await startServer(env, port)
    const login = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'test-user', password, rememberMe: true }),
    })
    assert.equal(login.status, 200)
    const cookie = login.headers.get('set-cookie')?.split(';', 1)[0]
    assert.ok(cookie)
    assert.ok((await login.json()).user.exp > Date.now() + 29 * 24 * 60 * 60 * 1000)

    const initialResponse = await fetch(`${baseUrl}/api/state`, { headers: { Cookie: cookie } })
    assert.equal(initialResponse.status, 200)
    const initial = await initialResponse.json()
    const save = await fetch(`${baseUrl}/api/state`, {
      method: 'PUT',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(initial),
    })
    assert.equal(save.status, 200)
    const saved = await save.json()
    assert.equal(saved.revision, initial.revision + 1)

    const stale = await fetch(`${baseUrl}/api/state`, {
      method: 'PUT',
      headers: { Cookie: cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(initial),
    })
    assert.equal(stale.status, 409)
    assert.equal((await stale.json()).state.revision, saved.revision)

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const failedLogin = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': `198.51.100.${attempt + 1}` },
        body: JSON.stringify({ username: 'missing-user', password: 'invalid' }),
      })
      assert.equal(failedLogin.status, 401)
    }
    const spoofedLimitAttempt = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.99' },
      body: JSON.stringify({ username: 'missing-user', password: 'invalid' }),
    })
    assert.equal(spoofedLimitAttempt.status, 429)

    const token = cookie.slice(cookie.indexOf('=') + 1)
    const storedSessions = JSON.parse(await readFile(sessionsPath, 'utf8'))
    assert.ok(storedSessions[createHash('sha256').update(token).digest('hex')])
    assert.equal(Object.hasOwn(storedSessions, token), false)

    await stopServer(child)
    child = await startServer(env, port)
    const restoredSession = await fetch(`${baseUrl}/api/auth/session`, { headers: { Cookie: cookie } })
    assert.equal(restoredSession.status, 200)
    const logout = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST', headers: { Cookie: cookie } })
    assert.equal(logout.status, 200)
    assert.equal((await fetch(`${baseUrl}/api/auth/session`, { headers: { Cookie: cookie } })).status, 401)

    await stopServer(child)
    child = null
    const corruptContents = '{"events":'
    await writeFile(statePath, corruptContents, 'utf8')
    child = await startServer(env, port)
    const health = await fetch(`${baseUrl}/api/health`)
    assert.equal(health.status, 500)
    assert.match((await health.json()).error, /JSON inválido/)
    assert.equal(await readFile(statePath, 'utf8'), corruptContents)
  } finally {
    await stopServer(child)
    await rm(directory, { recursive: true, force: true })
  }
})
