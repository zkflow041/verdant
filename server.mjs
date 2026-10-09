import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { mkdir, readFile, rename, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const dist = path.join(root, 'dist')
const seedPath = path.join(root, 'src', 'features', 'verdant', 'seed.json')
const dataPath = process.env.VERDANT_DATA_FILE || path.join(root, 'storage', 'verdant.json')
const port = Number(process.env.PORT || 3000)
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8', '.ico': 'image/x-icon',
}

let currentState
let writeQueue = Promise.resolve()

async function readState() {
  if (currentState) return currentState
  try {
    currentState = JSON.parse(await readFile(dataPath, 'utf8'))
  } catch {
    currentState = JSON.parse(await readFile(seedPath, 'utf8'))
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
    response.writeHead(200, {
      'Content-Type': mime[extension] || 'application/octet-stream',
      'Cache-Control': extension === '.html' ? 'no-cache' : 'public, max-age=3600',
    })
    createReadStream(target).pipe(response)
  } catch {
    response.writeHead(503).end('O painel ainda não foi compilado.')
  }
}

const server = createServer(async (request, response) => {
  const url = new URL(request.url || '/', `http://${request.headers.host || 'localhost'}`)
  try {
    if (request.method === 'GET' && url.pathname === '/api/health') {
      return sendJson(response, 200, { ok: true, updatedAt: (await readState()).updatedAt || '' })
    }
    if (request.method === 'GET' && url.pathname === '/api/state') {
      return sendJson(response, 200, await readState())
    }
    if (request.method === 'PUT' && url.pathname === '/api/state') {
      const next = await bodyJson(request)
      if (!Array.isArray(next.events) || !Array.isArray(next.forms) || !Array.isArray(next.people) || !Array.isArray(next.registrations)) {
        return sendJson(response, 400, { error: 'Estrutura de dados inválida.' })
      }
      next.updatedAt = new Date().toISOString()
      await saveState(next)
      return sendJson(response, 200, next)
    }
    if (request.method === 'POST' && url.pathname === '/api/registrations') {
      const payload = await bodyJson(request)
      const state = await readState()
      const registration = validateSubmission(state, payload)
      const next = { ...state, registrations: [registration, ...state.registrations], updatedAt: new Date().toISOString() }
      await saveState(next)
      return sendJson(response, 201, { ok: true, state: next })
    }
    if (request.method === 'GET') return serveStatic(request, response, url.pathname)
    return sendJson(response, 404, { error: 'Rota não encontrada.' })
  } catch (error) {
    return sendJson(response, 400, { error: error instanceof Error ? error.message : 'Erro ao processar a solicitação.' })
  }
})

server.listen(port, '0.0.0.0', () => {
  console.log(`Central Verdant disponível na porta ${port}`)
})
