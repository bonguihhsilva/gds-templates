// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { adicionar, remover, tempo, quantidade, formatarTempo, linkWhatsApp, ler, salvar, lerMedo, salvarMedo, respostaAoMedo, MAXIMO } from '../odonto/js/consulta.mjs'
import { dentes, queixasDoDente } from '../odonto/js/boca.mjs'
import { atendimentos, queixas, passos, faixasDeMedo } from '../odonto/js/dados.mjs'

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
test('o medo entra na mensagem só quando a pessoa mexe na régua', () => {
  assert.doesNotMatch(decodeURIComponent(linkWhatsApp({}, atendimentos)), /medo/)
  assert.match(decodeURIComponent(linkWhatsApp({ limpeza: 1 }, atendimentos, 0)), /Meu medo de dentista: 0 de 10/)
})
test('medo guardado só vale se for inteiro de 0 a 10', () => {
  for (const v of [null, '', '11', '-1', '3.5', '"4"', '{']) assert.equal(lerMedo(memoria(v)), null, String(v))
  assert.equal(lerMedo(memoria('0')), 0)
  let chave
  salvarMedo({ setItem: (k) => { chave = k } }, 4)
  assert.equal(chave, 'gds-odonto-medo')
})
test('toda nota da régua tem resposta', () => {
  assert.deepEqual([0, 2, 3, 5, 6, 8, 9, 10].map((n) => faixasDeMedo.indexOf(respostaAoMedo(n, faixasDeMedo))), [0, 0, 1, 1, 2, 2, 3, 3])
})
test('adulto tem 32 dentes e criança 20, com número da ficha sem repetir', () => {
  for (const [idade, n, quadrantes] of [['adulto', 32, [1, 2, 3, 4]], ['crianca', 20, [5, 6, 7, 8]]]) {
    const boca = dentes(idade)
    assert.equal(new Set(boca.map((d) => d.fdi)).size, n)
    assert.deepEqual([...new Set(boca.map((d) => Math.floor(d.fdi / 10)))].sort(), quadrantes)
  }
  const d16 = dentes('adulto').find((d) => d.fdi === 16)
  assert.equal(d16.nome, 'Primeiro molar superior direito')
  assert.ok(d16.x < 0 && d16.y < 0, 'a direita da pessoa fica à esquerda, em cima')
})
test('dentes vizinhos não se atropelam', () => {
  for (const idade of ['adulto', 'crianca']) {
    const boca = dentes(idade)
    boca.forEach((a, i) => boca.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) > (a.w + b.w) / 2 * .85, `${a.fdi} e ${b.fdi}`)))
  }
})
test('toda queixa leva a um atendimento, e o siso tem opções próprias', () => {
  for (const q of [...queixas.adulto, ...queixas.crianca]) assert.ok(atendimentos.some((a) => a.id === q.atendimento), q.id)
  const ids = (posicao) => queixasDoDente(queixas.adulto, { posicao }).map((q) => q.id)
  assert.ok(ids(8).includes('nascendo') && !ids(8).includes('torto'))
  assert.ok(!ids(1).includes('nascendo') && ids(1).includes('torto'))
})
test('passos em ordem, dentro da rolagem, e somam o tempo da limpeza', () => {
  assert.equal(passos.length, 6)
  passos.forEach((p, i) => { assert.ok(p.at > 0 && p.at < 1); if (i) assert.ok(p.at > passos[i - 1].at) })
  assert.equal(passos.reduce((s, p) => s + p.minutos, 0), atendimentos.find((a) => a.id === 'limpeza').minutos)
})
test('sem JavaScript, o HTML traz os mesmos passos, queixas e respostas', () => {
  for (const p of passos) assert.ok(html.includes(`<h3>${p.titulo}</h3>`) && html.includes(`<p>${p.texto}</p>`), p.titulo)
  for (const q of [...queixas.adulto, ...queixas.crianca]) assert.ok(html.includes(`<dt>${q.rotulo}</dt><dd>${q.texto}</dd>`), q.id)
  for (const f of faixasDeMedo) assert.ok(html.includes(f.titulo) && html.includes(f.texto), f.titulo)
})
test('todo botão aponta para um atendimento e toda imagem existe', () => {
  for (const [, id] of html.matchAll(/data-add="([^"]+)"/g)) assert.ok(atendimentos.some((a) => a.id === id), id)
  const js = readFileSync(new URL('../odonto/js/pagina.mjs', import.meta.url), 'utf8')
  for (const [, src] of (html + js).matchAll(/["'](img\/[^"']+)["']/g)) assert.ok(existsSync(new URL(`../odonto/${src}`, import.meta.url)), src)
})
test('a página não divulga preço', () => assert.doesNotMatch(html, /R\$/))
