export const PUBLIC_FORM_META = {
  djs: { title: 'Lista DJs Verdant', description: 'Faça sua inscrição na Lista DJs da Verdant. Escolha uma data disponível e selecione o DJ relacionado ao evento para consultar as condições e enviar seus dados.' },
  influencers: { title: 'Lista Influencers Verdant', description: 'Inscreva-se na Lista Influencers da Verdant. Selecione uma data disponível e o profissional relacionado ao evento para conferir as informações e enviar sua solicitação.' },
  lover: { title: 'Lista Canal Lover Verdant', description: 'Consulte a Lista Canal Lover da Verdant e escolha uma data disponível. Confira o valor, o horário e as condições da lista antes de enviar sua inscrição.' },
  vip: { title: 'Lista VIP Verdant', description: 'Consulte os eventos com Lista VIP disponível e envie sua solicitação de inclusão. A lista é destinada a pessoas trans e artistas Drag, conforme disponibilidade de cada evento.' },
  aniversario: { title: 'Lista de Aniversário Verdant', description: 'Comemore seu aniversário na Verdant. Consulte as regras e informações do evento e envie os nomes dos convidados para solicitar a inclusão na lista.' },
}

const escapeHtml = (value) => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function setMetaContent(html, attribute, key, content) {
  const escaped = escapeHtml(content)
  const tagPattern = /<meta\b[^>]*>/gi
  return html.replace(tagPattern, (tag) => {
    const match = tag.match(new RegExp(`\\b${attribute}=["']${key}["']`, 'i'))
    if (!match) return tag
    if (/\bcontent=["'][^"']*["']/i.test(tag)) {
      return tag.replace(/\bcontent=(["'])[^"']*\1/i, `content="${escaped}"`)
    }
    return tag.replace(/\s*\/?>(\s*)$/, ` content="${escaped}" />$1`)
  })
}

export function personalizeFormShareHtml(html, slug) {
  const meta = PUBLIC_FORM_META[slug]
  if (!meta) return html
  const title = escapeHtml(meta.title)
  const description = escapeHtml(meta.description)
  const canonical = `https://connect.verdantcwb.com/lista/${slug}`
  let output = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`)
  output = setMetaContent(output, 'name', 'title', title)
  output = setMetaContent(output, 'name', 'description', description)
  output = setMetaContent(output, 'property', 'og:title', title)
  output = setMetaContent(output, 'property', 'og:description', description)
  output = setMetaContent(output, 'property', 'twitter:title', title)
  output = setMetaContent(output, 'property', 'twitter:description', description)
  output = setMetaContent(output, 'property', 'og:url', canonical)
  if (!/\bproperty=["']og:url["']/i.test(output)) {
    output = output.replace('</head>', `  <meta property="og:url" content="${canonical}" />\n</head>`)
  }
  return output.replace('</head>', `  <link rel="canonical" href="${canonical}" />\n</head>`)
}
