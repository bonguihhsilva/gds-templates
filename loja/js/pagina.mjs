// Menu, carrinho, galeria e filtros sobre o HTML pronto. Sem isto, a vitrine continua visível.
import { adicionar, definir, remover, itens, quantidade, total, mensagem, precoDe, formatar, linkWhatsApp, ler, salvar } from './carrinho.mjs'
import { FAIXAS, filtrar, linhasDa } from './catalogo.mjs'
import { produtos, categorias } from './dados.mjs'

const $ = (s, base = document) => base.querySelector(s)
const $$ = (s, base = document) => [...base.querySelectorAll(s)]
const criar = (marca, atributos = {}, ...filhos) => {
  const el = document.createElement(marca)
  for (const [nome, valor] of Object.entries(atributos)) {
    if (nome.startsWith('on')) el.addEventListener(nome.slice(2), valor)
    else if (valor !== false && valor != null) el.setAttribute(nome, valor === true ? '' : valor)
  }
  el.append(...filhos)
  return el
}
const raiz = new URL('../', import.meta.url)

function menu() {
  const botao = $('header button[aria-controls], header button[aria-expanded]')
  if (!botao) return
  const topo = $('header')
  const aberto = criar('nav', { class: 'flex flex-col border-t border-slate-light/70 px-4 py-2 lg:hidden', 'aria-label': 'Categorias' },
    ...$$('header nav a').map((a) => criar('a', { href: a.getAttribute('href'), class: 'border-b border-slate-light/40 py-3 text-sm text-graphite/80 last:border-none' }, a.textContent)))
  const icone = botao.innerHTML
  const abrir = (sim) => {
    if (sim) topo.append(aberto)
    else aberto.remove()
    botao.setAttribute('aria-expanded', sim)
    botao.setAttribute('aria-label', sim ? 'Fechar menu' : 'Abrir menu')
    botao.innerHTML = sim ? '<span aria-hidden="true">✕</span>' : icone
  }
  botao.addEventListener('click', () => abrir(!aberto.isConnected))
  addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false) })
}

// Painel lateral com fundo escuro; devolve a função que fecha.
function gaveta({ lado, titulo, largura, corpo, aoFechar }) {
  const fundo = criar('div', { class: 'fixed inset-0 z-50 bg-graphite/40 backdrop-blur-[2px]' })
  const fechar = () => { fundo.remove(); painel.remove(); removeEventListener('keydown', tecla); aoFechar?.() }
  const tecla = (e) => { if (e.key === 'Escape') fechar() }
  const painel = criar('div', { class: `fixed inset-y-0 ${lado} z-50 flex h-full w-full ${largura} flex-col bg-ivory shadow-2xl`, role: 'dialog', 'aria-label': titulo },
    criar('div', { class: 'flex items-center justify-between border-b border-slate-light px-6 py-5' },
      criar('h2', { class: 'font-display text-xl' }, titulo),
      criar('button', { type: 'button', class: 'flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-ivory-deep', 'aria-label': `Fechar ${titulo.toLowerCase()}`, onclick: () => fechar() }, '✕')),
    ...corpo)
  fundo.addEventListener('click', fechar)
  addEventListener('keydown', tecla)
  document.body.append(fundo, painel)
  return fechar
}

function carrinho() {
  const botao = $('header button[aria-label^="Abrir carrinho"]')
  let armazem
  try { armazem = window.localStorage } catch { /* bloqueado */ }
  let dados = ler(armazem)
  let corpo = null
  const mudar = (novo) => { dados = novo; salvar(armazem, dados); desenhar() }

  function conteudo() {
    const lista = itens(dados, produtos)
    if (!lista.length) {
      return [criar('div', { class: 'flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center' },
        criar('p', { class: 'font-display text-lg' }, 'Seu carrinho está vazio'),
        criar('p', { class: 'mt-1 text-sm text-slate' }, 'Explore o catálogo e monte seu pedido antes de enviar pelo WhatsApp.'),
        criar('a', { class: 'mt-2 text-sm font-medium text-gold-deep underline underline-offset-4', href: new URL('catalogo/', raiz).href }, 'Ver catálogo'))]
    }
    const passo = 'flex h-7 w-7 items-center justify-center text-slate transition-colors hover:text-graphite'
    return [
      criar('ul', { class: 'flex-1 overflow-y-auto px-6 py-4' }, ...lista.map(({ produto: p, n }) => criar('li', { class: 'flex gap-4 border-b border-slate-light/60 py-4 first:pt-0 last:border-none' },
        criar('div', { class: 'relative h-20 w-16 shrink-0 overflow-hidden rounded-sm bg-ivory-deep' }, criar('img', { src: new URL(p.images[0], new URL('../', import.meta.url)), alt: `${p.brand} ${p.name}`, class: 'object-cover', style: 'width:100%;height:100%' })),
        criar('div', { class: 'flex flex-1 flex-col gap-1' },
          criar('div', { class: 'flex items-start justify-between gap-2' },
            criar('div', {}, criar('p', { class: 'text-xs uppercase tracking-wide text-slate' }, p.brand), criar('p', { class: 'text-sm font-medium leading-tight' }, p.name)),
            criar('button', { type: 'button', class: 'text-slate transition-colors hover:text-gold-deep', 'aria-label': `Remover ${p.name} do carrinho`, onclick: () => mudar(remover(dados, p.id)) }, '✕')),
          criar('div', { class: 'mt-auto flex items-center justify-between' },
            criar('div', { class: 'flex items-center gap-2 rounded-full border border-slate-light px-1' },
              criar('button', { type: 'button', class: passo, 'aria-label': `Diminuir quantidade de ${p.name}`, onclick: () => mudar(definir(dados, p.id, n - 1)) }, '−'),
              criar('span', { class: 'w-4 text-center text-sm tabular-nums' }, String(n)),
              criar('button', { type: 'button', class: passo, 'aria-label': `Aumentar quantidade de ${p.name}`, onclick: () => mudar(adicionar(dados, p.id)) }, '+')),
            criar('p', { class: 'text-sm font-medium tabular-nums' }, formatar(precoDe(p) * n))))))),
      criar('div', { class: 'border-t border-slate-light px-6 py-5' },
        criar('div', { class: 'mb-4 flex items-center justify-between' }, criar('span', { class: 'text-sm text-slate' }, 'Total'), criar('span', { class: 'font-display text-xl tabular-nums', 'data-total': true }, formatar(total(dados, produtos)))),
        criar('a', { href: linkWhatsApp(mensagem(dados, produtos)), target: '_blank', rel: 'noopener', 'data-enviar': true, class: 'flex w-full items-center justify-center rounded-sm bg-graphite px-6 py-4 text-sm font-medium tracking-wide text-gold-on-dark transition-colors duration-150 hover:bg-graphite/90' }, 'Enviar pedido pelo WhatsApp'),
        criar('p', { class: 'mt-3 text-center text-xs text-slate' }, 'Você finaliza a compra direto com a loja, sem pagamento pelo site.')),
    ]
  }

  function desenhar() {
    const n = quantidade(dados, produtos)
    if (botao) {
      $('span[data-contador]', botao)?.remove()
      if (n) botao.append(criar('span', { 'data-contador': true, class: 'absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-graphite text-[10px] font-medium text-gold-on-dark' }, String(n)))
      botao.setAttribute('aria-label', `Abrir carrinho${n ? `, ${n} itens` : ''}`)
    }
    corpo?.replaceChildren(...conteudo())
  }

  botao?.addEventListener('click', () => {
    if (corpo) return
    corpo = criar('div', { class: 'flex flex-1 flex-col', style: 'min-height:0' })
    gaveta({ lado: 'right-0', titulo: 'Seu carrinho', largura: 'max-w-md', corpo: [corpo], aoFechar: () => { corpo = null } })
    desenhar()
  })

  for (const acrescentar of $$('button[data-produto]:not(:disabled)')) {
    const original = acrescentar.innerHTML
    acrescentar.addEventListener('click', () => {
      mudar(adicionar(dados, acrescentar.dataset.produto))
      acrescentar.textContent = 'Adicionado'
      setTimeout(() => { acrescentar.innerHTML = original }, 1600)
    })
  }
  desenhar()
}

function galeria() {
  const miniaturas = $$('button[aria-label^="Ver imagem"]')
  if (!miniaturas.length) return
  const principal = miniaturas[0].parentElement.previousElementSibling.querySelector('img')
  miniaturas.forEach((m) => m.addEventListener('click', () => {
    principal.src = $('img', m).src
    for (const outra of miniaturas) {
      const ativa = outra === m
      outra.classList.toggle('opacity-100', ativa)
      outra.classList.toggle('ring-1', ativa)
      outra.classList.toggle('ring-graphite', ativa)
      outra.classList.toggle('opacity-60', !ativa)
    }
  }))
}

function catalogo() {
  const lateral = $('main aside')
  if (!lateral) return
  const filtros = lateral.firstElementChild
  const titulo = $('main h1')
  const coluna = lateral.nextElementSibling
  const contagem = $(':scope > p', coluna)
  const grade = $(':scope > div', coluna)
  const cartoes = new Map($$(':scope > a', grade).map((a) => [a.getAttribute('href').split('/').filter((s) => s && s !== '..').pop(), a]))
  const [blocoCategoria, blocoPreco, blocoMarca, blocoLinha] = filtros.children
  const botoesCategoria = $$('button', blocoCategoria)
  const botoesPreco = $$('button', blocoPreco)
  const marcas = $$('input', blocoMarca)
  const linhas = $$('input', blocoLinha)
  const disponiveis = $(':scope > label input', filtros)
  const rotulo = (input) => input.parentElement.textContent.trim()
  const pedida = new URL(location.href).searchParams.get('categoria')
  const criterios = { categoria: categorias.some((c) => c.slug === pedida) ? pedida : null, faixa: null }

  const limpar = criar('button', { type: 'button', class: 'self-start text-xs font-medium text-gold-deep underline underline-offset-4', hidden: true, onclick: () => zerar() })
  filtros.append(limpar)
  const vazio = criar('div', { class: 'flex flex-col items-center gap-3 py-24 text-center', hidden: true },
    criar('p', { class: 'font-display text-xl' }, 'Nenhum produto com esses filtros'),
    criar('button', { type: 'button', class: 'mt-2 text-sm font-medium text-gold-deep underline underline-offset-4', onclick: () => zerar() }, 'Limpar filtros'))
  coluna.append(vazio)
  const abrirFiltros = $$('main button').find((b) => !lateral.contains(b) && b.textContent.trim().startsWith('Filtros'))

  const pintar = (botao, ativo, ligado, desligado) => {
    botao.classList.remove(...ligado.split(' '), ...desligado.split(' '))
    botao.classList.add(...(ativo ? ligado : desligado).split(' '))
    botao.setAttribute('aria-pressed', ativo)
  }
  function aplicar() {
    const visiveisNaLinha = linhasDa(produtos, criterios.categoria)
    for (const l of linhas) {
      const mostra = visiveisNaLinha.includes(rotulo(l))
      l.parentElement.style.display = mostra ? '' : 'none'
      if (!mostra) l.checked = false
    }
    const escolha = {
      ...criterios,
      marcas: marcas.filter((m) => m.checked).map(rotulo),
      linhas: linhas.filter((l) => l.checked).map(rotulo),
      disponiveis: disponiveis.checked,
    }
    const slugs = new Set(filtrar(produtos, escolha).map((p) => p.slug))
    for (const [slug, cartao] of cartoes) cartao.style.display = slugs.has(slug) ? '' : 'none'
    contagem.textContent = `${slugs.size} ${slugs.size === 1 ? 'produto' : 'produtos'}`
    titulo.textContent = categorias.find((c) => c.slug === escolha.categoria)?.label ?? 'Todos os produtos'
    vazio.hidden = slugs.size > 0
    vazio.style.display = slugs.size > 0 ? 'none' : ''
    botoesCategoria.forEach((b, i) => pintar(b, (i === 0 ? null : categorias[i - 1].slug) === escolha.categoria, 'bg-graphite text-gold-on-dark', 'text-graphite/80 hover:bg-ivory-deep'))
    botoesPreco.forEach((b, i) => pintar(b, FAIXAS[i].rotulo === escolha.faixa, 'border-graphite bg-graphite text-gold-on-dark', 'border-slate-light text-graphite/80 hover:border-graphite'))
    const ativos = (escolha.categoria ? 1 : 0) + escolha.marcas.length + escolha.linhas.length + (escolha.faixa ? 1 : 0) + (escolha.disponiveis ? 1 : 0)
    limpar.hidden = !ativos
    limpar.textContent = `Limpar filtros (${ativos})`
  }
  function zerar() {
    Object.assign(criterios, { categoria: null, faixa: null })
    for (const caixa of [...marcas, ...linhas, disponiveis]) caixa.checked = false
    aplicar()
  }
  botoesCategoria.forEach((b, i) => b.addEventListener('click', () => { criterios.categoria = i === 0 ? null : categorias[i - 1].slug; aplicar() }))
  botoesPreco.forEach((b, i) => b.addEventListener('click', () => { criterios.faixa = criterios.faixa === FAIXAS[i].rotulo ? null : FAIXAS[i].rotulo; aplicar() }))
  for (const caixa of [...marcas, ...linhas, disponiveis]) caixa.addEventListener('change', aplicar)
  // No celular, o mesmo bloco de filtros vai para um painel e volta ao fechar.
  abrirFiltros?.addEventListener('click', () => {
    const corpo = criar('div', { class: 'flex-1 overflow-y-auto px-5 py-6' }, filtros)
    gaveta({ lado: 'left-0', titulo: 'Filtros', largura: 'max-w-xs', corpo: [corpo], aoFechar: () => lateral.append(filtros) })
  })
  aplicar()
}

menu()
carrinho()
galeria()
catalogo()
