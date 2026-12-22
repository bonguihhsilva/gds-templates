// Regras do pedido de consulta. Sem acesso à página, para dar para testar.
export const CHAVE = 'gds-odonto-consulta'
export const MAXIMO = 6

// 40 → "40 min", 60 → "1 h", 95 → "1 h 35"
export function formatarTempo(minutos) {
  const h = Math.floor(minutos / 60), m = minutos % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`
}

export function adicionar(consulta, id, quantos = 1) {
  return { ...consulta, [id]: Math.min((consulta[id] ?? 0) + quantos, MAXIMO) }
}

export function remover(consulta, id, quantos = 1) {
  const resto = (consulta[id] ?? 0) - quantos
  const { [id]: _, ...outros } = consulta
  return resto > 0 ? { ...consulta, [id]: resto } : outros
}

export const itens = (consulta, atendimentos) => Object.entries(consulta).flatMap(([id, n]) => {
  const atendimento = atendimentos.find((a) => a.id === id)
  return atendimento ? [{ atendimento, n }] : []
})
export const tempo = (consulta, atendimentos) => itens(consulta, atendimentos).reduce((s, i) => s + i.atendimento.minutos * i.n, 0)
export const quantidade = (consulta, atendimentos) => itens(consulta, atendimentos).reduce((s, i) => s + i.n, 0)

// Mensagem pronta para o WhatsApp da clínica (número fictício).
export function linkWhatsApp(consulta, atendimentos) {
  const linhas = itens(consulta, atendimentos).map(({ atendimento, n }) => `${n}x ${atendimento.nome}`)
  const texto = linhas.length
    ? `Olá! Quero marcar:\n${linhas.join('\n')}\nTempo previsto: ${formatarTempo(tempo(consulta, atendimentos))}`
    : 'Olá! Quero marcar uma avaliação.'
  return `https://wa.me/5500000000000?text=${encodeURIComponent(texto)}`
}

export function ler(armazenamento) {
  try {
    const bruto = JSON.parse(armazenamento?.getItem(CHAVE) ?? '{}')
    if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return {}
    return Object.fromEntries(Object.entries(bruto).filter(([, n]) => Number.isInteger(n) && n > 0 && n <= MAXIMO))
  } catch {
    return {}
  }
}

export function salvar(armazenamento, consulta) {
  try { armazenamento?.setItem(CHAVE, JSON.stringify(consulta)) } catch { /* armazenamento cheio ou bloqueado */ }
}
