export const PUBLIC_FORM_META = {
  djs: { title: 'Lista DJs Verdant', description: 'Inscreva-se na Lista DJs Verdant. Escolha uma data aberta e selecione o DJ associado ao evento.' },
  influencers: { title: 'Lista Influencers Verdant', description: 'Inscreva-se na Lista Influencers Verdant. Escolha uma data aberta e selecione o profissional associado ao evento.' },
  lover: { title: 'Lista Canal Lover Verdant', description: 'Garanta sua presença na Lista Canal Lover Verdant. Consulte a data, o valor e o horário da lista.' },
  vip: { title: 'Lista VIP Verdant', description: 'Solicite sua inclusão na Lista VIP Verdant. Disponível para pessoas trans e artistas Drag nos eventos habilitados.' },
  aniversario: { title: 'Lista de Aniversário Verdant', description: 'Celebre seu aniversário na Verdant. Consulte as regras e envie os nomes dos convidados para o evento.' },
}

const escapeHtml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

export function personalizeFormShareHtml(html, slug) {
  const meta = PUBLIC_FORM_META[slug]
  if (!meta) return html
  const title = escapeHtml(meta.title)
  const description = escapeHtml(meta.description)
  const canonical = `https://connect.verdantcwb.com/lista/${slug}`
  let output = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
  output = output.replace(/(<meta\s+name=["']title["']\s+content=["'])[^"']*(["']\s*\/?>)/i, `$1${title}$2`)
  output = output.replace(/(<meta\s+name=["']description["']\s+content=["'])[^"']*(["']\s*\/?>)/i, `$1${description}$2`)
  output = output.replace(/(<meta\s+property=["']og:title["']\s+content=["'])[^"']*(["']\s*\/?>)/i, `$1${title}$2`)
  output = output.replace(/(<meta\s+property=["']og:description["']\s+content=["'])[^"']*(["']\s*\/?>)/i, `$1${description}$2`)
  output = output.replace(/(<meta\s+property=["']twitter:title["']\s+content=["'])[^"']*(["']\s*\/?>)/i, `$1${title}$2`)
  output = output.replace(/(<meta\s+property=["']twitter:description["']\s+content=["'])[^"']*(["']\s*\/?>)/i, `$1${description}$2`)
  return output.replace('</head>', `  <link rel="canonical" href="${canonical}" />\n  <meta property="og:url" content="${canonical}" />\n</head>`)
}
