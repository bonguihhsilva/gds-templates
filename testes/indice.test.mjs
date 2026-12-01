// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const raiz = fileURLToPath(new URL('..', import.meta.url))
const modelos = readdirSync(raiz, { withFileTypes: true }).filter((i) => i.isDirectory() && !i.name.startsWith('.') && existsSync(`${raiz}/${i.name}/index.html`)).map((i) => i.name)
const indice = readFileSync(`${raiz}/index.html`, 'utf8')
const leiame = readFileSync(`${raiz}/README.md`, 'utf8')

test('o indice tem um cartao para cada modelo, sem cartao sobrando', () => {
  const cartoes = [...indice.matchAll(/<a class="cartao" href="([^"/]+)\/">/g)].map((m) => m[1])
  assert.deepEqual([...cartoes].sort(), [...modelos].sort())
})
test('o README lista cada modelo', () => {
  for (const m of modelos) assert.ok(leiame.includes(`| \`${m}/\` |`), m)
})
