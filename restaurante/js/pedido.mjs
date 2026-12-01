// Regras do pedido. Sem acesso à página, para dar para testar.
export const CHAVE = 'gds-restaurante-pedido'
export const TAMANHOS = { mediano: 'Mediana', grande: 'Grande' }
export const BORDAS = { sin_borde: 'Sin Borde', queso: 'Borde de queso' }
const PIZZA = { mediano: { sin_borde: 52000, queso: 63000 }, grande: { sin_borde: 68000, queso: 79000 } }

export const precoPizza = (tamanho, borda) => PIZZA[tamanho]?.[borda]
export const formatar = (valor) => `${valor.toLocaleString('es-PY')} ₲`

// A chave de um item é o id do produto; pizza leva "id:tamanho:borda".
export function produtoDoItem(chave, produtos) {
  const [id, tamanho, borda] = chave.split(':')
  const produto = produtos.find((p) => p.id === id)
  if (!produto) return null
  if (!tamanho) return produto
  const preco = precoPizza(tamanho, borda)
  if (produto.category !== 'pizza' || !preco) return null
  return { ...produto, price: preco, name: `${produto.name} (${TAMANHOS[tamanho]} - ${BORDAS[borda]})` }
}

export function adicionar(pedido, chave, quantos = 1, maximo = Infinity) {
  return { ...pedido, [chave]: Math.min((pedido[chave] ?? 0) + quantos, maximo) }
}

export function remover(pedido, chave, quantos = 1) {
  const resto = (pedido[chave] ?? 0) - quantos
  const { [chave]: _, ...outros } = pedido
  return resto > 0 ? { ...pedido, [chave]: resto } : outros
}

const itens = (pedido, produtos) => Object.entries(pedido).flatMap(([chave, n]) => {
  const produto = produtoDoItem(chave, produtos)
  return produto ? [{ chave, produto, n }] : []
})
export { itens }
export const total = (pedido, produtos) => itens(pedido, produtos).reduce((soma, i) => soma + i.produto.price * i.n, 0)
export const quantidade = (pedido, produtos) => itens(pedido, produtos).reduce((soma, i) => soma + i.n, 0)

export function ler(armazenamento) {
  try {
    const dados = JSON.parse(armazenamento.getItem(CHAVE))
    if (!dados || typeof dados !== 'object' || Array.isArray(dados)) return {}
    return Object.fromEntries(Object.entries(dados).filter(([, n]) => Number.isInteger(n) && n > 0))
  } catch {
    return {}
  }
}

export function salvar(armazenamento, pedido) {
  try { armazenamento.setItem(CHAVE, JSON.stringify(pedido)) } catch { /* armazenamento bloqueado */ }
}
