// Regras do roteiro. Sem acesso à página, para dar para testar.
import { destinos, quartos } from './dados.mjs'

export const CHAVE = 'gds-viagem-roteiro'
export const NOITES_MIN = 3
export const NOITES_MAX = 15
export const PESSOAS_MAX = 8
export const ANTECEDENCIA = 7
const DIA = 86400000
const FATOR = { a: 1.25, m: 1, b: .85 }
export const TEMPORADA = { a: 'Alta temporada', m: 'Média temporada', b: 'Baixa temporada' }
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

export const vazio = () => ({ destino: destinos[0].id, ida: null, volta: null, quarto: null, passeios: [], pessoas: 2 })

export const destinoDe = (v) => destinos.find((d) => d.id === v.destino)
export const quartoDe = (v) => quartos.find((q) => q.id === v.quarto) ?? null
export const passeiosDe = (v) => v.passeios.map((id) => destinoDe(v).passeios.find((p) => p.id === id)).filter(Boolean)

// Datas são sempre "AAAA-MM-DD" e contas em UTC: horário de verão não muda o número de noites.
const ms = (iso) => Date.parse(`${iso}T00:00:00Z`)
export const somarDias = (iso, n) => new Date(ms(iso) + n * DIA).toISOString().slice(0, 10)
export const hojeISO = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const noites = (v) => (v.ida && v.volta ? Math.round((ms(v.volta) - ms(v.ida)) / DIA) : 0)
export const mesDe = (iso) => +iso.slice(5, 7) - 1
export const dataCurta = (iso) => `${+iso.slice(8)} ${MESES[mesDe(iso)].slice(0, 3)}`
export const dataLonga = (iso) => `${+iso.slice(8)} de ${MESES[mesDe(iso)]} de ${iso.slice(0, 4)}`

// Semanas do mês, começando no domingo; null preenche os dias de fora.
export function grade(ano, mes) {
  const primeiro = new Date(Date.UTC(ano, mes, 1)).getUTCDay()
  const total = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate()
  const iso = (d) => `${ano}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  return [...Array(primeiro).fill(null), ...Array.from({ length: total }, (_, i) => iso(i + 1))]
}

export function escolherDestino(v, id) {
  if (id === v.destino || !destinos.some((d) => d.id === id)) return v
  return { ...v, destino: id, passeios: [] }
}
// Primeiro toque marca a ida; o segundo, a volta. Data cedo demais recomeça; longe demais é recusada.
export function escolherDia(v, iso) {
  if (!v.ida || v.volta) return { ...v, ida: iso, volta: null }
  const n = Math.round((ms(iso) - ms(v.ida)) / DIA)
  if (n < NOITES_MIN) return { ...v, ida: iso }
  return n > NOITES_MAX ? v : { ...v, volta: iso }
}
export function alternarPasseio(v, id) {
  if (!destinoDe(v).passeios.some((p) => p.id === id)) return v
  return { ...v, passeios: v.passeios.includes(id) ? v.passeios.filter((p) => p !== id) : [...v.passeios, id] }
}

export const temporada = (d, iso) => d.temporada[mesDe(iso)]
export const quantosQuartos = (pessoas) => Math.ceil(pessoas / 2)

// Total em centavos. Soma só o que já foi escolhido.
export function conta(v) {
  const d = destinoDe(v), q = quartoDe(v)
  const fator = v.ida ? FATOR[temporada(d, v.ida)] : 1
  const voo = Math.round(d.voo * fator) * v.pessoas
  const hospedagem = q ? Math.round(q.diaria * fator) * noites(v) * quantosQuartos(v.pessoas) : 0
  const passeios = passeiosDe(v).reduce((s, p) => s + p.preco, 0) * v.pessoas
  return { voo, hospedagem, passeios, total: voo + hospedagem + passeios }
}
export const dinheiro = (c) => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })

// Dia a dia: chegada, passeios espalhados pelos dias cheios e volta. Sem data, monta um exemplo de 5 noites.
export function roteiro(v) {
  const d = destinoDe(v), n = noites(v) || 5, cheios = n - 1
  const lista = passeiosDe(v)
  const paradas = [{ tipo: 'chegada', de: 1, ate: 1, titulo: `Chegada em ${d.nome}`, texto: d.chegada }]
  const diaDo = lista.map((_, i) => 2 + (lista.length <= cheios ? Math.floor((i * cheios) / lista.length) : Math.floor(i / Math.ceil(lista.length / cheios))))
  let proximo = 2
  const folga = (ate) => { if (ate >= proximo) paradas.push({ tipo: 'livre', de: proximo, ate, titulo: ate > proximo ? 'Dias livres' : 'Dia livre', texto: d.livre }) }
  lista.forEach((p, i) => {
    folga(diaDo[i] - 1)
    paradas.push({ tipo: 'passeio', id: p.id, de: diaDo[i], ate: diaDo[i], titulo: p.nome, texto: p.texto })
    proximo = diaDo[i] + 1
  })
  folga(n)
  paradas.push({ tipo: 'volta', de: n + 1, ate: n + 1, titulo: 'De volta para casa', texto: d.volta })
  return paradas
}

export const faltando = (v) => [!noites(v) && 'data', !quartoDe(v) && 'quarto'].filter(Boolean)

// Mensagem pronta para o WhatsApp da agência (número fictício).
export function linkWhatsApp(v) {
  const d = destinoDe(v), q = quartoDe(v), n = noites(v), lista = passeiosDe(v)
  const linhas = [
    'Olá! Montei esta viagem no site:',
    `Destino: ${d.completo}, ${d.pais}`,
    n ? `Data: ${dataLonga(v.ida)} a ${dataLonga(v.volta)} (${n} noites)` : 'Data: ainda não escolhi',
    q ? `Acomodação: ${q.nome}` : 'Acomodação: ainda não escolhi',
    `Passeios: ${lista.map((p) => p.nome).join(', ') || 'nenhum por enquanto'}`,
    `Pessoas: ${v.pessoas}`,
  ]
  if (!faltando(v).length) linhas.push(`Estimativa: ${dinheiro(conta(v).total)}`)
  return `https://wa.me/5500000000000?text=${encodeURIComponent(linhas.join('\n'))}`
}

const ISO = /^\d{4}-\d{2}-\d{2}$/
const dataValida = (s) => typeof s === 'string' && ISO.test(s) && !Number.isNaN(ms(s)) && new Date(ms(s)).toISOString().slice(0, 10) === s
export function ler(armazenamento, hoje = hojeISO()) {
  const base = vazio()
  try {
    const b = JSON.parse(armazenamento?.getItem(CHAVE) ?? 'null')
    if (!b || typeof b !== 'object' || Array.isArray(b)) return base
    const v = { ...base }
    if (destinos.some((d) => d.id === b.destino)) v.destino = b.destino
    if (quartos.some((q) => q.id === b.quarto)) v.quarto = b.quarto
    if (Number.isInteger(b.pessoas) && b.pessoas >= 1 && b.pessoas <= PESSOAS_MAX) v.pessoas = b.pessoas
    if (Array.isArray(b.passeios)) v.passeios = destinoDe(v).passeios.map((p) => p.id).filter((id) => b.passeios.includes(id))
    // Viagem guardada que já venceu volta sem data.
    if (dataValida(b.ida) && b.ida >= somarDias(hoje, ANTECEDENCIA)) {
      v.ida = b.ida
      if (dataValida(b.volta)) { v.volta = b.volta; const n = noites(v); if (n < NOITES_MIN || n > NOITES_MAX) v.volta = null }
    }
    return v
  } catch {
    return base
  }
}
export function salvar(armazenamento, v) {
  try { armazenamento?.setItem(CHAVE, JSON.stringify(v)) } catch { /* armazenamento cheio ou bloqueado */ }
}
