// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { adicionar, remover, total, quantidade, produtoDoItem, ler, salvar, formatar } from '../restaurante/js/pedido.mjs'
import { produtos } from '../restaurante/js/dados.mjs'

const lista = [
  { id: 'a', name: 'Burger', price: 20000, stock: 3, category: 'hamburguesa' },
  { id: 'z', name: 'Pizza', price: 45000, stock: 10, category: 'pizza' },
]
const memoria = (valor) => ({ getItem: () => valor, setItem() {} })

test('soma quantidade sem alterar o pedido anterior', () => {
  const um = adicionar({}, 'a')
  const dois = adicionar(um, 'a', 2)
  assert.deepEqual([um, dois], [{ a: 1 }, { a: 3 }])
})
test('nao passa do estoque', () => assert.deepEqual(adicionar({ a: 2 }, 'a', 5, 3), { a: 3 }))
test('retira unidades e apaga o item ao zerar', () => {
  assert.deepEqual(remover({ a: 3 }, 'a'), { a: 2 })
  assert.deepEqual(remover({ a: 1, z: 1 }, 'a'), { z: 1 })
  assert.deepEqual(remover({ a: 3 }, 'a', Infinity), {})
})
test('retirar item ausente nao muda nada', () => assert.deepEqual(remover({ a: 1 }, 'x'), { a: 1 }))
test('total e quantidade somam os itens', () => {
  assert.equal(total({ a: 2, z: 1 }, lista), 85000)
  assert.equal(quantidade({ a: 2, z: 1 }, lista), 3)
  assert.equal(total({}, lista), 0)
})
test('pizza com tamanho e borda tem preco proprio', () => {
  assert.equal(total({ 'z:grande:queso': 1, 'z:mediano:sin_borde': 2 }, lista), 79000 + 104000)
  assert.equal(produtoDoItem('z:grande:queso', lista).name, 'Pizza (Grande - Borde de queso)')
})
test('item que nao existe mais e ignorado', () => {
  assert.equal(total({ velho: 4, 'a:grande:queso': 1, 'z:gigante:x': 1 }, lista), 0)
  assert.equal(quantidade({ velho: 4 }, lista), 0)
})
test('armazenamento vazio, corrompido ou bloqueado devolve pedido vazio', () => {
  for (const v of [null, '{', '[1,2]', '"x"', '5', 'null']) assert.deepEqual(ler(memoria(v)), {}, String(v))
  assert.deepEqual(ler({ getItem() { throw new Error('bloqueado') } }), {})
  assert.deepEqual(ler(undefined), {})
})
test('quantidades invalidas sao descartadas', () => assert.deepEqual(ler(memoria('{"a":2,"b":-1,"c":"3","d":1.5,"e":0}')), { a: 2 }))
test('salvar usa chave propria e nao quebra se bloqueado', () => {
  let chave
  salvar({ setItem: (k) => { chave = k } }, { a: 1 })
  assert.equal(chave, 'gds-restaurante-pedido')
  assert.doesNotThrow(() => salvar({ setItem() { throw new Error('cheio') } }, { a: 1 }))
})
test('preco em guaranis', () => assert.equal(formatar(45000), '45.000 ₲'))
test('o cardapio tem os produtos de exemplo', () => {
  assert.equal(produtos.length, 25)
  assert.ok(produtos.every((p) => p.id && p.name && p.price > 0 && p.image.startsWith('https://images.unsplash.com/')))
})
