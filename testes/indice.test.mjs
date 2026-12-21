// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const pastas = (dir) => readdirSync(dir, { withFileTypes: true }).filter((i) => i.isDirectory() && !i.name.startsWith('.') && existsSync(`${dir}/${i.name}/index.html`)).map((i) => i.name)
// walkin/ é uma coleção: cada página dela ganha o próprio cartão no índice
const modelos = [...pastas(raiz).filter((m) => m !== 'walkin'), ...pastas(`${raiz}/walkin`).map((m) => `walkin/${m}`)]
const indice = readFileSync(`${raiz}/index.html`, 'utf8')
const leiame = readFileSync(`${raiz}/README.md`, 'utf8')
const CATEGORIAS = ['estaticos', 'scroll', 'walkin']

const secoes = Object.fromEntries(CATEGORIAS.map((c) => {
  const m = indice.match(new RegExp(`<section id="${c}"[\\s\\S]*?</section>`))
  return [c, m ? m[0] : '']
}))
const cartoes = (html) => [...html.matchAll(/<a class="cartao" href="([^"]+)\/">/g)].map((m) => m[1])

test('o indice tem as tres categorias, na ordem, com atalho no menu', () => {
  for (const c of CATEGORIAS) {
    assert.ok(secoes[c], `secao ${c}`)
    assert.ok(indice.includes(`<a href="#${c}">`), `atalho ${c}`)
  }
  assert.ok(indice.indexOf('id="estaticos"') < indice.indexOf('id="scroll"') && indice.indexOf('id="scroll"') < indice.indexOf('id="walkin"'))
})
test('o indice tem um cartao para cada modelo, sem cartao sobrando', () => {
  assert.deepEqual([...cartoes(indice)].sort(), [...modelos].sort())
})
test('todo cartao esta dentro de uma categoria e os walk-in ficam na secao walk-in', () => {
  const nasSecoes = CATEGORIAS.flatMap((c) => cartoes(secoes[c]))
  assert.deepEqual([...nasSecoes].sort(), [...modelos].sort())
  assert.deepEqual(cartoes(secoes.walkin).sort(), modelos.filter((m) => m.startsWith('walkin/')).sort())
})
test('cada contador bate com o numero de cartoes da categoria', () => {
  for (const c of CATEGORIAS) {
    const n = cartoes(secoes[c]).length
    assert.match(indice, new RegExp(`<a href="#${c}">[^<]*<span>${n}</span>`), c)
    assert.match(secoes[c], new RegExp(`<h2[^>]*>[^<]*<span>${n}</span>`), c)
  }
})
test('cada cartao tem capa que existe', () => {
  for (const m of indice.matchAll(/<img src="(capas\/[^"]+)"/g)) assert.ok(existsSync(`${raiz}/${m[1]}`), m[1])
  assert.equal([...indice.matchAll(/<img src="capas\//g)].length, modelos.length)
})
test('o README lista cada modelo', () => {
  for (const m of pastas(raiz)) assert.ok(leiame.includes(`| \`${m}/\` |`), m)
})
