// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { adicionar, definir, remover, total, quantidade, mensagem, ler, salvar, limparGravacao, lerGravacoes, salvarGravacoes, LIMITE_GRAVACAO } from '../aroma/js/carrinho.mjs'
import { filtrar, linhasDa } from '../aroma/js/catalogo.mjs'
import { produtos, categorias } from '../aroma/js/dados.mjs'
import { perfumes, parDe, proporcao } from '../aroma/js/perfumes.mjs'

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
  assert.equal(chave, 'gds-aroma-carrinho')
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
  for (const p of produtos) assert.ok(existsSync(new URL(`../aroma/produto/${p.slug}/index.html`, import.meta.url)), p.slug)
})

test('gravacao respeita o limite, vai na mensagem e usa chave propria', () => {
  assert.ok([...limparGravacao('Maria Eduarda da Silva')].length <= LIMITE_GRAVACAO)
  assert.match(mensagem({ a: 1 }, lista, { a: 'Marina' }), /Gravar no vidro: “Marina”/)
  assert.doesNotMatch(mensagem({ a: 1 }, lista), /Gravar no vidro/)
  let chave
  salvarGravacoes({ setItem: (k) => { chave = k } }, { a: 'Marina' })
  assert.equal(chave, 'gds-aroma-gravacao')
  for (const v of [null, '{', '[]', '7']) assert.deepEqual(lerGravacoes(memoria(v)), {}, String(v))
})
test('cada perfume e um produto e tem lembranca, frasco e tres notas com foto', () => {
  const imagem = (c) => assert.ok(existsSync(new URL(`../aroma/${c}`, import.meta.url)), c)
  for (const p of perfumes) {
    assert.equal(produtos.find((x) => x.id === p.id)?.slug, p.slug)
    assert.equal(p.notas.length, 3)
    ;[p.memoria.foto, `img/frasco-${p.chave}.webp`, ...p.notas.map((n) => n.foto)].forEach(imagem)
  }
  for (const p of produtos) p.images.forEach(imagem)
})
test('todo par de perfumes diferentes tem uma mistura propria, em qualquer ordem', () => {
  const nomes = new Set()
  for (const a of perfumes) for (const b of perfumes) {
    const par = parDe(a.chave, b.chave)
    if (a === b) { assert.equal(par, null); continue }
    assert.deepEqual(par, parDe(b.chave, a.chave)); nomes.add(par[0])
  }
  assert.equal(nomes.size, 15)
  for (const v of [0, 20, 40, 60, 80, 100]) { const d = proporcao(v); assert.equal(d.a + d.b, 5) }
})
test('botoes de levar apontam para produtos que existem e os modulos citados existem', () => {
  for (const p of ['', 'catalogo/', ...produtos.map((x) => `produto/${x.slug}/`)]) {
    const url = new URL(`../aroma/${p}index.html`, import.meta.url), html = readFileSync(url, 'utf8')
    for (const m of html.matchAll(/data-levar="([^"]+)"/g)) assert.ok(produtos.find((x) => x.id === m[1])?.available, `${p} ${m[1]}`)
    for (const m of html.matchAll(/<script[^>]+src="([^"]+)"/g)) assert.ok(existsSync(new URL(m[1], url)), `${p} ${m[1]}`)
  }
})
