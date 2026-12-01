// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { adicionar, definir, remover, total, quantidade, mensagem, ler, salvar } from '../loja/js/carrinho.mjs'
import { filtrar, linhasDa } from '../loja/js/catalogo.mjs'
import { produtos, categorias } from '../loja/js/dados.mjs'

const lista = [
  { id: 'a', name: 'Alfa', brand: 'Casa Modelo', line: 'Amadeirada', category: 'perfumes-nicho', price: 500, offerPrice: 400, volumeMl: 100, available: true },
  { id: 'b', name: 'Beta', brand: 'Dermo Exemplo', line: 'Rosto', category: 'skin-care', price: 100, available: true },
  { id: 'c', name: 'Gama', brand: 'Casa Modelo', line: 'Floral', category: 'perfumes-nicho', price: 1000, available: false },
]
const ids = (l) => l.map((p) => p.id)
const memoria = (valor) => ({ getItem: () => valor, setItem() {} })

test('adiciona, define e remove sem alterar o carrinho anterior', () => {
  const um = adicionar({}, 'a')
  assert.deepEqual([um, adicionar(um, 'a')], [{ a: 1 }, { a: 2 }])
  assert.deepEqual(definir({ a: 2 }, 'a', 5), { a: 5 })
  assert.deepEqual(definir({ a: 2, b: 1 }, 'a', 0), { b: 1 })
  assert.deepEqual(remover({ a: 3 }, 'a'), {})
})
test('total usa o preco de oferta', () => {
  assert.equal(total({ a: 2, b: 1 }, lista), 900)
  assert.equal(quantidade({ a: 2, b: 1 }, lista), 3)
})
test('produto que nao existe mais ou esgotado nao entra na conta', () => {
  assert.equal(total({ velho: 3, c: 1 }, lista), 0)
  assert.equal(quantidade({ velho: 3, c: 1 }, lista), 0)
})
test('mensagem lista itens, volume e total', () => {
  const m = mensagem({ a: 2, b: 1 }, lista)
  assert.match(m, /• 2x Casa Modelo — Alfa \(100ml\) — R\$\s800,00/)
  assert.match(m, /• 1x Dermo Exemplo — Beta — R\$\s100,00/)
  assert.match(m, /Total: R\$\s900,00/)
})
test('carrinho vazio nao gera mensagem', () => {
  assert.equal(mensagem({}, lista), null)
  assert.equal(mensagem({ velho: 1 }, lista), null)
})
test('armazenamento corrompido ou bloqueado devolve carrinho vazio', () => {
  for (const v of [null, '{', '[]', '7', '{"state":{"items":[]}}']) assert.deepEqual(ler(memoria(v)), {}, String(v))
  assert.deepEqual(ler(undefined), {})
  assert.deepEqual(ler(memoria('{"a":2,"b":-3}')), { a: 2 })
})
test('salva em chave propria e nao quebra se bloqueado', () => {
  let chave
  salvar({ setItem: (k) => { chave = k } }, { a: 1 })
  assert.equal(chave, 'gds-loja-carrinho')
  assert.doesNotThrow(() => salvar(undefined, { a: 1 }))
})

test('sem filtros mostra tudo', () => assert.deepEqual(ids(filtrar(lista)), ['a', 'b', 'c']))
test('filtra por categoria, marca, linha e disponibilidade', () => {
  assert.deepEqual(ids(filtrar(lista, { categoria: 'skin-care' })), ['b'])
  assert.deepEqual(ids(filtrar(lista, { marcas: ['Casa Modelo'], disponiveis: true })), ['a'])
  assert.deepEqual(ids(filtrar(lista, { linhas: ['Floral', 'Rosto'] })), ['b', 'c'])
})
test('faixa de preco usa a oferta, com piso incluido e teto excluido', () => {
  assert.deepEqual(ids(filtrar(lista, { faixa: 'R$ 300 – 600' })), ['a'])
  assert.deepEqual(ids(filtrar(lista, { faixa: 'R$ 100 – 300' })), ['b'])
  assert.deepEqual(ids(filtrar(lista, { faixa: 'Acima de R$ 1000' })), ['c'])
})
test('combinacao sem resultado devolve lista vazia', () => assert.deepEqual(filtrar(lista, { categoria: 'skin-care', marcas: ['Casa Modelo'] }), []))
test('linhas disponiveis seguem a categoria', () => assert.deepEqual(linhasDa(lista, 'perfumes-nicho'), ['Amadeirada', 'Floral']))

test('os oito produtos de exemplo tem pagina e cobrem as categorias', () => {
  assert.equal(produtos.length, 8)
  assert.equal(new Set(produtos.map((p) => p.category)).size, categorias.length)
  for (const p of produtos) assert.ok(existsSync(new URL(`../loja/produto/${p.slug}/index.html`, import.meta.url)), p.slug)
})
