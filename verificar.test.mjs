// node --test verificar.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const aqui = dirname(fileURLToPath(import.meta.url))
const pagina = (corpo = '') => `<!doctype html><meta name="robots" content="noindex, nofollow"><p data-demo-aviso>demo</p>${corpo}`

// Monta um repositório descartável com os arquivos dados e roda o verificador nele.
function rodar(arquivos, { termos = ['Zebulon Real'] } = {}) {
  const base = mkdtempSync(join(tmpdir(), 'verificar-'))
  const repo = join(base, 'repo')
  mkdirSync(repo)
  copyFileSync(join(aqui, 'verificar.mjs'), join(repo, 'verificar.mjs'))
  for (const [nome, conteudo] of Object.entries({ 'index.html': pagina(), ...arquivos })) {
    mkdirSync(dirname(join(repo, nome)), { recursive: true })
    writeFileSync(join(repo, nome), conteudo)
  }
  const args = [join(repo, 'verificar.mjs')]
  if (termos) { writeFileSync(join(base, 'termos.txt'), termos.join('\n')); args.push(join(base, 'termos.txt')) }
  const r = spawnSync(process.execPath, args, { encoding: 'utf8' })
  rmSync(base, { recursive: true, force: true })
  return { codigo: r.status, saida: r.stdout + r.stderr }
}
const barra = (arquivos, opcoes) => { const r = rodar(arquivos, opcoes); assert.equal(r.codigo, 1, r.saida) }
const passa = (arquivos) => { const r = rodar(arquivos); assert.equal(r.codigo, 0, r.saida) }

test('repositorio limpo passa', () => passa({}))
test('recursos permitidos passam', () => passa({
  'a.html': pagina(`<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500"><script src="https://unpkg.com/lucide@latest"></script>
<a href="https://wa.me/5500000000000">w</a><a href="mailto:contato@example.com">e</a><link rel="canonical" href="https://demos.gds-frame.com/a/">`),
}))
test('sem arquivo de termos falha', () => barra({}, { termos: null }))
for (const nome of ['logo.svg', 'dados.json', 'site.webmanifest', 'sitemap.xml', 'nota.txt', 'CNAME']) {
  test(`termo real dentro de ${nome} e barrado`, () => barra({ [nome]: 'x Zebulon Real y' }))
}
test('termo com entidade HTML e barrado', () => barra({ 'a.html': pagina('Zebulon&nbsp;R&eacute;al') }))
test('termo codificado em URL e barrado', () => barra({ 'a.html': pagina('<a href="#x?t=Zebulon%20Real">a</a>') }))
test('termo com escape unicode em JS e barrado', () => barra({ 'a.js': 'const n = "Zebulon R\\u0065al"' }))
test('termo quebrado entre linhas e barrado', () => barra({ 'a.html': pagina('Zebulon\n    Real') }))
for (const mapa of ['https://www.google.com.br/maps?q=x', 'https://maps.app.goo.gl/abc']) {
  test(`mapa ${mapa} e barrado`, () => barra({ 'a.html': pagina(`<a href="${mapa}">m</a>`) }))
}
test('MAILTO maiusculo e barrado', () => barra({ 'a.html': pagina('<a href="MAILTO:alguem@negocio.com.br">e</a>') }))
test('e-mail em texto e barrado', () => barra({ 'a.html': pagina('"email": "alguem@negocio.com.br"') }))
test('host fora da lista e barrado', () => barra({ 'a.html': pagina('<a href="https://www.instagram.com/perfil">i</a>') }))
for (const envio of ['<form></form>', '<button formaction="//x.example">b</button>', '<script>fetch("/x")</script>', '<script>navigator.sendBeacon("/x")</script>', '<script>new XMLHttpRequest()</script>']) {
  test(`envio ${envio} e barrado`, () => barra({ 'a.html': pagina(envio) }))
}
const csp = (conexao) => `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; ${conexao} img-src 'self'">`
test('fetch passa em pagina com CSP connect-src self', () => passa({ 'a.html': pagina(`${csp("connect-src 'self';")}<script>fetch(new URL('v.mp4', location.href))</script>`) }))
test('fetch com CSP que libera outro host e barrado', () => barra({ 'a.html': pagina(`${csp("connect-src 'self' https://x.example;")}<script>fetch('/x')</script>`) }))
test('fetch com connect-src repetido e barrado', () => barra({ 'a.html': pagina(`${csp("connect-src https://x.example; connect-src 'self';")}<script>fetch('/x')</script>`) }))
test('fetch fora de html segue barrado', () => barra({ 'a.html': pagina(csp("connect-src 'self';")), 'a.js': 'fetch("/x")' }))
test('CSP nao libera sendBeacon', () => barra({ 'a.html': pagina(`${csp("connect-src 'self';")}<script>navigator.sendBeacon("/x")</script>`) }))
test('biblioteca do npm com hash conhecido passa', () => passa({ 'v/lib.js': readFileSync(join(aqui, 'walkin/vendor/three.module.min.js')) }))
test('biblioteca alterada e barrada', () => barra({ 'v/lib.js': Buffer.concat([readFileSync(join(aqui, 'walkin/vendor/three.module.min.js')), Buffer.from('\n')]) }))
test('imagem com EXIF e barrada', () => barra({ 'f.jpg': Buffer.from('\xff\xd8\xff\xe1\x00\x10Exif\x00\x00GPS', 'latin1') }))
test('imagem com texto PNG e barrada', () => barra({ 'f.png': Buffer.from('\x89PNG\r\n\x1a\n\x00\x00\x00\x05tEXtAutor', 'latin1') }))
test('imagem sem metadados passa', () => passa({ 'f.jpg': Buffer.from('\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01', 'latin1') }))

// Linha "@pasta/ termo" no arquivo de termos libera o termo so dentro daquela pasta.
const comExcecao = { termos: ['Zebulon Real', '@turismo/ Zebulon Real'] }
test('excecao libera o termo dentro da pasta, no texto e no nome', () => assert.equal(rodar({ 'turismo/zebulon-real.txt': 'ir a Zebulon Real', 'turismo/zebulon real.jpg': 'x' }, comExcecao).codigo, 0))
test('excecao nao vale fora da pasta', () => barra({ 'nota.txt': 'Zebulon Real' }, comExcecao))
test('excecao nao vale em pasta de nome parecido', () => barra({ 'turismo-2/nota.txt': 'Zebulon Real' }, comExcecao))
test('excecao de um termo nao libera outro', () => barra({ 'turismo/nota.txt': 'Outro Nome' }, { termos: ['Zebulon Real', 'Outro Nome', '@turismo/ Zebulon Real'] }))
test('so com excecoes e como sem termos', () => barra({}, { termos: ['@turismo/ Zebulon Real'] }))
