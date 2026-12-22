// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { adicionar, remover, tempo, quantidade, formatarTempo, linkWhatsApp, ler, salvar, MAXIMO } from '../odonto/js/consulta.mjs'
import { atendimentos, etapas } from '../odonto/js/dados.mjs'

const memoria = (valor) => ({ getItem: () => valor, setItem() {} })
const html = readFileSync(new URL('../odonto/index.html', import.meta.url), 'utf8')

test('soma e limita a quantidade ao maximo', () => {
  assert.deepEqual(adicionar({}, 'limpeza', 2), { limpeza: 2 })
  assert.deepEqual(adicionar({ limpeza: 5 }, 'limpeza', 5), { limpeza: MAXIMO })
})
test('retira e apaga ao zerar', () => {
  assert.deepEqual(remover({ limpeza: 2 }, 'limpeza'), { limpeza: 1 })
  assert.deepEqual(remover({ limpeza: 1, coroa: 1 }, 'limpeza'), { coroa: 1 })
})
test('tempo e quantidade ignoram atendimento que saiu da lista', () => {
  assert.equal(tempo({ limpeza: 2, velho: 3 }, atendimentos), 80)
  assert.equal(quantidade({ limpeza: 2, velho: 3, coroa: 1 }, atendimentos), 3)
})
test('tempo por extenso', () => {
  assert.deepEqual([0, 40, 60, 65, 95, 120].map(formatarTempo), ['0 min', '40 min', '1 h', '1 h 05', '1 h 35', '2 h'])
})
test('link do WhatsApp usa o número fictício e lista a consulta', () => {
  const link = linkWhatsApp({ limpeza: 2 }, atendimentos)
  assert.ok(link.startsWith('https://wa.me/5500000000000?text='))
  assert.match(decodeURIComponent(link), /2x Check-up e limpeza\nTempo previsto: 1 h 20/)
  assert.match(decodeURIComponent(linkWhatsApp({}, atendimentos)), /marcar uma avaliação/)
})
test('armazenamento ruim devolve consulta vazia e só guarda inteiros válidos', () => {
  for (const v of [null, '{', '[1]', '"x"', 'null']) assert.deepEqual(ler(memoria(v)), {}, String(v))
  assert.deepEqual(ler({ getItem() { throw new Error('bloqueado') } }), {})
  assert.deepEqual(ler(memoria('{"limpeza":2,"coroa":-1,"implante":"3","restauracao":12}')), { limpeza: 2 })
})
test('salva com chave própria do template', () => {
  let chave
  salvar({ setItem: (k) => { chave = k } }, { limpeza: 1 })
  assert.equal(chave, 'gds-odonto-consulta')
})
test('etapas em ordem, dentro do scroll, e somam o tempo da limpeza', () => {
  assert.equal(etapas.length, 6)
  etapas.forEach((e, i) => { assert.ok(e.at > 0 && e.at < 1); if (i) assert.ok(e.at > etapas[i - 1].at) })
  const soma = etapas.reduce((s, e) => s + (parseInt(e.numero) || 0), 0)
  assert.equal(soma, atendimentos.find((a) => a.id === 'limpeza').minutos)
})
test('os passos escritos no HTML são os mesmos do capítulo animado', () => {
  for (const e of etapas) assert.ok(html.includes(`<b>${e.numero}</b><h3>${e.titulo}</h3><p>${e.texto}</p>`), e.titulo)
})
test('todo botão aponta para um atendimento, com o tempo certo, e toda imagem existe', () => {
  for (const [, id] of html.matchAll(/data-(?:add|escova|ticket)="([^"]+)"/g)) assert.ok(atendimentos.some((a) => a.id === id), id)
  for (const [, t, id] of html.matchAll(/class="tempo">([^<]+)<\/span>\s*<button[^>]*data-add="([^"]+)"/g)) assert.equal(t, formatarTempo(atendimentos.find((a) => a.id === id).minutos), id)
  for (const [, src] of html.matchAll(/src="(img\/[^"]+)"/g)) assert.ok(existsSync(new URL(`../odonto/${src}`, import.meta.url)), src)
})
test('a página não divulga preço', () => assert.doesNotMatch(html, /R\$/))
