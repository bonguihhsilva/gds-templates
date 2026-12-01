// Liga menu, animação de entrada, filtros e reserva sobre o HTML pronto. Sem isto, tudo continua visível.
import { filtrar, mensagemReserva, linkWhatsApp, formatarPreco, formatarParcela, consulta } from './catalogo.mjs'
import { pacotes, filtros } from './dados.mjs'

const $ = (s, base = document) => base.querySelector(s)
const $$ = (s, base = document) => [...base.querySelectorAll(s)]

function menu() {
  const topo = $('header')
  const botao = $('button[aria-controls="menu-mobile"]', topo)
  const painel = $('#menu-mobile')
  const abrir = (aberto) => {
    topo.dataset.open = aberto
    painel.hidden = !aberto
    botao.setAttribute('aria-expanded', aberto)
    botao.lastElementChild.textContent = aberto ? 'Fechar' : 'Menu'
  }
  botao.addEventListener('click', () => abrir(painel.hidden))
  painel.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false) })
  addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false) })
  const rolou = () => { topo.dataset.scrolled = scrollY > 8 }
  addEventListener('scroll', rolou, { passive: true })
  rolou()
}

function entradas() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return
  const observador = new IntersectionObserver((itens) => {
    for (const item of itens) if (item.isIntersecting) { item.target.classList.add('is-visible'); observador.unobserve(item.target) }
  }, { rootMargin: '0px 0px -8% 0px' })
  for (const el of $$('[style*="--i:"]')) { el.classList.add('reveal-armed'); observador.observe(el) }
}

function catalogo() {
  const nav = $('nav[aria-label="Filtrar pacotes"]')
  if (!nav) return
  const bloco = nav.parentElement.parentElement
  const contagem = $('p[aria-live]', bloco)
  const grade = $(':scope > ul', bloco)
  const cartoes = new Map($$(':scope > li', grade).map((li) => [$('a', li).getAttribute('href').split('/').filter((s) => s && s !== '..' && s !== '.').pop(), li]))
  const vazio = Object.assign(document.createElement('p'), { textContent: 'Nenhum pacote nesse filtro por enquanto.', hidden: true })
  grade.after(vazio)
  const ler = (url) => {
    const q = new URL(url).searchParams
    const tipo = filtros.some((f) => f.value === q.get('tipo')) ? q.get('tipo') : 'todos'
    return { tipo, ordem: q.get('ordem') === 'preco' ? 'preco' : 'saida' }
  }
  const endereco = (criterios) => `${location.pathname}${consulta(criterios)}`
  const botoesTipo = $$('a', nav)
  const botoesOrdem = $$('a', nav.parentElement).filter((a) => !nav.contains(a))
  const marcar = (a, sim) => (sim ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))
  let atual = ler(location.href)
  const aplicar = () => {
    const lista = filtrar(pacotes, atual)
    for (const li of cartoes.values()) li.hidden = true
    for (const p of lista) { const li = cartoes.get(p.slug); li.hidden = false; li.classList.add('is-visible'); grade.append(li) }
    const rotulo = filtros.find((f) => f.value === atual.tipo).label
    contagem.textContent = `${lista.length} ${lista.length === 1 ? 'pacote' : 'pacotes'}${atual.tipo === 'todos' ? '' : ` em ${rotulo.toLowerCase()}`}`
    vazio.hidden = lista.length > 0
    botoesTipo.forEach((a, i) => { marcar(a, filtros[i].value === atual.tipo); a.href = endereco({ tipo: filtros[i].value, ordem: atual.ordem }) })
    botoesOrdem.forEach((a, i) => { const ordem = ['saida', 'preco'][i]; marcar(a, ordem === atual.ordem); a.href = endereco({ tipo: atual.tipo, ordem }) })
  }
  for (const a of [...botoesTipo, ...botoesOrdem]) a.addEventListener('click', (e) => {
    e.preventDefault()
    atual = ler(a.href)
    history.replaceState(null, '', a.href)
    aplicar()
  })
  aplicar()
}

function reserva() {
  const painel = $('#reservar[data-titulo]')
  if (!painel) return
  const pacote = pacotes.find((p) => p.title === painel.dataset.titulo)
  const datas = $$('input[name="saida"]', painel)
  if (!pacote || !datas.length) return
  const menos = $('button[aria-label="Remover viajante"]', painel)
  const mais = $('button[aria-label="Adicionar viajante"]', painel)
  const quantos = $('output', painel)
  const total = $('strong.price', painel)
  const parcelas = $('small', painel)
  const link = $('a[href*="wa.me"]', painel)
  const grupo = Object.assign(document.createElement('p'), { textContent: 'Para grupos, podemos ter condições especiais. Pergunte na conversa.' })
  grupo.className = painel.lastElementChild.className
  let viajantes = Number(quantos.textContent) || 2
  const atualizar = () => {
    const data = datas.find((d) => d.checked)?.value
    const preco = pacote.departures.find((d) => d.date === data)?.pricePerPerson ?? 0
    quantos.textContent = viajantes
    menos.disabled = viajantes <= 1
    mais.disabled = viajantes >= 10
    total.textContent = formatarPreco(preco * viajantes)
    parcelas.textContent = `ou ${pacote.maxInstallments}x de ${formatarParcela((preco * viajantes) / pacote.maxInstallments)} sem juros`
    link.href = linkWhatsApp(mensagemReserva(pacote, { data, viajantes }))
    if (viajantes > 4) painel.append(grupo)
    else grupo.remove()
  }
  menos.addEventListener('click', () => { viajantes = Math.max(1, viajantes - 1); atualizar() })
  mais.addEventListener('click', () => { viajantes = Math.min(10, viajantes + 1); atualizar() })
  datas.forEach((d) => d.addEventListener('change', atualizar))
  atualizar()
}

menu()
entradas()
catalogo()
reserva()
