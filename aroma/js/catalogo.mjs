// Filtros do catálogo. Sem acesso à página, para dar para testar.
export const FAIXAS = [
  { rotulo: 'Até R$ 100', min: 0, max: 100 },
  { rotulo: 'R$ 100 – 300', min: 100, max: 300 },
  { rotulo: 'R$ 300 – 600', min: 300, max: 600 },
  { rotulo: 'R$ 600 – 1000', min: 600, max: 1000 },
  { rotulo: 'Acima de R$ 1000', min: 1000, max: Infinity },
]

export function filtrar(produtos, { categoria = null, marcas = [], linhas = [], faixa = null, disponiveis = false } = {}) {
  const limite = FAIXAS.find((f) => f.rotulo === faixa)
  return produtos.filter((p) => {
    const preco = p.offerPrice ?? p.price
    return (!categoria || p.category === categoria) &&
      (!marcas.length || marcas.includes(p.brand)) &&
      (!linhas.length || linhas.includes(p.line)) &&
      (!disponiveis || p.available) &&
      (!limite || (preco >= limite.min && preco < limite.max))
  })
}

export const linhasDa = (produtos, categoria) => [...new Set(filtrar(produtos, { categoria }).map((p) => p.line))].sort()
