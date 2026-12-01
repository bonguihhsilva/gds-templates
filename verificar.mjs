// Barra dados reais e links quebrados antes de publicar. Uso: node verificar.mjs [arquivo-de-termos]
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const raiz = dirname(fileURLToPath(import.meta.url))
const FICTICIO = '5500000000000'
const plano = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const termos = process.argv[2]
  ? readFileSync(process.argv[2], 'utf8').split(/\r?\n/).map((t) => t.trim()).filter((t) => t && !t.startsWith('#'))
  : []

const arquivos = []
;(function andar(dir) {
  for (const item of readdirSync(dir, { withFileTypes: true })) {
    if (item.name === '.git' || item.name === '.superpowers') continue
    const caminho = join(dir, item.name)
    if (item.isDirectory()) andar(caminho)
    else arquivos.push(caminho)
  }
})(raiz)

const falhas = []
for (const arquivo of arquivos) {
  const nome = relative(raiz, arquivo).replaceAll('\\', '/')
  const falha = (linha, motivo) => falhas.push(`${nome}:${linha} ${motivo}`)
  for (const termo of termos) if (plano(nome).includes(plano(termo))) falha(0, `termo real no nome do arquivo: ${termo}`)
  if (/\.bak|docker-compose/i.test(nome)) falha(0, 'arquivo que nao deve ser publicado')
  if (!/\.(html|css|js|md)$/i.test(nome)) continue

  const texto = readFileSync(arquivo, 'utf8')
  const linhaDe = (indice) => texto.slice(0, indice).split('\n').length

  texto.split('\n').forEach((linha, i) => {
    const l = plano(linha)
    for (const termo of termos) if (l.includes(plano(termo))) falha(i + 1, `termo real: ${termo}`)
  })

  if (/\.md$/i.test(nome)) continue

  if (/\.html$/i.test(nome)) {
    if (!/<meta name="robots" content="noindex, nofollow">/.test(texto)) falha(1, 'sem noindex')
    if (!texto.includes('data-demo-aviso')) falha(1, 'sem aviso de demonstracao')
  }

  for (const m of texto.matchAll(/(?:wa\.me\/|[?&]phone=|tel:)(\+?[0-9][0-9 ().-]*)?/g)) {
    const numero = (m[1] ?? '').replace(/\D/g, '')
    if (numero !== FICTICIO) falha(linhaDe(m.index), `telefone em link diferente do ficticio: ${m[0]}`)
  }
  for (const m of texto.matchAll(/mailto:([^"'?\s>]+)/g)) if (!m[1].endsWith('@example.com')) falha(linhaDe(m.index), `e-mail: ${m[1]}`)
  for (const m of texto.matchAll(/google\.com\/maps|maps\.google\.|goo\.gl\/maps/g)) falha(linhaDe(m.index), 'mapa do Google')
  for (const m of texto.matchAll(/<form\b[^>]*\baction=["']https?:/gi)) falha(linhaDe(m.index), 'formulario envia para fora')

  const locais = [
    ...texto.matchAll(/\b(?:href|src)=["']([^"']*)["']/g),
    ...texto.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g),
  ]
  if (!/\.(html|css)$/i.test(nome)) continue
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
