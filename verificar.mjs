// Barra dados reais, envios e links quebrados antes de publicar. Uso: node verificar.mjs <arquivo-de-termos>
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

const raiz = dirname(fileURLToPath(import.meta.url))
const FICTICIO = '5500000000000'
const HOSTS = new Set([
  'fonts.googleapis.com', 'fonts.gstatic.com', 'unpkg.com', 'cdnjs.cloudflare.com', 'cdn.tailwindcss.com',
  'images.unsplash.com', 'schema.org', 'www.w3.org', 'wa.me', 'demos.gds-frame.com',
])
// Bibliotecas de terceiros copiadas do npm sem alteração (sha256 do arquivo publicado). Só estas pulam a leitura de conteúdo.
const BIBLIOTECAS = new Map([
  ['07ccf31d127803dd1cca1208bbfd0983b21f795cb0d2b80687a7ec6bdb391219', 'mp4box@0.5.2/dist/mp4box.all.min.js'],
  ['b2958f142f832f0d5e547cdef77e6fadfce16bea60982fc8bbf50395a2439df8', 'lenis@1.1.13/dist/lenis.min.js'],
  ['3e690ac7d180b0aadf0891bea39eec643e29e2d3e75c99b18689518665f69ba6', 'three@0.160.0/build/three.module.min.js'],
])
// fetch() só passa em página cuja CSP prende a conexão ao próprio domínio (connect-src 'self' e nada mais).
const cspLocal = (html) => {
  const csp = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/)?.[1] ?? ''
  const diretivas = csp.split(';').map((d) => d.trim().split(/\s+/))
  const conexao = diretivas.filter((d) => d[0] === 'connect-src')
  return conexao.length === 1 && conexao[0].length === 2 && conexao[0][1] === "'self'"
}
const BINARIO = /\.(png|jpe?g|gif|webp|avif|ico|woff2?|ttf|pdf|mp4|webm|mp3|zip)$/i

const plano = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ')
// Desfaz as formas comuns de esconder um texto: entidades HTML, %XX e \uXXXX.
const decodificar = (s) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&([a-z])(?:acute|grave|circ|tilde|uml|cedil);/gi, '$1')
  .replace(/&nbsp;/gi, ' ').replace(/&mdash;/gi, '—').replace(/&ndash;/gi, '–').replace(/&amp;/gi, '&')
  .replace(/(?:%[0-9a-f]{2})+/gi, (t) => { try { return decodeURIComponent(t) } catch { return t } })
  .replace(/\\u([0-9a-f]{4})/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))

const linhasDeTermos = process.argv[2]
  ? readFileSync(process.argv[2], 'utf8').split(/\r?\n/).map((t) => t.trim()).filter((t) => t && !t.startsWith('#'))
  : []
// "@pasta/ termo" libera o termo só dentro da pasta (ex.: destino turístico que é conteúdo do modelo).
const excecoes = linhasDeTermos.flatMap((l) => { const m = l.match(/^@(\S+\/)\s+(.+)$/); return m ? [{ pasta: m[1], termo: m[2] }] : [] })
const termos = linhasDeTermos.filter((l) => !l.startsWith('@'))

const arquivos = []
;(function andar(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    if (['.git', '.superpowers', '.claude'].includes(item.name)) continue
    const caminho = join(dir, item.name)
    if (item.isDirectory()) andar(caminho)
    else arquivos.push(caminho)
  }
})(raiz)

const falhas = []
if (!termos.length) falhas.push('sem arquivo de termos (ou vazio): nada garante que dados reais ficaram de fora')

for (const arquivo of arquivos) {
  const nome = relative(raiz, arquivo).replaceAll('\\', '/')
  const falha = (linha, motivo) => falhas.push(`${nome}:${linha} ${motivo}`)
  const valem = termos.filter((t) => !excecoes.some((e) => nome.startsWith(e.pasta) && plano(e.termo) === plano(t)))
  for (const termo of valem) if (plano(nome).includes(plano(termo))) falha(0, `termo real no nome do arquivo: ${termo}`)
  if (/\.bak|docker-compose/i.test(nome)) falha(0, 'arquivo que nao deve ser publicado')
  // O verificador e o teste dele citam os padroes que procuram.
  if (nome === 'verificar.mjs' || nome === 'verificar.test.mjs') continue

  const bytes = readFileSync(arquivo)
  if (BIBLIOTECAS.has(createHash('sha256').update(bytes).digest('hex'))) continue
  const binario = BINARIO.test(nome) || bytes.includes(0)
  const texto = bytes.toString('utf8')
  const linhaDe = (indice) => texto.slice(0, indice).split('\n').length

  const linhas = texto.split('\n')
  const formas = (s) => [plano(s), plano(decodificar(s))]
  const porLinha = linhas.map(formas)
  const inteiro = formas(texto)
  for (const termo of valem) {
    const alvo = plano(termo)
    const achadas = porLinha.flatMap((f, i) => (f.some((l) => l.includes(alvo)) ? [i + 1] : []))
    for (const linha of achadas) falha(linha, `termo real: ${termo}`)
    if (!achadas.length && inteiro.some((t) => t.includes(alvo))) falha(0, `termo real quebrado entre linhas: ${termo}`)
  }

  if (binario) {
    const cru = bytes.toString('latin1')
    if (cru.includes('Exif\0\0') || cru.includes('http://ns.adobe.com/xap/')) falha(0, 'imagem com metadados EXIF/XMP')
    if (cru.startsWith('\x89PNG') && /tEXt|iTXt|zTXt|eXIf/.test(cru)) falha(0, 'imagem PNG com metadados de texto')
    continue
  }
  if (/\.md$/i.test(nome)) continue

  if (/\.html$/i.test(nome)) {
    if (!/<meta name="robots" content="noindex, nofollow">/.test(texto)) falha(1, 'sem noindex')
    if (!texto.includes('data-demo-aviso')) falha(1, 'sem aviso de demonstracao')
  }

  for (const m of texto.matchAll(/(?:wa\.me\/|[?&]phone=|\btel:)(\+?[0-9][0-9 ().-]*)?/gi)) {
    const numero = (m[1] ?? '').replace(/\D/g, '')
    if (numero !== FICTICIO) falha(linhaDe(m.index), `telefone em link diferente do ficticio: ${m[0]}`)
  }
  for (const m of texto.matchAll(/mailto:([^"'?\s>]+)/gi)) if (!/@example\.com$/i.test(m[1])) falha(linhaDe(m.index), `e-mail: ${m[1]}`)
  for (const m of texto.matchAll(/[\w.+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}/gi)) if (!/@example\.com$/i.test(m[0])) falha(linhaDe(m.index), `e-mail: ${m[0]}`)
  for (const m of texto.matchAll(/google\.[a-z.]+\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps/gi)) falha(linhaDe(m.index), 'mapa do Google')
  for (const m of texto.matchAll(/(?:https?:\/\/|["'(=]\s*\/\/)([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi)) {
    if (!HOSTS.has(m[1].toLowerCase())) falha(linhaDe(m.index), `endereco fora da lista: ${m[1]}`)
  }
  const fetchLocal = /\.html$/i.test(nome) && cspLocal(texto)
  for (const m of texto.matchAll(/<form\b|\bformaction\s*=|\bfetch\s*\(|XMLHttpRequest|sendBeacon/gi)) {
    if (fetchLocal && /^fetch/i.test(m[0])) continue
    falha(linhaDe(m.index), `pode enviar dados: ${m[0]}`)
  }

  if (!/\.(html|css)$/i.test(nome)) continue
  const locais = [
    ...texto.matchAll(/\b(?:href|src)=["']([^"']*)["']/g),
    ...texto.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g),
  ]
  for (const m of locais) {
    const alvo = m[1].trim()
    if (!alvo || /^(#|%23|https?:|\/\/|data:|tel:|mailto:|javascript:)/i.test(alvo) || /[{}$]/.test(alvo)) continue
    if (alvo.startsWith('/')) { falha(linhaDe(m.index), `caminho absoluto: ${alvo}`); continue }
    let destino = join(dirname(arquivo), decodeURIComponent(alvo.split(/[?#]/)[0]))
    if (existsSync(destino) && statSync(destino).isDirectory()) destino = join(destino, 'index.html')
    if (!existsSync(destino)) falha(linhaDe(m.index), `arquivo local ausente: ${alvo}`)
  }
}

if (falhas.length) {
  console.log(falhas.join('\n'))
  console.log(`\n${falhas.length} falha(s)`)
  process.exit(1)
}
console.log(`ok: ${arquivos.length} arquivo(s), ${termos.length} termo(s)`)
