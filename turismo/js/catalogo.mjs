// Regras do catálogo e da reserva. Sem acesso à página, para dar para testar.
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const reaisComCentavos = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: 2 })
const dataCurta = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })

export const formatarPreco = (valor) => reais.format(valor)
export const formatarParcela = (valor) => reaisComCentavos.format(valor)
export const linkWhatsApp = (texto) => `https://wa.me/5500000000000?text=${encodeURIComponent(texto)}`

const TIPOS = ['todos', 'nacional', 'internacional', 'familia', 'lua-de-mel']
const disponiveis = (p) => p.departures.filter((d) => !d.soldOut)

export function filtrar(pacotes, { tipo = 'todos', ordem = 'saida' } = {}) {
  const escolhido = TIPOS.includes(tipo) ? tipo : 'todos'
  const chave = (p) => {
    const livres = disponiveis(p)
    if (ordem === 'preco') return livres.length ? Math.min(...livres.map((d) => d.pricePerPerson)) : Infinity
    return livres.map((d) => d.date).sort()[0] ?? '9999'
  }
  return pacotes
    .filter((p) => escolhido === 'todos' || p.category === escolhido || p.tags.includes(escolhido))
    .sort((a, b) => (chave(a) < chave(b) ? -1 : chave(a) > chave(b) ? 1 : 0))
}

export function mensagemReserva(pacote, { data, viajantes = 2 } = {}) {
  const saida = disponiveis(pacote).find((d) => d.date === data)
  const nome = `*${pacote.title}* (${pacote.nights} noites)`
  if (!saida) return `Olá! Tenho interesse no pacote ${nome}. Quais datas e valores vocês têm?`
  return [
    `Olá! Quero reservar o pacote ${nome}.`,
    `Saída: ${dataCurta.format(new Date(`${saida.date}T00:00:00Z`))}`,
    `Viajantes: ${viajantes}`,
    `Valor estimado: ${formatarPreco(saida.pricePerPerson * viajantes)}`,
    'Podem confirmar a disponibilidade?',
  ].join('\n')
}

// Monta o "?tipo=…&ordem=…" do endereço; não usa URLSearchParams.size, ausente em navegadores antigos.
export function consulta({ tipo = 'todos', ordem = 'saida' } = {}) {
  const texto = new URLSearchParams([
    ...(tipo !== 'todos' ? [['tipo', tipo]] : []),
    ...(ordem !== 'saida' ? [['ordem', ordem]] : []),
  ]).toString()
  return texto ? `?${texto}` : ''
}
