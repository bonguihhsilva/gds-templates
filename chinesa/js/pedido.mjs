// Regras do pedido. Sem acesso à página, para dar para testar.
export const CHAVE = 'gds-chinesa-pedido'
export const MAXIMO = 9

export const formatar = (centavos) =>
  `R$ ${(centavos / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export function adicionar(pedido, id, quantos = 1) {
  return { ...pedido, [id]: Math.min((pedido[id] ?? 0) + quantos, MAXIMO) }
}

export function remover(pedido, id, quantos = 1) {
  const resto = (pedido[id] ?? 0) - quantos
  const { [id]: _, ...outros } = pedido
  return resto > 0 ? { ...pedido, [id]: resto } : outros
}

export const itens = (pedido, produtos) => Object.entries(pedido).flatMap(([id, n]) => {
  const produto = produtos.find((p) => p.id === id)
  return produto ? [{ produto, n }] : []
})
export const total = (pedido, produtos) => itens(pedido, produtos).reduce((s, i) => s + i.produto.preco * i.n, 0)
export const quantidade = (pedido, produtos) => itens(pedido, produtos).reduce((s, i) => s + i.n, 0)

// Mensagem pronta para o WhatsApp do restaurante (número fictício).
export function linkWhatsApp(pedido, produtos) {
  const linhas = itens(pedido, produtos).map(({ produto, n }) => `${n}x ${produto.nome}`)
  const texto = linhas.length
    ? `Olá! Quero pedir:\n${linhas.join('\n')}\nTotal: ${formatar(total(pedido, produtos))}`
    : 'Olá! Quero fazer um pedido.'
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

export function salvar(armazenamento, pedido) {
  try { armazenamento?.setItem(CHAVE, JSON.stringify(pedido)) } catch { /* armazenamento cheio ou bloqueado */ }
}
