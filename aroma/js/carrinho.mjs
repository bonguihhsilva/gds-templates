// Regras do carrinho. Sem acesso à página, para dar para testar. Nada é gravado fora do navegador.
export const CHAVE = 'gds-aroma-carrinho'
const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
export const formatar = (valor) => reais.format(valor)
export const precoDe = (produto) => produto.offerPrice ?? produto.price
export const linkWhatsApp = (texto) => `https://wa.me/5500000000000?text=${encodeURIComponent(texto)}`

export const definir = (carrinho, id, n) => {
  const { [id]: _, ...outros } = carrinho
  return n > 0 ? { ...carrinho, [id]: n } : outros
}
export const adicionar = (carrinho, id, n = 1) => definir(carrinho, id, (carrinho[id] ?? 0) + n)
export const remover = (carrinho, id) => definir(carrinho, id, 0)

// Só entram produtos que existem e estão disponíveis.
export const itens = (carrinho, produtos) => Object.entries(carrinho).flatMap(([id, n]) => {
  const produto = produtos.find((p) => p.id === id && p.available)
  return produto ? [{ produto, n }] : []
})
export const quantidade = (carrinho, produtos) => itens(carrinho, produtos).reduce((s, i) => s + i.n, 0)
export const total = (carrinho, produtos) => itens(carrinho, produtos).reduce((s, i) => s + precoDe(i.produto) * i.n, 0)

export function mensagem(carrinho, produtos, gravacoes = {}) {
  const lista = itens(carrinho, produtos)
  if (!lista.length) return null
  return [
    'Olá! Vim pelo site e gostaria de fazer este pedido:',
    '',
    ...lista.map(({ produto: p, n }) => `• ${n}x ${p.brand} — ${p.name}${p.volumeMl ? ` (${p.volumeMl}ml)` : ''} — ${formatar(precoDe(p) * n)}${gravacoes[p.id] ? `\n  Gravar no vidro: “${gravacoes[p.id]}”` : ''}`),
    '',
    `Total: ${formatar(total(carrinho, produtos))}`,
  ].join('\n')
}

// Nome gravado no vidro: só letras, números e poucos sinais, até caber na face do frasco.
export const CHAVE_GRAVACAO = 'gds-aroma-gravacao'
export const LIMITE_GRAVACAO = 12
export const limparGravacao = (texto) => String(texto ?? '').replace(/[^\p{L}\p{N} .&'’+-]/gu, '').replace(/\s+/g, ' ').replace(/^ /, '').slice(0, LIMITE_GRAVACAO)
export function lerGravacoes(armazenamento) {
  try {
    const dados = JSON.parse(armazenamento.getItem(CHAVE_GRAVACAO))
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return {}
    return Object.fromEntries(Object.entries(dados).map(([id, t]) => [id, typeof t === 'string' ? limparGravacao(t).trim() : '']).filter(([, t]) => t))
  } catch {
    return {}
  }
}
export function salvarGravacoes(armazenamento, gravacoes) {
  try { armazenamento.setItem(CHAVE_GRAVACAO, JSON.stringify(gravacoes)) } catch { /* armazenamento bloqueado */ }
}

export function ler(armazenamento) {
  try {
    const dados = JSON.parse(armazenamento.getItem(CHAVE))
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return {}
    return Object.fromEntries(Object.entries(dados).filter(([, n]) => Number.isInteger(n) && n > 0))
  } catch {
    return {}
  }
}

export function salvar(armazenamento, carrinho) {
  try { armazenamento.setItem(CHAVE, JSON.stringify(carrinho)) } catch { /* armazenamento bloqueado */ }
}
