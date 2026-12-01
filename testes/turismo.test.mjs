// node --test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { filtrar, mensagemReserva, linkWhatsApp } from '../turismo/js/catalogo.mjs'
import { pacotes, filtros } from '../turismo/js/dados.mjs'

const saida = (date, pricePerPerson, soldOut) => ({ date, pricePerPerson, soldOut })
const lista = [
  { slug: 'serra', title: 'Serra', nights: 4, maxInstallments: 10, category: 'nacional', tags: ['familia'], departures: [saida('2026-11-01', 100, true), saida('2027-02-01', 3000)] },
  { slug: 'praia', title: 'Praia', nights: 7, maxInstallments: 12, category: 'nacional', tags: ['praia'], departures: [saida('2026-12-05', 3590)] },
  { slug: 'fora', title: 'Fora', nights: 8, maxInstallments: 12, category: 'internacional', tags: ['lua-de-mel'], departures: [] },
]
const slugs = (l) => l.map((p) => p.slug)

test('sem criterios mostra tudo pela proxima saida disponivel, sem data por ultimo', () => assert.deepEqual(slugs(filtrar(lista)), ['praia', 'serra', 'fora']))
test('ordena pelo menor preco disponivel, ignorando esgotado', () => assert.deepEqual(slugs(filtrar(lista, { ordem: 'preco' })), ['serra', 'praia', 'fora']))
test('filtra por categoria e por marca', () => {
  assert.deepEqual(slugs(filtrar(lista, { tipo: 'internacional' })), ['fora'])
  assert.deepEqual(slugs(filtrar(lista, { tipo: 'familia' })), ['serra'])
})
test('filtro sem resultado devolve lista vazia', () => assert.deepEqual(filtrar(lista.slice(0, 1), { tipo: 'lua-de-mel' }), []))
test('filtro desconhecido vale como todos', () => assert.equal(filtrar(lista, { tipo: 'qualquer' }).length, 3))
test('nao altera a lista recebida', () => { filtrar(lista, { ordem: 'preco' }); assert.deepEqual(slugs(lista), ['serra', 'praia', 'fora']) })

test('reserva leva pacote, saida, viajantes e valor', () => {
  const m = mensagemReserva(lista[1], { data: '2026-12-05', viajantes: 3 })
  assert.match(m, /\*Praia\* \(7 noites\)/)
  assert.match(m, /Saída: 05\/12\/2026/)
  assert.match(m, /Viajantes: 3/)
  assert.match(m, /R\$\s10\.770/)
})
test('sem viajantes usa dois', () => assert.match(mensagemReserva(lista[1], { data: '2026-12-05' }), /Viajantes: 2/))
test('sem saida disponivel pergunta as datas', () => {
  const m = mensagemReserva(lista[2], {})
  assert.match(m, /\*Fora\*/)
  assert.match(m, /Quais datas e valores/)
  assert.doesNotMatch(m, /undefined|NaN/)
})
test('saida esgotada nao vira reserva', () => assert.match(mensagemReserva(lista[0], { data: '2026-11-01', viajantes: 2 }), /Quais datas e valores/))
test('link usa o numero ficticio e codifica o texto', () => assert.equal(linkWhatsApp('Olá, tudo?'), 'https://wa.me/5500000000000?text=Ol%C3%A1%2C%20tudo%3F'))

test('cada pacote dos dados tem a sua pagina', () => {
  assert.ok(pacotes.length >= 8 && filtros.length === 5)
  for (const p of pacotes) assert.ok(existsSync(new URL(`../turismo/pacotes/${p.slug}/index.html`, import.meta.url)), p.slug)
})

const paginas = (pasta = new URL('../turismo/', import.meta.url)) => readdirSync(pasta, { withFileTypes: true }).flatMap((i) =>
  i.isDirectory() ? paginas(new URL(`${i.name}/`, pasta)) : i.name.endsWith('.html') ? [readFileSync(new URL(i.name, pasta), 'utf8')] : [])

test('nenhuma saida do exemplo esta no passado da publicacao', () => {
  assert.deepEqual(pacotes.flatMap((p) => p.departures.map((d) => d.date)).filter((d) => d < '2027-01-01'), [])
  for (const html of paginas()) assert.doesNotMatch(html, /\d de [a-z]{3} de 2026|\d{2}\/\d{2}\/2026/)
})
test('a agencia ficticia nao tem sede na cidade do negocio original', () => {
  const sede = /saindo de Foz|aérea Foz|Transfer Foz|transfer de Foz|Voo de Foz|para Foz\b|até Foz\b|casa em Foz|agência de Foz|Morar na tríplice|gente de verdade/
  assert.deepEqual(paginas().flatMap((h) => h.match(new RegExp(`.{0,30}(?:${sede.source}).{0,20}`, 'g')) ?? []), [])
})
test('o endereco do filtro funciona em navegador sem URLSearchParams.size', async () => {
  const { consulta } = await import('../turismo/js/catalogo.mjs')
  const original = Object.getOwnPropertyDescriptor(URLSearchParams.prototype, 'size')
  delete URLSearchParams.prototype.size
  try {
    assert.equal(consulta({ tipo: 'nacional', ordem: 'preco' }), '?tipo=nacional&ordem=preco')
    assert.equal(consulta({ tipo: 'todos', ordem: 'saida' }), '')
  } finally {
    Object.defineProperty(URLSearchParams.prototype, 'size', original)
  }
})
