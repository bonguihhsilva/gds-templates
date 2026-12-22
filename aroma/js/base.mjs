// Sacola, avisos e o que toda página da loja usa.
import { adicionar, definir, remover, itens, quantidade, total, mensagem, precoDe, formatar, linkWhatsApp, ler, salvar, lerGravacoes, salvarGravacoes, limparGravacao } from './carrinho.mjs'
import { produtos } from './dados.mjs'
import { perfumes } from './perfumes.mjs'

export const $ = (s, base = document) => base.querySelector(s)
export const $$ = (s, base = document) => [...base.querySelectorAll(s)]
export const produtoDe = (id) => produtos.find((p) => p.id === id)
export const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
export const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const raiz = new URL('../', import.meta.url)
const criar = (marca, atributos = {}, ...filhos) => {
  const el = document.createElement(marca)
  for (const [nome, valor] of Object.entries(atributos)) nome.startsWith('on') ? el.addEventListener(nome.slice(2), valor) : el.setAttribute(nome, valor)
  el.append(...filhos); return el
}

let armazem
try { armazem = window.localStorage } catch { /* bloqueado */ }
let dados = ler(armazem), gravacoes = lerGravacoes(armazem)

let relogio
export function avisar(texto) {
  const p = $('[data-aviso]'); p.textContent = texto; p.classList.add('mostra')
  clearTimeout(relogio); relogio = setTimeout(() => p.classList.remove('mostra'), 2600)
}
export function gravar(id, texto) {
  const t = limparGravacao(texto).trim()
  gravacoes = { ...gravacoes }; if (t) gravacoes[id] = t; else delete gravacoes[id]
  salvarGravacoes(armazem, gravacoes); desenhar()
}
export function levar(id, { quieta = false } = {}) {
  const p = produtoDe(id); if (!p?.available) return false
  mudar(adicionar(dados, id)); if (!quieta) avisar(`${p.name} foi para a sacola`)
  return true
}
function mudar(novo) { dados = novo; salvar(armazem, dados); desenhar() }

function desenhar() {
  const lista = itens(dados, produtos), n = quantidade(dados, produtos)
  for (const b of $$('[data-contagem]')) b.textContent = n
  $('[data-abrir-sacola]')?.setAttribute('aria-label', `Abrir sacola, ${n} ${n === 1 ? 'item' : 'itens'}`)
  $('[data-vazia]').hidden = n > 0; $('[data-pe]').hidden = !n; $('[data-itens]').hidden = !n
  $('[data-itens]').replaceChildren(...lista.map(({ produto: p, n: q }) => criar('li', {},
    criar('img', { src: new URL(p.images[0], raiz), alt: '', style: `--cor:${perfumes.find((x) => x.id === p.id)?.fundo ?? '#ddd'}` }),
    criar('div', {}, criar('strong', {}, p.name), criar('small', {}, gravacoes[p.id] ? `Gravado: ${gravacoes[p.id]}` : p.brand)),
    criar('span', {}, formatar(precoDe(p) * q)),
    criar('div', { class: 'qtd' },
      criar('button', { type: 'button', 'aria-label': `Tirar um ${p.name}`, onclick: () => mudar(definir(dados, p.id, q - 1)) }, '−'),
      criar('span', {}, String(q)),
      criar('button', { type: 'button', 'aria-label': `Mais um ${p.name}`, onclick: () => mudar(adicionar(dados, p.id)) }, '+')),
    criar('button', { type: 'button', 'aria-label': `Remover ${p.name}`, onclick: () => mudar(remover(dados, p.id)) }, 'Tirar'))))
  if (n) { $('[data-total]').textContent = formatar(total(dados, produtos)); $('[data-enviar]').href = linkWhatsApp(mensagem(dados, produtos, gravacoes)) }
}

const caixa = $('.sacola')
$('[data-abrir-sacola]')?.addEventListener('click', () => caixa.showModal())
$('[data-fechar-sacola]')?.addEventListener('click', () => caixa.close())
caixa?.addEventListener('click', (e) => { if (e.target === caixa) caixa.close() })
document.addEventListener('click', (e) => { const b = e.target.closest('[data-levar]'); if (b) levar(b.dataset.levar) })
addEventListener('storage', () => { dados = ler(armazem); gravacoes = lerGravacoes(armazem); desenhar() })
desenhar()

// No toque não existe passar o mouse: a lembrança abre quando a peça chega ao meio da tela.
if (matchMedia('(hover: none)').matches) {
  const olho = new IntersectionObserver((l) => l.forEach((e) => e.target.classList.toggle('perto', e.isIntersecting)), { rootMargin: '-38% 0px -38% 0px' })
  $$('.peca').forEach((p) => olho.observe(p))
}
