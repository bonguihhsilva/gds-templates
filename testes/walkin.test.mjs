// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const base = fileURLToPath(new URL('../walkin/', import.meta.url))
const modelos = readdirSync(base, { withFileTypes: true }).filter((i) => i.isDirectory() && existsSync(`${base}${i.name}/index.html`)).map((i) => i.name)
const catalogo = readFileSync(`${base}index.html`, 'utf8')

test('seis modelos walk-in, todos no catalogo', () => {
  assert.equal(modelos.length, 6)
  const cartoes = [...catalogo.matchAll(/<a class="cartao" href="([^"/]+)\/">/g)].map((m) => m[1])
  assert.deepEqual(cartoes.sort(), [...modelos].sort())
})
for (const m of modelos) {
  const html = readFileSync(`${base}${m}/index.html`, 'utf8')
  test(`${m}: CSP prende conexoes ao proprio dominio`, () => assert.match(html, /connect-src 'self';/))
  test(`${m}: sem CDN nem script externo`, () => assert.doesNotMatch(html, /unpkg\.com|jsdelivr|cdnjs|<script[^>]+src="https?:/))
  test(`${m}: em portugues, com aviso e creditos`, () => {
    assert.match(html, /<html lang="pt-BR"/)
    assert.match(html, /data-demo-aviso/)
    assert.ok(existsSync(`${base}${m}/assets/CREDITS.txt`))
  })
  test(`${m}: chamada final abre o WhatsApp ficticio`, () => assert.match(html, /https:\/\/wa\.me\/5500000000000\?text=/))
  test(`${m}: todo arquivo de assets citado existe`, () => {
    for (const [, a] of html.matchAll(/assets\/([\w.-]+\.(?:mp4|webp|png|jpg))/g)) {
      const alvo = a.endsWith('.png') && m === 'padaria' ? a.replace(/\.png$/, '-900.webp') : a
      assert.ok(existsSync(`${base}${m}/assets/${alvo}`), `${m}/assets/${alvo}`)
    }
  })
  test(`${m}: worker recebe endereco absoluto da biblioteca`, () => {
    if (!html.includes('VideoDecoder')) return
    assert.match(html, /new URL\('\.\.\/vendor\/mp4box\.all\.min\.js', ?location\.href\)/)
  })
}
