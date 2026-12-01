// Menu da página inicial e comportamento do cardápio. Sem isto, tudo continua visível.
import { adicionar, remover, itens, total, quantidade, precoPizza, TAMANHOS, BORDAS, formatar, ler, salvar } from './pedido.mjs'
import { produtos } from './dados.mjs'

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

function menuInicial() {
  const botao = $('.menu-toggle')
  if (!botao) return
  const nav = $('#landing-navigation')
  const [abrirIcone, fecharIcone] = $$('svg', botao)
  const abrir = (aberto) => {
    nav.classList.toggle('is-open', aberto)
    botao.setAttribute('aria-expanded', aberto)
    botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu')
    abrirIcone.style.display = aberto ? 'none' : ''
    fecharIcone.style.display = aberto ? '' : 'none'
  }
  botao.addEventListener('click', () => abrir(!nav.classList.contains('is-open')))
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) abrir(false) })
  addEventListener('keydown', (e) => { if (e.key === 'Escape') abrir(false) })
  abrir(false)
}

function cardapio() {
  const grade = $('.products-grid')
  if (!grade) return
  let armazem
  try { armazem = window.localStorage } catch { /* bloqueado */ }
  let pedido = ler(armazem)
  let aviso = ''
  const mudar = (novo) => { pedido = novo; aviso = ''; salvar(armazem, pedido); desenhar() }

  // Cartões na mesma ordem dos produtos.
  const cartoes = $$('.product-card', grade).map((el, i) => ({ el, produto: produtos[i] }))
  const semResultado = criar('div', { class: 'no-products', hidden: true }, criar('p', {}, 'No encontramos ningún producto que coincida con tu búsqueda.'))
  grade.append(semResultado)
  const busca = $('.search-box input')
  const abas = $$('.category-tab')
  const categorias = ['todos', 'pizza', 'hamburguesa', 'acompañamiento', 'bebida', 'postre']
  let categoria = 'todos'
  const filtrar = () => {
    const termo = busca.value.trim().toLowerCase()
    let visiveis = 0
    for (const { el, produto } of cartoes) {
      const mostra = (categoria === 'todos' || produto.category === categoria) &&
        `${produto.name} ${produto.description}`.toLowerCase().includes(termo)
      el.hidden = !mostra
      el.style.display = mostra ? '' : 'none'
      visiveis += mostra
    }
    semResultado.hidden = visiveis > 0
  }
  abas.forEach((aba, i) => aba.addEventListener('click', () => {
    categoria = categorias[i]
    abas.forEach((a) => a.classList.toggle('active', a === aba))
    filtrar()
  }))
  busca.addEventListener('input', filtrar)

  for (const { el, produto } of cartoes) {
    const seletor = $('.qty-selector', el)
    if (!seletor) continue
    const [menos, mais] = $$('button', seletor)
    const mostrador = $('span', seletor)
    let n = 1
    const ajustar = (valor) => {
      n = Math.max(1, Math.min(produto.stock, valor))
      mostrador.textContent = n
      menos.disabled = n <= 1
      mais.disabled = n >= produto.stock
    }
    menos.addEventListener('click', () => ajustar(n - 1))
    mais.addEventListener('click', () => ajustar(n + 1))
    $('.btn-add-to-cart', el).addEventListener('click', () => {
      if (produto.category === 'pizza') escolherPizza(produto, n)
      else mudar(adicionar(pedido, produto.id, n, produto.stock))
      ajustar(1)
    })
  }

  function escolherPizza(produto, n) {
    let tamanho = 'mediano'
    let borda = 'sin_borde'
    const resumo = criar('strong')
    const fechar = () => fundo.remove()
    const opcoes = (titulo, nomes, atual, preco, escolher) => {
      const botoes = Object.entries(nomes).map(([valor, nome]) => criar('button', { type: 'button', class: 'option-btn', 'data-valor': valor, onclick: () => { escolher(valor); pintar() } },
        criar('div', { class: 'option-title' }, nome), criar('div', { class: 'option-price' }, preco(valor))))
      const secao = criar('div', { class: 'options-section' }, criar('h3', {}, titulo), criar('div', { class: 'options-grid' }, ...botoes))
      secao.marcar = () => botoes.forEach((b) => b.classList.toggle('active', b.dataset.valor === atual()))
      return secao
    }
    const secaoTamanho = opcoes('1. Tamaño de la Pizza', TAMANHOS, () => tamanho, (v) => `${formatar(precoPizza(v, 'sin_borde'))} (Base)`, (v) => { tamanho = v })
    const secaoBorda = opcoes('2. Tipo de Borde', BORDAS, () => borda, (v) => (v === 'queso' ? '+11.000 ₲' : '+0 ₲'), (v) => { borda = v })
    const pintar = () => { secaoTamanho.marcar(); secaoBorda.marcar(); resumo.textContent = formatar(precoPizza(tamanho, borda)) }
    const fundo = criar('div', { class: 'pizza-modal-overlay animate-fade-in', onclick: (e) => { if (e.target === fundo) fechar() } },
      criar('div', { class: 'pizza-modal-card glass', role: 'dialog', 'aria-label': `Personalizá tu ${produto.name}` },
        criar('div', { class: 'pizza-modal-header' }, criar('h2', {}, `Personalizá tu ${produto.name}`), criar('p', {}, 'Seleccioná el tamaño y el tipo de borde para tu pizza.')),
        criar('div', { class: 'pizza-modal-body' }, secaoTamanho, secaoBorda, criar('div', { class: 'pizza-modal-price-summary' }, criar('span', {}, 'Precio Total:'), resumo)),
        criar('div', { class: 'pizza-modal-footer' },
          criar('button', { type: 'button', class: 'btn-cancel', onclick: fechar }, 'Cancelar'),
          criar('button', { type: 'button', class: 'btn-confirm', onclick: () => { fechar(); mudar(adicionar(pedido, `${produto.id}:${tamanho}:${borda}`, n, produto.stock)) } }, 'Agregar al Carrito'))))
    pintar()
    document.body.append(fundo)
  }

  const botaoCarrinho = $('.btn-cart-toggle')
  const barra = criar('div', { class: 'mobile-cart-bar animate-fade-in', onclick: () => abrirCarrinho(true) })
  $('.client-menu-container').append(barra)
  let painel = null
  const abrirCarrinho = (aberto) => {
    if (!aberto) { painel?.remove(); painel = null }
    else if (!painel) {
      painel = criar('div', { class: 'cart-sidebar-overlay', onclick: (e) => { if (e.target === painel) abrirCarrinho(false) } })
      document.body.append(painel)
    }
    desenhar()
  }
  botaoCarrinho.addEventListener('click', () => abrirCarrinho(true))
  addEventListener('keydown', (e) => { if (e.key === 'Escape') { abrirCarrinho(false); $('.pizza-modal-overlay')?.remove() } })

  const chamar = $('.btn-call-mozo')
  chamar.addEventListener('click', () => {
    const chamando = chamar.classList.toggle('calling')
    chamar.classList.toggle('active-pulse-border', chamando)
    $('span', chamar).textContent = chamando ? 'Mozo en camino... (demostración)' : 'Llamar Mozo'
  })

  function desenhar() {
    const n = quantidade(pedido, produtos)
    const valor = formatar(total(pedido, produtos))
    $('.cart-badge', botaoCarrinho)?.remove()
    if (n) botaoCarrinho.append(criar('span', { class: 'cart-badge' }, String(n)))
    barra.style.display = n && !painel ? '' : 'none'
    barra.replaceChildren(criar('div', { class: 'mobile-cart-info' }, criar('span', {}, `Ver mi carrito (${n} ${n === 1 ? 'item' : 'items'})`)), criar('strong', { class: 'mobile-cart-total' }, valor))
    if (!painel) return
    const linhas = itens(pedido, produtos).map(({ chave, produto, n: q }) => criar('div', { class: 'cart-item-card' },
      criar('img', { class: 'cart-item-img', src: produto.image, alt: produto.name }),
      criar('div', { class: 'cart-item-details' }, criar('h3', {}, produto.name), criar('span', { class: 'cart-item-price' }, formatar(produto.price)),
        criar('div', { class: 'cart-item-actions' },
          criar('div', { class: 'qty-selector mini' },
            criar('button', { type: 'button', 'aria-label': 'Quitar uno', onclick: () => mudar(remover(pedido, chave)) }, '−'),
            criar('span', {}, String(q)),
            criar('button', { type: 'button', 'aria-label': 'Agregar uno', disabled: q >= produto.stock, onclick: () => mudar(adicionar(pedido, chave, 1, produto.stock)) }, '+')),
          criar('button', { type: 'button', class: 'btn-delete-item', 'aria-label': 'Eliminar', onclick: () => mudar(remover(pedido, chave, Infinity)) }, '✕'))),
      criar('div', { class: 'cart-item-subtotal' }, formatar(produto.price * q))))
    const vazio = criar('div', { class: 'empty-cart-state' }, criar('h3', {}, 'Tu carrito está vacío'), criar('p', {}, 'Volvé al menú y elegí tus favoritos.'))
    const rodape = linhas.length ? criar('div', { class: 'cart-footer-summary' }, criar('div', { class: 'cart-divider-line' }),
      criar('div', { class: 'cart-total-row-display' }, criar('span', {}, 'Total Estimado:'), criar('strong', {}, valor)),
      criar('button', { type: 'button', class: 'btn-send-order', onclick: () => { aviso = 'Demonstração: nada foi enviado.'; desenhar() } }, criar('span', {}, 'Llamar al mozo para confirmar')),
      criar('p', { class: 'cart-disclaimer', role: 'status' }, aviso || 'Al confirmar, un mozo vendrá a verificar tu pedido en la mesa.')) : ''
    painel.replaceChildren(criar('div', { class: 'cart-sidebar animate-slide-in' },
      criar('div', { class: 'cart-sidebar-header' }, criar('div', { class: 'cart-sidebar-title' }, criar('h2', {}, 'Mi Carrito')),
        criar('button', { type: 'button', class: 'btn-close-cart', 'aria-label': 'Cerrar', onclick: () => abrirCarrinho(false) }, '✕')),
      criar('div', { class: 'cart-items-list' }, ...(linhas.length ? linhas : [vazio])),
      rodape))
  }
  desenhar()
}

menuInicial()
cardapio()
