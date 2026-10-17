import {
  PDFDocument,
  StandardFonts,
  rgb,
  type PDFFont,
  type PDFPage,
} from 'pdf-lib'
import { nbfLogo, verdantLogo } from './roster-brand'
import { displayDate, type Roster } from './roster-types'

const color = (hex: string) =>
  rgb(
    parseInt(hex.slice(0, 2), 16) / 255,
    parseInt(hex.slice(2, 4), 16) / 255,
    parseInt(hex.slice(4, 6), 16) / 255
  )
const ink = color('233139'),
  muted = color('707E83'),
  rule = color('DFE6E8'),
  green = color('568B2C'),
  navy = color('18313C')
function safe(value: string, font: PDFFont) {
  return Array.from(value.replace(/\s+/g, ' ').trim())
    .map((c) => {
      try {
        font.encodeText(c)
        return c
      } catch {
        return '?'
      }
    })
    .join('')
}
function wrap(value: string, font: PDFFont, size: number, width: number) {
  const result: string[] = []
  let line = ''
  for (const word of safe(value, font).split(' ')) {
    const candidate = line ? `${line} ${word}` : word
    if (font.widthOfTextAtSize(candidate, size) <= width) {
      line = candidate
      continue
    }
    if (line) result.push(line)
    line = ''
    for (const char of word) {
      if (font.widthOfTextAtSize(line + char, size) > width && line) {
        result.push(line)
        line = ''
      }
      line += char
    }
  }
  if (line) result.push(line)
  return result.length ? result : ['']
}
export async function createRosterPdf(roster: Roster) {
  const pdf = await PDFDocument.create()
  const regular = await pdf.embedFont(StandardFonts.Helvetica),
    bold = await pdf.embedFont(StandardFonts.HelveticaBold)
  const verdant = await pdf.embedPng(verdantLogo),
    nbf = await pdf.embedPng(nbfLogo)
  const W = 595.28,
    H = 841.89,
    L = 35,
    U = W - 70,
    gap = 25,
    C = (U - gap) / 2,
    model = roster.template
  const title = `Escala de ${roster.kind === 'security' ? 'Segurança' : 'STAFF'}`
  pdf.setTitle(`${title} - ${roster.eventName} - ${displayDate(roster.date)}`)
  pdf.setAuthor('Verdant CWB - Grupo NBF')
  let page: PDFPage
  let column = 0,
    y = 0
  const text = (
    x: number,
    y: number,
    value: string,
    size = 8.2,
    font = regular,
    tone = ink
  ) => page.drawText(safe(value, font), { x, y, size, font, color: tone })
  const right = (
    x: number,
    y: number,
    value: string,
    size = 8.2,
    font = regular,
    tone = ink
  ) =>
    text(
      x - font.widthOfTextAtSize(safe(value, font), size),
      y,
      value,
      size,
      font,
      tone
    )
  const center = (
    y: number,
    value: string,
    size = 8.2,
    font = regular,
    tone = ink
  ) =>
    text(
      (W - font.widthOfTextAtSize(safe(value, font), size)) / 2,
      y,
      value,
      size,
      font,
      tone
    )
  const line = (x: number, y: number, width = C) =>
    page.drawLine({
      start: { x, y },
      end: { x: x + width, y },
      thickness: 0.4,
      color: rule,
    })
  const groups = new Map<string, Roster['entries']>()
  for (const entry of roster.entries) {
    const key =
      roster.kind === 'security'
        ? entry.posts.join(' / ') || entry.role
        : entry.role
    groups.set(key, [...(groups.get(key) || []), entry])
  }
  function headers(x: number, y: number) {
    text(x + 3, y, 'PROFISSIONAL', 6.2, bold, muted)
    right(x + C - 48, y, 'ENTRADA', 6.2, bold, muted)
    right(x + C - 2, y, 'SAÍDA', 6.2, bold, muted)
  }
  function newPage() {
    page = pdf.addPage([W, H])
    column = 0
    page.drawImage(verdant, {
      x: 64,
      y: 326,
      width: 310,
      height: (310 * verdant.height) / verdant.width,
      opacity: model < 3 ? 0.045 : 0.027,
    })
    page.drawImage(nbf, {
      x: 263,
      y: 221,
      width: 274,
      height: 274,
      opacity: model < 3 ? 0.045 : 0.027,
    })
    page.drawImage(verdant, {
      x: L,
      y: H - 86,
      width: 82,
      height: (82 * verdant.height) / verdant.width,
    })
    page.drawImage(nbf, { x: W - L - 84, y: H - 104, width: 84, height: 84 })
    ;['7CB519', '68B77A', '4AB3B0', '00728E'].forEach((hex, i) =>
      page.drawRectangle({
        x: L + (i * U) / 4,
        y: H - 104,
        width: U / 4,
        height: 1.3,
        color: color(hex),
      })
    )
    const subtitle = `${displayDate(roster.date)} | ${roster.eventName}`
    if (model === 1 || model === 3) {
      text(L, H - 140, title, 21, model === 1 ? bold : regular)
    } else
      center(
        H - 140,
        title,
        model === 2 ? 18 : 21,
        model === 2 ? bold : regular
      )
    const subtitleLines = wrap(subtitle, regular, 9, U)
    subtitleLines.forEach((s, i) =>
      center(H - 162 - i * 12, s, 9, regular, model === 2 ? green : ink)
    )
    const summary = `${roster.entries.length} ${roster.entries.length === 1 ? 'profissional' : 'profissionais'} / ${groups.size} ${groups.size === 1 ? 'bloco' : 'blocos'} / ${roster.status === 'draft' ? 'RASCUNHO' : 'FINALIZADA'}`
    const offset = (subtitleLines.length - 1) * 12
    if (model === 1) {
      const exitDates = [
        ...new Set(
          roster.entries
            .filter((entry) => entry.entry && entry.exit)
            .map(
              (entry) =>
                entry.exitDate ||
                (entry.exit < entry.entry
                  ? new Date(Date.parse(roster.date + 'T12:00:00Z') + 86400000)
                      .toISOString()
                      .slice(0, 10)
                  : roster.date)
            )
        ),
      ]
      const cards = [
        [String(roster.entries.length), 'PROFISSIONAIS'],
        [String(groups.size).padStart(2, '0'), 'BLOCOS'],
        [
          exitDates.length === 1 ? displayDate(exitDates[0]).slice(0, 5) : '—',
          'DATA DA SAÍDA',
        ],
      ]
      cards.forEach(([number, label], index) => {
        const width = (U - 14) / 3,
          x = L + index * (width + 7)
        page.drawRectangle({
          x,
          y: H - 209 - offset,
          width,
          height: 34,
          color: color('EFF5F7'),
        })
        text(x + 10, H - 196 - offset, number, 14, bold)
        text(x + 61, H - 195 - offset, label, 6.2, bold, muted)
      })
    } else {
      if (model === 2)
        page.drawRectangle({
          x: L,
          y: H - 197 - offset,
          width: U,
          height: 20,
          color: color('F0F5EE'),
        })
      center(H - 190 - offset, summary, 7.5, regular, muted)
    }
    y = top()
    line(L, 58, U)
    text(
      L,
      44,
      `${roster.kind === 'security' ? 'SEGURANÇA' : 'STAFF'} / TEMPLATE ${model} / ${roster.status === 'draft' ? 'RASCUNHO' : 'FINALIZADA'}`,
      6.2,
      bold,
      muted
    )
    right(W - L, 44, `Página ${pdf.getPageCount()}`, 6.2, regular, muted)
    text(
      L,
      83,
      'Saída marcada com +1: expediente termina no dia seguinte.',
      6.5,
      regular,
      muted
    )
  }
  const top = () =>
    H -
    (model === 1 || model === 4 ? 229 : model === 3 ? 217 : 222) -
    (wrap(`${displayDate(roster.date)} | ${roster.eventName}`, regular, 9, U)
      .length -
      1) *
      12
  function nextColumn() {
    if (column === 0) {
      column = 1
      y = top()
    } else newPage()
  }
  function heading(label: string, count: number, continued = false) {
    const x = L + column * (C + gap),
      labels = wrap(
        label + (continued ? ' (continuação)' : ''),
        bold,
        8,
        C - 33
      )
    const h = Math.max(
      model === 3 || model === 4 ? 20 : 24,
      labels.length * 11 + 10
    )
    if (model === 1)
      page.drawRectangle({ x, y: y - h, width: C, height: h, color: navy })
    if (model === 2) {
      page.drawRectangle({
        x,
        y: y - h,
        width: C,
        height: h,
        color: color('ECF3E9'),
      })
      page.drawRectangle({ x, y: y - h, width: 3, height: h, color: green })
    }
    labels.forEach((s, i) =>
      text(
        x + (model < 3 ? 9 : 0),
        y - 14 - i * 11,
        s,
        8,
        bold,
        model === 1 ? rgb(1, 1, 1) : ink
      )
    )
    right(
      x + C - 6,
      y - 14,
      String(count).padStart(2, '0'),
      7,
      bold,
      model === 1 ? rgb(1, 1, 1) : muted
    )
    if (model >= 3) line(x, y - h)
    y -= h + 14
    headers(x, y)
    y -= 18
  }
  newPage()
  // Allocate whole blocks to the shorter column; split oversized blocks with repeated headings.
  const rowHeight = (entry: Roster['entries'][number]) =>
    Math.max(
      22,
      wrap(entry.name, model < 3 ? bold : regular, 8.1, C - 105).length * 11 + 8
    ) +
    (roster.kind === 'staff' && entry.posts.length
      ? wrap(entry.posts.join(' / '), regular, 7, C - 6).length * 10 + 3
      : 0)
  const heights = [0, 0],
    assignments: [string, Roster['entries']][][] = [[], []]
  for (const [label, entries] of groups) {
    const i = heights[0] <= heights[1] ? 0 : 1
    assignments[i].push([label, entries])
    heights[i] += 60 + entries.reduce((sum, e) => sum + rowHeight(e), 0)
  }
  const ordered = [...assignments[0], ...assignments[1]]
  let switched = false
  for (const [label, entries] of ordered) {
    if (!switched && assignments[1].some((item) => item[0] === label)) {
      if (column === 0) {
        column = 1
        y = top()
      } else newPage()
      switched = true
    }
    const height = 60 + entries.reduce((sum, e) => sum + rowHeight(e), 0)
    if (y - Math.min(height, 120) < 110) nextColumn()
    heading(label, entries.length)
    entries.forEach((entry, index) => {
      const h = rowHeight(entry)
      if (y - h < 110) {
        nextColumn()
        heading(label, entries.length, true)
      }
      const x = L + column * (C + gap)
      if (model === 1 && index % 2 === 1)
        page.drawRectangle({
          x,
          y: y - h + 12,
          width: C,
          height: h,
          color: color('F7F9FA'),
        })
      const nameLines = wrap(
        entry.name,
        model < 3 ? bold : regular,
        8.1,
        C - 105
      )
      nameLines.forEach((s, i) =>
        text(x + 3, y - i * 11, s, 8.1, model < 3 ? bold : regular)
      )
      text(
        x + C - 88,
        y,
        entry.entry || '--:--',
        8.1,
        model === 1 ? bold : regular
      )
      right(
        x + C - 2,
        y,
        (entry.exit || '--:--') +
          (entry.exit && entry.entry && entry.exit < entry.entry ? ' +1' : ''),
        7.7,
        model === 1 ? bold : regular
      )
      if (roster.kind === 'staff' && entry.posts.length)
        wrap(entry.posts.join(' / '), regular, 7, C - 6).forEach((s, i) =>
          text(
            x + 3,
            y - nameLines.length * 11 - 1 - i * 10,
            s,
            7,
            regular,
            muted
          )
        )
      y -= h
      if (model === 1) line(x, y + 9)
    })
    y -= 16
  }
  return pdf.save()
}
