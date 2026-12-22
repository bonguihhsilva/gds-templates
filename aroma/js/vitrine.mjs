// Filtros do catálogo sobre a lista pronta no HTML.
import { $, $$ } from './base.mjs'
import { filtrar, linhasDa } from './catalogo.mjs'
import { produtos, categorias } from './dados.mjs'

const pedida = new URLSearchParams(location.search).get('categoria')
let categoria = categorias.some((c) => c.slug === pedida) ? pedida : null
const linha = $('[data-linha]'), marca = $('[data-marca]'), faixa = $('[data-faixa]'), so = $('[data-disponivel]')

function aplicar() {
  const cabem = linhasDa(produtos, categoria)
  for (const o of linha.options) o.hidden = o.disabled = !!o.value && !cabem.includes(o.value)
  if (linha.value && !cabem.includes(linha.value)) linha.value = ''
  const ficam = new Set(filtrar(produtos, { categoria, linhas: linha.value ? [linha.value] : [], marcas: marca.value ? [marca.value] : [], faixa: faixa.value || null, disponiveis: so.checked }).map((p) => p.slug))
  for (const li of $$('[data-slug]')) li.hidden = !ficam.has(li.dataset.slug)
  for (const b of $$('[data-categoria]')) b.setAttribute('aria-pressed', (b.dataset.categoria || null) === categoria)
  $('[data-titulo]').textContent = categorias.find((c) => c.slug === categoria)?.label ?? 'Todos os produtos'
  $('[data-quantos]').textContent = `${ficam.size} ${ficam.size === 1 ? 'produto' : 'produtos'}`
  $('[data-nenhum]').hidden = ficam.size > 0
}
for (const b of $$('[data-categoria]')) b.addEventListener('click', () => { categoria = b.dataset.categoria || null; aplicar() })
for (const c of [linha, marca, faixa, so]) c.addEventListener('change', aplicar)
$('[data-limpar]').addEventListener('click', () => { categoria = null; linha.value = marca.value = faixa.value = ''; so.checked = false; aplicar() })
aplicar()
