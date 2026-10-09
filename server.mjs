import { createServer } from 'node:http'
import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { migrateVerdantState } from './lib/verdant-state-migration.mjs'
import { PUBLIC_FORM_META, personalizeFormShareHtml } from './lib/public-form-meta.mjs'

const root = path.dirname(fileURLToPath(import.meta.url))
const dist = path.join(root, 'dist')
const seedPath = path.join(root, 'src', 'features', 'verdant', 'seed.json')
const dataPath = process.env.VERDANT_DATA_FILE || path.join(root, 'storage', 'verdant.json')
const tasksPath = process.env.VERDANT_TASKS_FILE || path.join(root, 'storage', 'tasks.json')
const preferencesPath = process.env.VERDANT_PREFERENCES_FILE || path.join(root, 'storage', 'preferences.json')
const teamUsersPath = process.env.VERDANT_TEAM_USERS_FILE || path.join(root, 'storage', 'team-users.json')
const customersPath = process.env.VERDANT_CUSTOMERS_FILE || path.join(root, 'storage', 'customers.json')
const port = Number(process.env.PORT || 3000)
const scrypt = promisify(scryptCallback)
const SESSION_COOKIE = 'verdant_session'
const SESSION_TTL = 12 * 60 * 60 * 1000
const sessions = new Map()
const loginAttempts = new Map()
const submissionAttempts = new Map()
const PUBLIC_FORM_KEYS = { djs: 'DJS', influencers: 'INFLUENCIADORES', lover: 'LISTA_LOVERS', vip: 'VIP', aniversario: 'ANIVERSARIO' }
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon',
}

let currentState
let writeQueue = Promise.resolve()
let teamUserMutationQueue = Promise.resolve()

async function readJsonFile(filePath, fallback) {
  try { return JSON.parse(await readFile(filePath, 'utf8')) }
  catch { return fallback }
}

function writeJsonFile(filePath, value) {
  const json = JSON.stringify(value, null, 2)
  writeQueue = writeQueue.then(async () => {
    await mkdir(path.dirname(filePath), { recursive: true })
    const temporary = `${filePath}.${process.pid}.tmp`
    await writeFile(temporary, json, 'utf8')
    await rename(temporary, filePath)
  })
  return writeQueue
}

async function readState() {
  if (currentState) return currentState
  try {
    currentState = JSON.parse(await readFile(dataPath, 'utf8'))
  } catch {
    currentState = JSON.parse(await readFile(seedPath, 'utf8'))
    await saveState(currentState)
  }
  const seed = JSON.parse(await readFile(seedPath, 'utf8'))
  const migration = migrateVerdantState(currentState, seed)
  currentState = migration.state
  if (migration.changed) {
    await saveState(currentState)
  }
  return currentState
}

function saveState(state) {
  currentState = state
  const json = JSON.stringify(state, null, 2)
  writeQueue = writeQueue.then(async () => {
    await mkdir(path.dirname(dataPath), { recursive: true })
    const temporary = `${dataPath}.${process.pid}.tmp`
    await writeFile(temporary, json, 'utf8')
    await rename(temporary, dataPath)
  })
  return writeQueue
}

function sendJson(response, status, value) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' })
  response.end(JSON.stringify(value))
}

function digitsOnly(value) { return String(value ?? '').replace(/\D/g, '') }

function validCpf(value) {
  const cpf = digitsOnly(value)
  if (cpf.length !== 11 || /^(\d)\1+$/.test(cpf)) return false
  const digit = (length) => {
    const sum = [...cpf.slice(0, length)].reduce((total, number, index) => total + Number(number) * (length + 1 - index), 0)
    const remainder = (sum * 10) % 11
    return remainder === 10 ? 0 : remainder
  }
  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10])
}

function normalizeImportedCustomer(value, sourceSystem) {
  const sourceId = String(value.sourceId ?? '').trim().slice(0, 128)
  const name = String(value.name ?? '').trim().slice(0, 160)
  if (!sourceId || !name) {
    const error = new Error('Cada registro precisa de identificador de origem e nome.')
    error.status = 400
    throw error
  }
  const cpf = String(value.cpf ?? '').trim().slice(0, 40)
  const valid = validCpf(cpf)
  const phone = String(value.phone ?? '').trim().slice(0, 50)
  const email = String(value.email ?? '').trim().toLowerCase().slice(0, 254)
  const flags = Array.isArray(value.qualityFlags) ? value.qualityFlags.map((flag) => String(flag).slice(0, 80)).slice(0, 12) : []
  if (cpf && !valid && !flags.includes('CPF para revisão')) flags.push('CPF para revisão')
  return {
    sourceSystem: String(sourceSystem || 'verdant-export').trim().slice(0, 80), sourceId, name, cpf,
    cpfValid: valid, cpfKey: valid ? digitsOnly(cpf) : '', email,
    emailKey: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? email : '', phone,
    phoneKey: [10, 11].includes(digitsOnly(phone).length) || (digitsOnly(phone).startsWith('55') && [12, 13].includes(digitsOnly(phone).length)) ? digitsOnly(phone) : '',
    birthday: String(value.birthday ?? '').slice(0, 32),
    presenceCount: Math.max(0, Math.min(1000000, Math.trunc(Number(value.presenceCount) || 0))),
    firstEntryAt: String(value.firstEntryAt ?? '').slice(0, 32), lastVisitAt: String(value.lastVisitAt ?? '').slice(0, 32),
    availableBalance: Math.max(0, Math.min(1_000_000_000, Number(value.availableBalance) || 0)),
    consumption: Math.max(0, Math.min(1_000_000_000, Number(value.consumption) || 0)),
    sourceEventId: String(value.sourceEventId ?? '').slice(0, 128),
    firstInteractionAt: String(value.firstInteractionAt ?? '').slice(0, 32),
    qualityFlags: flags,
    importedAt: String(value.importedAt ?? new Date().toISOString()),
    updatedAt: new Date().toISOString(),
  }
}

function mergeCustomer(existing, incoming) {
  const merged = { ...existing }
  for (const key of ['name', 'cpf', 'email', 'phone', 'birthday', 'firstEntryAt', 'lastVisitAt', 'sourceEventId', 'firstInteractionAt']) {
    if (incoming[key]) merged[key] = incoming[key]
  }
  for (const key of ['presenceCount', 'availableBalance', 'consumption']) {
    if (Number.isFinite(incoming[key])) merged[key] = incoming[key]
  }
  if (incoming.cpfValid) { merged.cpfValid = true; merged.cpfKey = incoming.cpfKey }
  if (incoming.emailKey) merged.emailKey = incoming.emailKey
  if (incoming.phoneKey) merged.phoneKey = incoming.phoneKey
  merged.qualityFlags = [...new Set([...(existing.qualityFlags || []), ...(incoming.qualityFlags || [])])]
  merged.sourceRefs = [...new Map([...(existing.sourceRefs || []), { system: incoming.sourceSystem, id: incoming.sourceId }].map((ref) => [`${ref.system}:${ref.id}`, ref])).values()]
  merged.updatedAt = incoming.updatedAt
  return merged
}

let customerMutationQueue = Promise.resolve()
function importCustomers(sourceSystem, rows) {
  const operation = customerMutationQueue.then(async () => {
    const current = await readJsonFile(customersPath, [])
    const records = Array.isArray(current) ? current : []
    const bySource = new Map()
    const byCpf = new Map()
    records.forEach((customer, index) => {
      const sourceKey = `source:${customer.sourceSystem}:${customer.sourceId}`
      if (customer.sourceId) bySource.set(sourceKey, index)
      if (customer.cpfKey && customer.cpfValid) byCpf.set(customer.cpfKey, index)
    })
    let created = 0
    let updated = 0
    for (const raw of rows) {
      const incoming = normalizeImportedCustomer(raw, sourceSystem)
      const sourceKey = `source:${incoming.sourceSystem}:${incoming.sourceId}`
      const index = bySource.get(sourceKey) ?? (incoming.cpfKey ? byCpf.get(incoming.cpfKey) : undefined)
      if (index === undefined) {
        const customer = { ...incoming, id: `customer-${randomBytes(12).toString('hex')}`, sourceRefs: [{ system: incoming.sourceSystem, id: incoming.sourceId }] }
        records.push(customer)
        const createdIndex = records.length - 1
        bySource.set(sourceKey, createdIndex)
        if (incoming.cpfKey) byCpf.set(incoming.cpfKey, createdIndex)
        created++
      } else {
        const customer = mergeCustomer(records[index], incoming)
        records[index] = customer
        bySource.set(sourceKey, index)
        if (customer.cpfKey) byCpf.set(customer.cpfKey, index)
        updated++
      }
    }
    await writeJsonFile(customersPath, records)
    return { created, updated, total: records.length }
  })
  customerMutationQueue = operation.catch(() => {})
  return operation
}

function cookieValue(request, name) {
  const prefix = `${name}=`
  return (request.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix))?.slice(prefix.length) || ''
}

function sessionUser(request) {
  const token = cookieValue(request, SESSION_COOKIE)
  const session = token ? sessions.get(token) : null
  if (!session || session.expiresAt <= Date.now()) {
    if (token) sessions.delete(token)
    return null
  }
  return { email: session.email || session.username, username: session.username, role: 'admin', exp: session.expiresAt }
}

function environmentUsers() {
  try {
    const users = JSON.parse(process.env.VERDANT_USERS_JSON || '[]')
    return Array.isArray(users) ? users.filter((user) => typeof user.passwordHash === 'string' && (typeof user.username === 'string' || typeof user.email === 'string')) : []
  } catch {
    return []
  }
}

async function configuredUsers() {
  const storedUsers = await readJsonFile(teamUsersPath, [])
  const allUsers = [...environmentUsers(), ...(Array.isArray(storedUsers) ? storedUsers : [])]
  const seen = new Set()
  return allUsers.filter((user) => {
    if (typeof user.passwordHash !== 'string' || (typeof user.username !== 'string' && typeof user.email !== 'string')) return false
    const identity = String(user.username || user.email).trim().toLowerCase()
    if (!identity || seen.has(identity)) return false
    seen.add(identity)
    return true
  })
}

function publicTeamUsers(users) {
  return users.filter((user) => user.active !== false).map((user) => ({
    username: String(user.username || user.email?.split('@')[0] || ''),
    displayName: String(user.displayName || user.name || user.username || user.email?.split('@')[0] || ''),
    email: String(user.email || ''),
  })).filter((user) => user.username)
}

function validTask(value, existing = {}, users = []) {
  const assignee = String(value.assignee || '')
  const assignedUser = publicTeamUsers(users).find((user) => user.username === assignee)
  const task = {
    id: String(existing.id || value.id || `task-${Date.now().toString(36)}-${randomBytes(3).toString('hex')}`),
    title: String(value.title || '').trim().slice(0, 180),
    description: String(value.description || '').trim().slice(0, 2000),
    status: String(value.status || 'todo'),
    label: String(value.label || 'feature'),
    priority: String(value.priority || 'medium'),
    assignee,
    assigneeName: assignedUser?.displayName || (assignee === existing.assignee ? existing.assigneeName : '') || '',
    dueDate: String(value.dueDate || ''),
    createdAt: existing.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  if (task.title.length < 2) throw new Error('Informe um título com pelo menos 2 caracteres.')
  if (!['backlog', 'todo', 'in progress', 'done', 'canceled'].includes(task.status)) throw new Error('Status inválido.')
  if (!['documentation', 'feature', 'bug'].includes(task.label)) throw new Error('Categoria inválida.')
  if (!['low', 'medium', 'high', 'critical'].includes(task.priority)) throw new Error('Prioridade inválida.')
  if (task.dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(task.dueDate)) throw new Error('Prazo inválido.')
  if (task.assignee && !assignedUser && task.assignee !== existing.assignee) throw new Error('Selecione um membro ativo da equipe.')
  return task
}

async function passwordMatches(password, storedHash) {
  const [algorithm, cost, blockSize, parallelism, saltHex, expectedHex] = String(storedHash).split('$')
  if (algorithm !== 'scrypt' || !saltHex || !expectedHex) return false
  const expected = Buffer.from(expectedHex, 'hex')
  if (expected.length !== 64) return false
  try {
    const actual = await scrypt(password, Buffer.from(saltHex, 'hex'), 64, {
      N: Number(cost), r: Number(blockSize), p: Number(parallelism), maxmem: 64 * 1024 * 1024,
    })
    return timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

async function passwordHash(password) {
  const salt = randomBytes(16)
  const derived = await scrypt(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 })
  return `scrypt$16384$8$1$${salt.toString('hex')}$${derived.toString('hex')}`
}

function queueTeamUserMutation(operation) {
  const result = teamUserMutationQueue.then(operation)
  teamUserMutationQueue = result.catch(() => {})
  return result
}

function requestIp(request) {
  return String(request.headers['x-forwarded-for'] || request.socket.remoteAddress || 'unknown').split(',')[0].trim()
}

function loginIsLimited(ip) {
  const entry = loginAttempts.get(ip)
  if (!entry) return false
  if (entry.resetAt <= Date.now()) {
    loginAttempts.delete(ip)
    return false
  }
  return entry.count >= 5
}

function recordFailedLogin(ip) {
  const current = loginAttempts.get(ip)
  if (!current || current.resetAt <= Date.now()) loginAttempts.set(ip, { count: 1, resetAt: Date.now() + 15 * 60 * 1000 })
  else current.count += 1
}

function submissionIsLimited(ip) {
  const current = submissionAttempts.get(ip)
  if (!current || current.resetAt <= Date.now()) {
    submissionAttempts.set(ip, { count: 0, resetAt: Date.now() + 60 * 60 * 1000 })
    return false
  }
  return current.count >= 30
}

function recordSubmission(ip) {
  const current = submissionAttempts.get(ip)
  if (current) current.count += 1
}

function secureCookie(request) {
  return process.env.NODE_ENV === 'production' || request.headers['x-forwarded-proto'] === 'https' ? '; Secure' : ''
}

function publicFormData(state, slug) {
  const key = PUBLIC_FORM_KEYS[slug]
  if (!key) return null
  const now = Date.now()
  const configs = state.forms.filter((form) => form.key === key && form.enabled).filter((form) => {
    const event = state.events.find((item) => item.id === form.eventId && item.active)
    if (!event) return false
    const opens = dateTime(form.openAt)
    const closes = dateTime(`${event.date}T${form.cutoff || (key === 'ANIVERSARIO' ? '15:00' : '19:00')}`)
    return Number.isFinite(opens) && Number.isFinite(closes) && now >= opens && now < closes
  })
  const eventIds = new Set(configs.map((form) => form.eventId))
  const events = state.events.filter((event) => event.active && eventIds.has(event.id))
  const kind = key === 'DJS' ? 'DJ' : key === 'INFLUENCIADORES' ? 'INFLUENCIADORES' : ''
  const people = kind ? state.people.filter((person) => person.active && person.kind === kind && person.eventIds.some((id) => eventIds.has(id))).map(({ id, kind: personKind, name, eventIds: linkedEvents, eventDetails }) => ({
    id, kind: personKind, name,
    eventIds: linkedEvents.filter((id) => eventIds.has(id)),
    eventDetails: Object.fromEntries(Object.entries(eventDetails || {}).filter(([id]) => eventIds.has(id))),
  })) : []
  return { key, events, forms: configs, people }
}

async function bodyJson(request) {
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > 1_000_000) throw new Error('A solicitação excede o limite permitido.')
  }
  return JSON.parse(body || '{}')
}

function dateTime(value) {
  if (!value) return Number.NaN
  const text = String(value)
  return Date.parse(text.length === 16 ? `${text}:00-03:00` : text)
}

function weekStart(date) {
  const [year, month, day] = String(date).slice(0, 10).split('-').map(Number)
  const value = new Date(Date.UTC(year, month - 1, day, 12))
  value.setUTCDate(value.getUTCDate() - ((value.getUTCDay() + 6) % 7))
  return value.toISOString().slice(0, 10)
}

function validateSubmission(state, value) {
  const key = String(value.formKey || '')
  const event = state.events.find((item) => item.id === String(value.eventId || '') && item.active)
  const config = state.forms.find((item) => item.key === key && item.eventId === String(value.eventId || '') && item.enabled)
  if (!event || !config) throw new Error('A data escolhida não está disponível neste formulário.')
  const closes = dateTime(`${event.date}T${config.cutoff || (key === 'ANIVERSARIO' ? '15:00' : '19:00')}`)
  if (Date.now() < dateTime(config.openAt) || Date.now() >= closes) throw new Error('As inscrições desta data encerraram ou ainda não abriram.')
  const name = String(value.name || '').trim()
  const phone = String(value.whatsapp || '').replace(/\D/g, '')
  const email = String(value.email || '').trim()
  if (name.length < 3) throw new Error('Informe seu nome completo.')
  if (phone.length < 10 || phone.length > 13) throw new Error('Informe um WhatsApp válido com DDD.')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Informe um e-mail válido.')

  let optionId = ''
  let optionName = ''
  let profileType = ''
  let birthdayDate = ''
  let guestNames = []
  if (key === 'DJS' || key === 'INFLUENCIADORES') {
    optionId = String(value.optionId || '')
    const kind = key === 'DJS' ? 'DJ' : 'INFLUENCIADORES'
    const person = state.people.find((item) => item.id === optionId && item.kind === kind && item.active && item.eventIds.includes(event.id))
    if (!person) throw new Error('Selecione um profissional ativo vinculado a esta data.')
    optionName = person.name
  }
  if (key === 'VIP') {
    profileType = String(value.profileType || '')
    if (!['Pessoa trans', 'Artista Drag'].includes(profileType)) throw new Error('Selecione Pessoa trans ou Artista Drag.')
  }
  if (key === 'ANIVERSARIO') {
    birthdayDate = String(value.birthdayDate || '')
    guestNames = String(value.guestNames || '').split(/\r?\n/).map((item) => item.trim()).filter(Boolean)
    if (!birthdayDate || weekStart(birthdayDate) !== weekStart(event.date)) throw new Error('A data do aniversário precisa estar na mesma semana do evento.')
    if (!guestNames.length || guestNames.length > Number(config.maxGuests || 0)) throw new Error(`Esta data aceita até ${Number(config.maxGuests || 0)} convidados.`)
    if (guestNames.some((item) => item.length > 120)) throw new Error('Cada nome de convidado deve ter até 120 caracteres.')
  }

  return {
    id: `reg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    formKey: key,
    eventId: event.id,
    eventName: event.name,
    eventDate: event.date,
    name,
    whatsapp: phone,
    email,
    consent: value.consent === true,
    optionId,
    optionName,
    profileType,
    birthdayDate,
    guestNames,
    createdAt: new Date().toISOString(),
    status: 'Recebido',
  }
}

async function serveStatic(request, response, pathname) {
  const requestedPath = pathname === '/' ? '/index.html' : decodeURIComponent(pathname)
  let target = path.resolve(dist, `.${requestedPath}`)
  if (!target.startsWith(`${dist}${path.sep}`) && target !== path.join(dist, 'index.html')) {
    response.writeHead(403).end('Forbidden')
    return
  }
  try {
    const info = await stat(target)
    if (info.isDirectory()) target = path.join(target, 'index.html')
    await stat(target)
  } catch {
    target = path.join(dist, 'index.html')
  }
  try {
    const extension = path.extname(target)
    const formSlug = pathname.match(/^\/lista\/([^/]+)\/?$/)?.[1]?.toLowerCase()
    const formMeta = formSlug ? PUBLIC_FORM_META[formSlug] : undefined
    if (extension === '.html' && formMeta && target === path.join(dist, 'index.html')) {
      const html = personalizeFormShareHtml(await readFile(target, 'utf8'), formSlug)
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' })
      response.end(html)
      return
    }
    response.writeHead(200, {
      'Content-Type': mime[extension] || 'application/octet-stream',
      'Cache-Control': extension === '.html'
        ? 'no-cache'
        : requestedPath.startsWith('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'public, max-age=604800',
    })
    createReadStream(target).pipe(response)
  } catch {
    response.writeHead(503).end('O painel ainda não foi compilado.')
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)
  try {
    if (request.method === 'POST' && url.pathname === '/api/auth/login') {
      const ip = requestIp(request)
      if (loginIsLimited(ip)) return sendJson(response, 429, { error: 'Muitas tentativas. Aguarde 15 minutos e tente novamente.' })
      const payload = await bodyJson(request)
      const username = String(payload.username || payload.email || '').trim().toLowerCase()
      const password = String(payload.password || '')
      const users = await configuredUsers()
      if (!users.length) return sendJson(response, 503, { error: 'O acesso seguro ainda não foi configurado pelo administrador.' })
      const user = users.find((item) => {
        const configuredUsername = String(item.username || '').trim().toLowerCase()
        const legacyEmail = typeof item.email === 'string' ? item.email.trim().toLowerCase() : ''
        const legacyUsername = legacyEmail.split('@')[0]
        return configuredUsername === username || (legacyEmail && (legacyUsername === username || legacyEmail === username))
      })
      const matched = await passwordMatches(password, user?.passwordHash || `scrypt$16384$8$1$${'00'.repeat(16)}$${'ff'.repeat(64)}`)
      if (!user || !matched) {
        recordFailedLogin(ip)
        return sendJson(response, 401, { error: 'Usuário ou senha inválidos.' })
      }
      loginAttempts.delete(ip)
      const token = randomBytes(32).toString('base64url')
      const expiresAt = Date.now() + SESSION_TTL
      const accountUsername = String(user.username || user.email.split('@')[0]).trim()
      sessions.set(token, { username: accountUsername, email: user.email || '', expiresAt })
      response.setHeader('Set-Cookie', `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL / 1000)}${secureCookie(request)}`)
      return sendJson(response, 200, { user: { email: user.email || accountUsername, username: accountUsername, accountNo: 'verdant-team', role: ['admin'], exp: expiresAt } })
    }
    if (request.method === 'GET' && url.pathname === '/api/auth/session') {
      const user = sessionUser(request)
      return user ? sendJson(response, 200, { user: { ...user, accountNo: 'verdant-team', role: ['admin'] } }) : sendJson(response, 401, { authenticated: false })
    }
    if (request.method === 'POST' && url.pathname === '/api/auth/logout') {
      const token = cookieValue(request, SESSION_COOKIE)
      if (token) sessions.delete(token)
      response.setHeader('Set-Cookie', `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureCookie(request)}`)
      return sendJson(response, 200, { ok: true })
    }
    if (url.pathname === '/api/team' && request.method === 'GET') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      return sendJson(response, 200, { users: publicTeamUsers(await configuredUsers()) })
    }
    if (url.pathname === '/api/team' && request.method === 'POST') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const value = await bodyJson(request)
      const displayName = String(value.displayName || '').trim()
      const username = String(value.username || '').trim().toLowerCase()
      const email = String(value.email || '').trim().toLowerCase()
      const password = String(value.password || '')
      if (displayName.length < 2 || displayName.length > 100) return sendJson(response, 400, { error: 'Informe um nome de exibição entre 2 e 100 caracteres.' })
      if (!/^[a-z0-9._-]{3,32}$/.test(username)) return sendJson(response, 400, { error: 'O usuário deve ter de 3 a 32 caracteres: letras sem acento, números, ponto, hífen ou sublinhado.' })
      if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendJson(response, 400, { error: 'Informe um e-mail válido. Qualquer domínio é aceito.' })
      if (password.length < 12 || password.length > 128) return sendJson(response, 400, { error: 'A senha deve ter entre 12 e 128 caracteres.' })
      const hash = await passwordHash(password)
      const result = await queueTeamUserMutation(async () => {
        const users = await configuredUsers()
        if (users.some((user) => String(user.username || '').trim().toLowerCase() === username)) {
          const error = new Error('Este nome de usuário já está cadastrado.')
          error.status = 409
          throw error
        }
        if (users.some((user) => String(user.email || '').trim().toLowerCase() === email)) {
          const error = new Error('Este e-mail já está cadastrado.')
          error.status = 409
          throw error
        }
        const storedUsers = await readJsonFile(teamUsersPath, [])
        const next = [...(Array.isArray(storedUsers) ? storedUsers : []), { username, displayName, email, passwordHash: hash, active: true, createdAt: new Date().toISOString() }]
        await writeJsonFile(teamUsersPath, next)
        return { username, displayName, email }
      })
      return sendJson(response, 201, { user: result })
    }
    if (url.pathname === '/api/tasks' && request.method === 'GET') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      return sendJson(response, 200, { tasks: await readJsonFile(tasksPath, []) })
    }
    if (url.pathname === '/api/tasks' && request.method === 'POST') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const value = await bodyJson(request)
      const tasks = await readJsonFile(tasksPath, [])
      const task = validTask(value, {}, await configuredUsers())
      tasks.unshift(task)
      await writeJsonFile(tasksPath, tasks)
      return sendJson(response, 201, task)
    }
    if (url.pathname === '/api/tasks/import' && request.method === 'POST') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const value = await bodyJson(request)
      if (!Array.isArray(value.tasks) || value.tasks.length < 1 || value.tasks.length > 500) return sendJson(response, 400, { error: 'O arquivo precisa conter de 1 a 500 tarefas.' })
      const current = await readJsonFile(tasksPath, [])
      const users = await configuredUsers()
      const imported = value.tasks.map((item) => validTask(item, {}, users))
      await writeJsonFile(tasksPath, [...imported, ...current])
      return sendJson(response, 201, { tasks: imported })
    }
    if (url.pathname.startsWith('/api/tasks/') && request.method === 'PUT') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const id = decodeURIComponent(url.pathname.slice('/api/tasks/'.length))
      const value = await bodyJson(request)
      const tasks = await readJsonFile(tasksPath, [])
      const index = tasks.findIndex((item) => item.id === id)
      if (index < 0) return sendJson(response, 404, { error: 'Tarefa não encontrada.' })
      tasks[index] = validTask(value, tasks[index], await configuredUsers())
      await writeJsonFile(tasksPath, tasks)
      return sendJson(response, 200, tasks[index])
    }
    if (url.pathname.startsWith('/api/tasks/') && request.method === 'DELETE') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const id = decodeURIComponent(url.pathname.slice('/api/tasks/'.length))
      const tasks = await readJsonFile(tasksPath, [])
      if (!tasks.some((item) => item.id === id)) return sendJson(response, 404, { error: 'Tarefa não encontrada.' })
      await writeJsonFile(tasksPath, tasks.filter((item) => item.id !== id))
      return sendJson(response, 200, { ok: true })
    }
    if (url.pathname === '/api/preferences' && request.method === 'GET') {
      const user = sessionUser(request)
      if (!user) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const preferences = await readJsonFile(preferencesPath, {})
      return sendJson(response, 200, preferences[user.username] || { navigation: [] })
    }
    if (url.pathname === '/api/preferences' && request.method === 'PUT') {
      const user = sessionUser(request)
      if (!user) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const value = await bodyJson(request)
      const allowed = new Set(['/', '/tasks', '/apps', '/chats', '/users', '/verdant/agenda', '/verdant/formularios', '/verdant/inscricoes', '/verdant/djs', '/verdant/influencers', '/verdant/configuracoes', '/help-center', '/settings', '/settings/account', '/settings/appearance', '/settings/notifications', '/settings/display'])
      if (!Array.isArray(value.navigation) || value.navigation.length > allowed.size || value.navigation.some((item) => !allowed.has(item))) {
        return sendJson(response, 400, { error: 'Preferências de navegação inválidas.' })
      }
      const preferences = await readJsonFile(preferencesPath, {})
      preferences[user.username] = { navigation: [...new Set(value.navigation)] }
      await writeJsonFile(preferencesPath, preferences)
      return sendJson(response, 200, preferences[user.username])
    }
    if (request.method === 'GET' && url.pathname.startsWith('/api/public/forms/')) {
      const slug = decodeURIComponent(url.pathname.slice('/api/public/forms/'.length)).toLowerCase()
      const publicData = publicFormData(await readState(), slug)
      return publicData ? sendJson(response, 200, publicData) : sendJson(response, 404, { error: 'Formulário não encontrado.' })
    }
    if (request.method === 'GET' && url.pathname === '/api/health') {
      return sendJson(response, 200, { ok: true, updatedAt: (await readState()).updatedAt || '' })
    }
    if (request.method === 'GET' && url.pathname === '/api/customers') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const records = await readJsonFile(customersPath, [])
      const query = String(url.searchParams.get('q') || '').trim().toLowerCase()
      const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0)
      const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 50))
      const filtered = query ? records.filter((customer) => `${customer.name} ${customer.cpf} ${customer.phone} ${customer.email} ${customer.sourceEventId}`.toLowerCase().includes(query)) : records
      return sendJson(response, 200, { total: filtered.length, customers: filtered.slice(offset, offset + limit) })
    }
    if (request.method === 'POST' && url.pathname === '/api/customers/import') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const value = await bodyJson(request)
      if (!Array.isArray(value.customers) || value.customers.length < 1 || value.customers.length > 500) {
        return sendJson(response, 400, { error: 'Cada envio deve conter de 1 a 500 clientes.' })
      }
      const result = await importCustomers(String(value.sourceSystem || 'verdant-export'), value.customers)
      return sendJson(response, 200, result)
    }
    if (request.method === 'GET' && url.pathname === '/api/state') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      return sendJson(response, 200, await readState())
    }
    if (request.method === 'PUT' && url.pathname === '/api/state') {
      if (!sessionUser(request)) return sendJson(response, 401, { error: 'Sessão necessária.' })
      const next = await bodyJson(request)
      if (!Array.isArray(next.events) || !Array.isArray(next.forms) || !Array.isArray(next.people) || !Array.isArray(next.registrations)) {
        return sendJson(response, 400, { error: 'Estrutura de dados inválida.' })
      }
      next.updatedAt = new Date().toISOString()
      await saveState(next)
      return sendJson(response, 200, next)
    }
    if (request.method === 'POST' && url.pathname === '/api/registrations') {
      const ip = requestIp(request)
      if (submissionIsLimited(ip)) return sendJson(response, 429, { error: 'Muitas inscrições foram enviadas deste acesso. Tente novamente mais tarde.' })
      const payload = await bodyJson(request)
      const state = await readState()
      const registration = validateSubmission(state, payload)
      const next = { ...state, registrations: [registration, ...state.registrations], updatedAt: new Date().toISOString() }
      await saveState(next)
      recordSubmission(ip)
      return sendJson(response, 201, { ok: true })
    }
    if (request.method === 'GET') return serveStatic(request, response, url.pathname)
    return sendJson(response, 404, { error: 'Rota não encontrada.' })
  } catch (error) {
    return sendJson(response, Number(error?.status) || 400, { error: error instanceof Error ? error.message : 'Erro ao processar a solicitação.' })
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Central Verdant disponível na porta ${port}`)
})
