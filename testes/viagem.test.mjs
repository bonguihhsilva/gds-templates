// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import * as V from '../viagem/js/viagem.mjs'
import { destinos, quartos } from '../viagem/js/dados.mjs'

const html = readFileSync(new URL('../viagem/index.html', import.meta.url), 'utf8')
const memoria = (valor) => ({ getItem: () => (typeof valor === 'string' || valor === null ? valor : JSON.stringify(valor)), setItem() {} })
const base = { destino: 'noronha', ida: '2027-05-10', volta: '2027-05-15', quarto: 'pousada', passeios: ['barco'], pessoas: 2 }

test('dados completos: 12 meses, temporadas válidas e ids sem repetir', () => {
  for (const d of destinos) {
    assert.equal(d.maximas.length, 12, d.id); assert.match(d.temporada, /^[amb]{12}$/, d.id)
    assert.equal(d.passeios.length, 4, d.id)
  }
  const ids = destinos.flatMap((d) => d.passeios.map((p) => p.id))
  assert.equal(new Set(ids).size, ids.length)
})
test('noites e datas não mudam com fuso, virada de mês, de ano ou bissexto', () => {
  assert.equal(V.noites({ ida: '2027-12-28', volta: '2028-01-03' }), 6)
  assert.equal(V.somarDias('2028-02-28', 1), '2028-02-29')
  assert.equal(V.somarDias('2027-02-28', 1), '2027-03-01')
  assert.equal(V.hojeISO(new Date(2027, 0, 5, 23, 59)), '2027-01-05')
})
test('grade do mês começa no dia certo da semana', () => {
  const g = V.grade(2027, 4) // 1 de maio de 2027 é sábado
  assert.equal(g.findIndex(Boolean), 6)
  assert.equal(g.filter(Boolean).length, 31)
  assert.equal(V.grade(2028, 1).filter(Boolean).length, 29)
})
test('escolher dias: ida, volta, recomeço e limites', () => {
  let v = V.escolherDia(V.vazio(), '2027-05-10')
  assert.deepEqual([v.ida, v.volta], ['2027-05-10', null])
  assert.equal(V.escolherDia(v, '2027-05-12').ida, '2027-05-12', 'menos que o mínimo recomeça')
  assert.equal(V.escolherDia(v, '2027-05-01').ida, '2027-05-01', 'antes da ida recomeça')
  assert.equal(V.escolherDia(v, '2027-05-26'), v, 'mais que o máximo é recusado')
  v = V.escolherDia(v, '2027-05-13')
  assert.equal(V.noites(v), V.NOITES_MIN)
  assert.deepEqual([V.escolherDia(v, '2027-06-01').ida, V.escolherDia(v, '2027-06-01').volta], ['2027-06-01', null])
})
test('trocar de destino esvazia a mala e mantém o resto', () => {
  const v = V.escolherDestino(base, 'lisboa')
  assert.deepEqual(v, { ...base, destino: 'lisboa', passeios: [] })
  assert.equal(V.escolherDestino(base, 'noronha'), base)
  assert.equal(V.escolherDestino(base, 'lua'), base)
})
test('passeio entra, sai e não aceita o de outro destino', () => {
  assert.deepEqual(V.alternarPasseio(base, 'trilha').passeios, ['barco', 'trilha'])
  assert.deepEqual(V.alternarPasseio(base, 'barco').passeios, [])
  assert.equal(V.alternarPasseio(base, 'esqui'), base)
})
test('conta: voo por pessoa, quarto para dois, temporada e passeios', () => {
  // Maio é baixa em Noronha: 0,85.
  assert.deepEqual(V.conta(base), { voo: 491300, hospedagem: 178500, passeios: 68000, total: 737800 })
  assert.equal(V.conta({ ...base, pessoas: 3 }).hospedagem, 357000, 'três pessoas, dois quartos')
  const alta = V.conta({ ...base, ida: '2027-01-10', volta: '2027-01-15' })
  assert.equal(alta.voo, 722500)
  assert.equal(V.conta(V.vazio()).total, destinos[0].voo * 2, 'sem data nem quarto, só o voo')
})
test('roteiro cobre todos os dias uma vez, em ordem, com qualquer combinação', () => {
  for (const d of destinos) for (let n = V.NOITES_MIN; n <= V.NOITES_MAX; n++) for (let q = 0; q <= 4; q++) {
    const v = { ...base, destino: d.id, volta: V.somarDias(base.ida, n), passeios: d.passeios.slice(0, q).map((p) => p.id) }
    const r = V.roteiro(v), nome = `${d.id} ${n} noites ${q} passeios`
    assert.equal(r.at(0).tipo, 'chegada'); assert.equal(r.at(-1).tipo, 'volta')
    assert.equal(r.at(-1).de, n + 1, nome)
    assert.equal(r.filter((p) => p.tipo === 'passeio').length, q, nome)
    r.forEach((p, i) => { assert.ok(p.ate >= p.de, nome); if (i) assert.ok(p.de === r[i - 1].ate + 1 || p.de === r[i - 1].de, nome) })
    const dias = new Set(r.flatMap((p) => Array.from({ length: p.ate - p.de + 1 }, (_, i) => p.de + i)))
    assert.equal(dias.size, n + 1, nome)
  }
})
test('link do WhatsApp usa o número fictício e leva a viagem inteira', () => {
  const link = V.linkWhatsApp(base)
  assert.ok(link.startsWith('https://wa.me/5500000000000?text='))
  const msg = decodeURIComponent(link)
  assert.match(msg, /Fernando de Noronha, Brasil\nData: 10 de maio de 2027 a 15 de maio de 2027 \(5 noites\)\nAcomodação: Pousada\nPasseios: Volta de barco na ilha\nPessoas: 2\nEstimativa: R\$\s7\.378$/)
  const incompleta = decodeURIComponent(V.linkWhatsApp(V.vazio()))
  assert.match(incompleta, /ainda não escolhi/); assert.doesNotMatch(incompleta, /Estimativa/)
})
test('armazenamento ruim ou vencido é descartado sem perder o que presta', () => {
  const hoje = '2027-04-01'
  for (const v of [null, '{', '[1]', '"x"', 'null']) assert.deepEqual(V.ler(memoria(v), hoje), V.vazio(), String(v))
  assert.deepEqual(V.ler({ getItem() { throw new Error('bloqueado') } }, hoje), V.vazio())
  assert.deepEqual(V.ler(memoria(base), hoje), base)
  assert.deepEqual(V.ler(memoria(base), '2027-06-01'), { ...base, ida: null, volta: null }, 'viagem vencida perde a data')
  assert.deepEqual(V.ler(memoria({ ...base, destino: 'lua', quarto: 'iglu', pessoas: 99, passeios: ['esqui', 'barco', 'barco'], ida: '2027-02-31' }), hoje), { ...V.vazio(), passeios: ['barco'] })
  assert.equal(V.ler(memoria({ ...base, volta: '2027-08-01' }), hoje).volta, null)
})
test('salva com chave própria do template', () => {
  let chave
  V.salvar({ setItem: (k) => { chave = k } }, base)
  assert.equal(chave, 'gds-viagem-roteiro')
})
test('o HTML traz os mesmos destinos, quartos, passeios e preços dos dados', () => {
  for (const d of destinos) {
    assert.ok(html.includes(`data-ir="${d.id}"`)); assert.ok(html.includes(`<p>${d.resumo}</p>`), d.id)
    assert.ok(html.includes(`</small>${V.dinheiro(d.voo * .85)}</p>`), `${d.id} preço`)
    const lista = html.match(new RegExp(`data-passeios="${d.id}"[\\s\\S]*?</ul>`))[0]
    for (const p of d.passeios) for (const t of [`data-passeio="${p.id}"`, `<b>${p.nome}</b><span>${p.texto}</span><em>${p.horas} · ${V.dinheiro(p.preco)}</em>`]) assert.ok(lista.includes(t), p.id)
  }
  for (const q of quartos) for (const t of [`data-quarto="${q.id}"`, `<b>${q.nome}</b><span>${q.texto}</span>`, `data-diaria="${q.id}">${V.dinheiro(q.diaria)}<`]) assert.ok(html.includes(t), q.id)
})
test('toda imagem do HTML e das cenas montadas no JS existe', () => {
  const srcs = [...html.matchAll(/src="(img\/[^"]+)"/g)].map((m) => m[1])
  srcs.push(...destinos.flatMap((d) => [`img/vista-${d.id}.webp`, `img/aerea-${d.id}.webp`]), 'img/mala-fechada.webp')
  for (const src of new Set(srcs)) assert.ok(existsSync(new URL(`../viagem/${src}`, import.meta.url)), src)
})
