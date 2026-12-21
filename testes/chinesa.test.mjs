// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { adicionar, remover, total, quantidade, formatar, linkWhatsApp, ler, salvar, MAXIMO } from '../chinesa/js/pedido.mjs'
import { produtos, etapas } from '../chinesa/js/dados.mjs'

const memoria = (valor) => ({ getItem: () => valor, setItem() {} })

test('soma e limita a quantidade a 9', () => {
  assert.deepEqual(adicionar({}, 'bao', 2), { bao: 2 })
  assert.deepEqual(adicionar({ bao: 8 }, 'bao', 5), { bao: MAXIMO })
})
test('retira e apaga ao zerar', () => {
  assert.deepEqual(remover({ bao: 2 }, 'bao'), { bao: 1 })
  assert.deepEqual(remover({ bao: 1, wok: 1 }, 'bao'), { wok: 1 })
})
test('total ignora item que saiu do cardápio', () => {
  assert.equal(total({ bao: 2, velho: 3 }, produtos), 4980)
  assert.equal(quantidade({ bao: 2, wok: 1 }, produtos), 3)
})
test('preço em reais', () => assert.equal(formatar(4290), 'R$ 42,90'))
test('link do WhatsApp usa o número fictício e lista o pedido', () => {
  const link = linkWhatsApp({ wok: 1 }, produtos)
  assert.ok(link.startsWith('https://wa.me/5500000000000?text='))
  assert.match(decodeURIComponent(link), /1x Yakisoba no wok/)
})
test('armazenamento ruim devolve pedido vazio e só guarda inteiros válidos', () => {
  for (const v of [null, '{', '[1]', '"x"', 'null']) assert.deepEqual(ler(memoria(v)), {}, String(v))
  assert.deepEqual(ler({ getItem() { throw new Error('bloqueado') } }), {})
  assert.deepEqual(ler(memoria('{"bao":2,"wok":-1,"cha":"3","har-gow":12}')), { bao: 2 })
})
test('salva com chave própria do template', () => {
  let chave
  salvar({ setItem: (k) => { chave = k } }, { bao: 1 })
  assert.equal(chave, 'gds-chinesa-pedido')
})
test('etapas do wok em ordem crescente e dentro do scroll', () => {
  assert.equal(etapas.length, 6)
  etapas.forEach((e, i) => { assert.ok(e.at > 0 && e.at < 1); if (i) assert.ok(e.at > etapas[i - 1].at) })
})
test('todo botão de adicionar aponta para um produto e toda imagem existe', () => {
  const html = readFileSync(new URL('../chinesa/index.html', import.meta.url), 'utf8')
  for (const [, id] of html.matchAll(/data-(?:add|cesto)="([^"]+)"/g)) assert.ok(produtos.some((p) => p.id === id), id)
  for (const [, src] of html.matchAll(/src="(img\/[^"]+)"/g)) assert.ok(existsSync(new URL(`../chinesa/${src}`, import.meta.url)), src)
})
