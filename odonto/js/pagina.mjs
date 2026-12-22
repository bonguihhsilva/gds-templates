// Comportamento da página. Sem dependências: springs, scroll e parallax feitos à mão.
import { atendimentos, etapas } from './dados.mjs'
import { adicionar, remover, itens, tempo, quantidade, formatarTempo, linkWhatsApp, ler, salvar, MAXIMO } from './consulta.mjs'

const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const faixa = (v, a, b) => clamp((v - a) / (b - a))
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches
const EASE = 'cubic-bezier(.22,1,.36,1)'

// Spring física convertida em easing linear() do CSS. Devolve { easing, duration }.
function spring({ stiffness = 100, damping = 10, mass = 1 } = {}) {
  const dt = 1 / 120
  let x = 0, v = 0, t = 0
  const pontos = [0]
  while (t < 4) {
    const a = (-stiffness * (x - 1) - damping * v) / mass
    v += a * dt; x += v * dt; t += dt
    pontos.push(x)
    if (t > .3 && Math.abs(x - 1) < .001 && Math.abs(v) < .01) break
  }
  const passo = Math.max(1, Math.floor(pontos.length / 60))
  const amostra = pontos.filter((_, i) => i % passo === 0)
  amostra.push(1)
  return { easing: `linear(${amostra.map((p) => +p.toFixed(4)).join(',')})`, duration: Math.round(t * 1000) }
}
const animar = (el, quadros, opcoes) => (reduz ? null : el.animate(quadros, { fill: 'both', ...opcoes }))

// Mola para suavizar valores contínuos (mouse, scroll) dentro do rAF.
class Mola {
  constructor(valor = 0, { stiffness = 100, damping = 20, mass = 1 } = {}) { Object.assign(this, { valor, alvo: valor, vel: 0, stiffness, damping, mass }) }
  // Subpassos de no máximo 4ms: com dt grande (aba lenta, 20fps) o Euler explícito diverge.
  passo(dt) {
    const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n
    for (let k = 0; k < n; k++) {
      const a = (-this.stiffness * (this.valor - this.alvo) - this.damping * this.vel) / this.mass
      this.vel += a * h; this.valor += this.vel * h
    }
    return this.valor
  }
}

// ------------------------------------------------------------ PROFUNDIDADE Z
// Um único número por ingrediente define blur, sombra, camada e força do parallax.
function aplicarZ(g, i) {
  const z = parseFloat(getComputedStyle(g).getPropertyValue('--z')) || .5
  const blur = z > 1 ? Math.min(7, (z - 1) * 18) : z < .3 ? 1.6 : 0
  const sombra = Math.round(10 + z * 26)
  g.style.zIndex = z > 1 ? 20 : z < .5 ? 2 : 6
  g.style.filter = `blur(${blur}px) drop-shadow(0 ${sombra}px ${sombra}px rgba(10,40,60,${(.18 + z * .12).toFixed(2)}))`
  g.style.setProperty('--dur', `${(4 + (i % 4) * .6).toFixed(1)}s`)
  g.style.setProperty('--atraso', `${(-i * .7).toFixed(1)}s`)
  g.z = z
  return g
}

// -------------------------------------------------------- MINHA CONSULTA
let consulta = ler(localStorage)
const agenda = $('#agenda'), agendaBotao = $('.agenda-botao')
function renderAgenda() {
  const lista = itens(consulta, atendimentos)
  $('.agenda-conta').textContent = quantidade(consulta, atendimentos)
  $('.agenda-total').textContent = formatarTempo(tempo(consulta, atendimentos))
  $('.agenda-vazia').hidden = lista.length > 0
  $('[data-whatsapp]').href = linkWhatsApp(consulta, atendimentos)
  $('.agenda-itens').replaceChildren(...lista.map(({ atendimento, n }) => {
    const li = document.createElement('li')
    const nome = document.createElement('span')
    nome.textContent = `${n}× ${atendimento.nome}`
    const botao = (texto, rotulo, nova) => {
      const b = Object.assign(document.createElement('button'), { type: 'button', textContent: texto })
      b.setAttribute('aria-label', `${rotulo} ${atendimento.nome}`)
      b.addEventListener('click', () => mudar(nova()))
      return b
    }
    li.append(nome, botao('−', 'Tirar um:', () => remover(consulta, atendimento.id)), botao('+', 'Mais um:', () => adicionar(consulta, atendimento.id)))
    return li
  }))
}
function mudar(nova) { consulta = nova; salvar(localStorage, consulta); renderAgenda() }
let avisoTempo
window.addEventListener('sorriso:add', (e) => {
  const { id, n = 1 } = e.detail
  const atendimento = atendimentos.find((a) => a.id === id)
  if (!atendimento) return
  mudar(adicionar(consulta, id, n))
  const aviso = $('.aviso-add')
  aviso.textContent = `${atendimento.nome} entrou na sua consulta`
  aviso.classList.add('is-visivel')
  clearTimeout(avisoTempo)
  avisoTempo = setTimeout(() => aviso.classList.remove('is-visivel'), 2200)
  animar(agendaBotao, [{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], { duration: 450, easing: EASE, fill: 'none' })
})
const incluir = (id, n = 1) => window.dispatchEvent(new CustomEvent('sorriso:add', { detail: { id, n } }))
$$('[data-add]').forEach((b) => b.addEventListener('click', () => incluir(b.dataset.add)))
function abrirAgenda(abrir) {
  agenda.hidden = !abrir
  agendaBotao.setAttribute('aria-expanded', abrir)
  if (abrir) $('[data-fechar-agenda]').focus()
  else agendaBotao.focus()
}
agendaBotao.addEventListener('click', () => abrirAgenda(agenda.hidden))
$('[data-abrir-agenda]').addEventListener('click', () => abrirAgenda(true))
$('[data-fechar-agenda]').addEventListener('click', () => abrirAgenda(false))
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !agenda.hidden) abrirAgenda(false) })
renderAgenda()

// ------------------------------------------------------------ WIPE DE COR
// Nova camada com clip-path circular crescendo do canto inferior esquerdo.
function wipe(fundo, secao, cor, aoTerminar) {
  const camada = document.createElement('span')
  camada.style.background = `var(--${cor})`
  fundo.append(camada)
  const fim = () => { secao.style.setProperty('--cor', `var(--${cor})`); $$('span', fundo).slice(0, -1).forEach((s) => s.remove()); aoTerminar?.() }
  const a = animar(camada, [{ clipPath: 'circle(0% at 0% 100%)' }, { clipPath: 'circle(150% at 0% 100%)' }], { duration: 1050, easing: 'cubic-bezier(.55,0,.2,1)' })
  a ? a.finished.then(fim) : fim()
}

// ------------------------------------------------------------------ HERO
const hero = $('#topo')
const slides = $$('.slide', hero)
const mouse = { x: new Mola(0, { stiffness: 60, damping: 18 }), y: new Mola(0, { stiffness: 60, damping: 18 }) }
let atual = 0, emCima = false, visivel = true, relogio

slides.forEach((slide) => {
  const palavra = $('.palavra', slide)
  palavra.innerHTML = [...palavra.textContent].map((l) => `<span><i>${l}</i></span>`).join('')
  const img = $('.produto', slide)
  const flutua = document.createElement('div')
  flutua.className = 'produto-flutua'
  img.replaceWith(flutua); flutua.append(img)
  $$('.g', slide).forEach(aplicarZ)
})

// Palavra gigante: mede a 100 px e escala para 84% da largura do hero.
function ajustarPalavras() {
  const medida = document.createElement('span')
  medida.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font-size:100px'
  slides.forEach((slide) => {
    const p = $('.palavra', slide)
    medida.className = 'palavra'
    medida.textContent = p.textContent
    medida.style.translate = 'none'
    hero.append(medida)
    const largura = medida.getBoundingClientRect().width
    const tamanho = Math.min((hero.clientWidth * .84 / largura) * 100, hero.clientHeight * .66)
    p.style.fontSize = `${tamanho}px`
    medida.remove()
  })
}
ajustarPalavras()
document.fonts?.ready.then(ajustarPalavras)
addEventListener('resize', ajustarPalavras)

function entrar(slide, dir) {
  const molaProd = spring({ stiffness: 90, damping: 14 })
  $$('.palavra i', slide).forEach((l, i) => animar(l, [{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 900, delay: 80 + i * 50, easing: EASE }))
  animar($('.produto', slide), [
    { transform: `scale(.3) rotate(${-75 * dir}deg)`, filter: 'blur(14px)', opacity: 0 },
    { transform: 'scale(1) rotate(0deg)', filter: 'blur(0)', opacity: 1 },
  ], { ...molaProd, delay: 120 })
  const palco = $('.palco', slide)
  $$('.g', slide).forEach((g) => {
    const x = parseFloat(g.style.getPropertyValue('--x')), y = parseFloat(g.style.getPropertyValue('--y'))
    const dx = -palco.clientWidth * x / 100, dy = -palco.clientHeight * y / 100
    animar($('.g-in', g), [
      { transform: `translate(${dx}px, ${dy}px) scale(0) rotate(${-90 * dir}deg)`, opacity: 0 },
      { transform: 'translate(0,0) scale(1) rotate(0)', opacity: 1 },
    ], { ...spring({ stiffness: 70, damping: 13, mass: 1 + g.z * .6 }), delay: 260 })
  })
  $$('.slide-info > *', slide).forEach((el, i) => animar(el, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 250 + i * 70, easing: EASE }))
}
function sair(slide, dir) {
  const anims = [
    animar($('.produto', slide), [{ transform: 'scale(1) rotate(0)', opacity: 1 }, { transform: `scale(.4) rotate(${75 * dir}deg)`, filter: 'blur(10px)', opacity: 0 }], { duration: 500, easing: 'cubic-bezier(.55,0,.2,1)' }),
    ...$$('.palavra i', slide).map((l, i) => animar(l, [{ transform: 'translateY(0)' }, { transform: 'translateY(-105%)' }], { duration: 450, delay: i * 30, easing: 'cubic-bezier(.55,0,.2,1)' })),
    ...$$('.g-in', slide).map((g) => animar(g, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.4)' }], { duration: 350 })),
    ...$$('.slide-info > *', slide).map((el) => animar(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 300 })),
  ].filter(Boolean)
  Promise.all(anims.map((a) => a.finished)).then(() => slide.classList.remove('is-ativo'))
  if (!anims.length) slide.classList.remove('is-ativo')
}
function irPara(n, dir = 1) {
  const proximo = (n + slides.length) % slides.length
  if (proximo === atual) return
  sair(slides[atual], dir)
  atual = proximo
  const slide = slides[atual]
  slide.classList.add('is-ativo')
  wipe($('.hero-fundo', hero), hero, slide.dataset.cor)
  entrar(slide, dir)
  $('.contador span', hero).textContent = String(atual + 1).padStart(2, '0')
  agendar()
}
function agendar() {
  clearTimeout(relogio)
  if (!emCima && visivel && !reduz) relogio = setTimeout(() => irPara(atual + 1, 1), 6000)
}
$$('[data-hero]', hero).forEach((b) => b.addEventListener('click', () => { const d = +b.dataset.hero; irPara(atual + d, d) }))
hero.addEventListener('pointerenter', () => { emCima = true; clearTimeout(relogio) })
hero.addEventListener('pointerleave', () => { emCima = false; mouse.x.alvo = 0; mouse.y.alvo = 0; agendar() })
hero.addEventListener('pointermove', (e) => {
  const r = hero.getBoundingClientRect()
  mouse.x.alvo = (e.clientX - r.left) / r.width - .5
  mouse.y.alvo = (e.clientY - r.top) / r.height - .5
})
new IntersectionObserver(([e]) => { visivel = e.isIntersecting; agendar() }, { threshold: .3 }).observe(hero)
entrar(slides[0], 1)

// Nav: a pílula colorida desliza até o item.
const nav = $('.nav'), pilula = $('.nav-pilula')
let secaoAtiva = null
function moverPilula(link) {
  if (!link) { pilula.style.opacity = 0; $$('a', nav).forEach((a) => a.classList.remove('is-ativo')); return }
  pilula.style.opacity = 1
  pilula.style.width = `${link.offsetWidth}px`
  pilula.style.transform = `translateX(${link.offsetLeft - 5}px)`
  $$('a', nav).forEach((a) => a.classList.toggle('is-ativo', a === link))
}
$$('a', nav).forEach((a) => { a.addEventListener('pointerenter', () => moverPilula(a)); a.addEventListener('focus', () => moverPilula(a)) })
nav.addEventListener('pointerleave', () => moverPilula(secaoAtiva))
const obsSecoes = new IntersectionObserver((entradas) => {
  entradas.forEach((e) => { if (e.isIntersecting) secaoAtiva = $(`a[href="#${e.target.id}"]`, nav) })
}, { rootMargin: '-45% 0px -50% 0px' })
$$('a', nav).forEach((a) => { const s = $(a.getAttribute('href')); if (s) obsSecoes.observe(s) })

// ---------------------------------------------------------------- IDADES
const escovas = $$('.escova')
let escovaAtual = 'primeira-escova', qtd = 1
const minutosDe = (id) => atendimentos.find((a) => a.id === id).minutos
function mostrarQtd() {
  $('.qtd output').textContent = qtd
  $('[data-ticket-tempo]').textContent = formatarTempo(minutosDe(escovaAtual) * qtd)
}
function escolherEscova(botao) {
  const id = botao.dataset.escova
  if (id === escovaAtual) return
  escovas.forEach((c) => { const sim = c === botao; c.classList.toggle('is-ativo', sim); c.setAttribute('aria-checked', sim) })
  escovaAtual = id; qtd = 1
  mostrarQtd()
  $$('[data-ticket]').forEach((el) => (el.hidden = el.dataset.ticket !== id))
  animar($(`[data-ticket="${id}"]`), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: EASE, fill: 'none' })
}
escovas.forEach((c) => c.addEventListener('click', () => escolherEscova(c)))
$$('[data-qtd]').forEach((b) => b.addEventListener('click', () => { qtd = clamp(qtd + +b.dataset.qtd, 1, MAXIMO); mostrarQtd() }))
$('[data-add-ticket]').addEventListener('click', () => incluir(escovaAtual, qtd))

// Entrada única quando o elemento aparece.
function aoAparecer(el, fn, threshold = .25) {
  if (reduz) return
  const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { fn(); obs.disconnect() } }, { threshold })
  obs.observe(el)
}
const escovaImgs = $$('.escova img')
escovaImgs.forEach((img) => (img.style.opacity = reduz ? '' : 0))
aoAparecer($('.escovas'), () => escovaImgs.forEach((img, i) => {
  img.style.opacity = ''
  animar(img, [{ transform: 'translateY(120px) rotate(12deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...spring({ stiffness: 80, damping: 12 }), delay: i * 120, fill: 'none' })
}))

// ----------------------------------------------------------- TRATAMENTOS
const objetos = $$('.tratamento img')
if (!reduz) objetos.forEach((img) => (img.style.opacity = 0))
aoAparecer($('.tratamentos-lista'), () => objetos.forEach((img, i) => {
  img.style.opacity = ''
  animar(img, [{ transform: 'translateY(-110px) rotate(-8deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...spring({ stiffness: 90, damping: 11 }), delay: i * 160, fill: 'none' })
}))

// --------------------------------------------------------------- LIMPEZA
const limpeza = $('#limpeza')
const capitulo = { prog: new Mola(0, { stiffness: 120, damping: 26, mass: .4 }), etapa: 0 }
if (!reduz) {
  limpeza.classList.add('is-scroll')
  const ticks = $('.dial-ticks')
  for (let i = 0; i < 72; i++) {
    const ang = (i / 72) * Math.PI * 2
    const maior = i % 6 === 0
    const r1 = maior ? 278 : 284, r2 = 296
    const linha = document.createElementNS('http://www.w3.org/2000/svg', 'line')
    linha.setAttribute('x1', 300 + Math.cos(ang) * r1); linha.setAttribute('y1', 300 + Math.sin(ang) * r1)
    linha.setAttribute('x2', 300 + Math.cos(ang) * r2); linha.setAttribute('y2', 300 + Math.sin(ang) * r2)
    if (maior) linha.classList.add('maior')
    ticks.append(linha)
  }
  const botoes = $('.dial-botoes')
  etapas.forEach((et, i) => {
    const ang = -Math.PI / 2 + (i / etapas.length) * Math.PI * 2
    const b = Object.assign(document.createElement('button'), { type: 'button', textContent: i + 1 })
    b.setAttribute('aria-label', `Passo ${i + 1}: ${et.titulo}`)
    b.style.left = `${50 + Math.cos(ang) * 54}%`
    b.style.top = `${50 + Math.sin(ang) * 54}%`
    b.addEventListener('click', () => {
      const topo = limpeza.getBoundingClientRect().top + scrollY
      scrollTo({ top: topo + et.at * (limpeza.offsetHeight - innerHeight), behavior: 'smooth' })
    })
    botoes.append(b)
  })
}
function trocarEtapa(i) {
  if (i === capitulo.etapa) return
  const desce = i > capitulo.etapa
  capitulo.etapa = i
  const et = etapas[i]
  const caixa = $('.limpeza-numero')
  const spans = $$('span', caixa)
  const velho = spans.pop()
  spans.forEach((s) => s.remove())
  const novo = document.createElement('span')
  novo.textContent = et.numero
  caixa.append(novo)
  animar(novo, [{ transform: `translateY(${desce ? 100 : -100}%)` }, { transform: 'none' }], { duration: 650, easing: EASE })
  const s = animar(velho, [{ transform: 'none' }, { transform: `translateY(${desce ? -100 : 100}%)` }], { duration: 650, easing: EASE })
  s ? s.finished.then(() => velho.remove(), () => {}) : velho.remove()
  const texto = $('.limpeza-etapa')
  $('h3', texto).textContent = et.titulo
  $('p', texto).textContent = et.texto
  animar(texto, [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 500, easing: EASE, fill: 'none' })
  $$('.dial-botoes button').forEach((b, j) => b.classList.toggle('is-ativo', j === i))
}
function quadroLimpeza(dt) {
  const r = limpeza.getBoundingClientRect()
  capitulo.prog.alvo = clamp(-r.top / (limpeza.offsetHeight - innerHeight))
  const p = clamp(capitulo.prog.passo(dt))
  const fotos = $$('.limpeza-foto')
  fotos.forEach((f, i) => { if (i) f.style.opacity = faixa(p, etapas[i].at - .06, etapas[i].at) })
  const tranco = 1 - .05 * Math.max(0, 1 - Math.abs(p - etapas[2].at) / .035)
  const some = faixa(p, .84, .95)
  $('.limpeza-giro').style.transform = `rotate(${mix(10, -170, p)}deg) scale(${tranco * mix(1, .7, some)})`
  $('.limpeza-giro').style.opacity = 1 - some
  const final = $('.limpeza-final')
  final.style.opacity = some
  final.style.transform = `translateY(${mix(40, 0, some)}%) scale(${mix(.6, 1, some)})`
  $('.dial-arco').style.strokeDashoffset = 1 - .95 * p
  let ativa = 0
  etapas.forEach((et, i) => { if (p >= et.at - .06) ativa = i })
  trocarEtapa(ativa)
}
if (!reduz) $$('.dial-botoes button')[0]?.classList.add('is-ativo')

// --------------------------------------------------------------- DÚVIDAS
const secDuvidas = $('#duvidas')
const duvidas = $$('.duvida', secDuvidas)
const pontos = $$('.duvidas-pontos button', secDuvidas)
let duvidaAtual = 0, duvidaRelogio, duvidaVisivel = false, duvidaManual = false
// Quebra a pergunta em palavras mascaradas, mantendo o destaque.
duvidas.forEach((fig) => {
  const p = $('.duvida-fala p', fig)
  const andar = (no) => [...no.childNodes].forEach((filho) => {
    if (filho.nodeType === 3) {
      const frag = document.createDocumentFragment()
      filho.textContent.split(/(\s+)/).forEach((parte) => {
        if (!parte) return
        if (/^\s+$/.test(parte)) { frag.append(parte); return }
        const w = document.createElement('span'); w.className = 'w'
        const i = document.createElement('i'); i.textContent = parte
        w.append(i); frag.append(w)
      })
      filho.replaceWith(frag)
    } else andar(filho)
  })
  andar(p)
})
const molaVoa = spring({ stiffness: 70, damping: 11 })
$$('.voa').forEach((v) => (v.style.transition = `transform ${molaVoa.duration}ms ${molaVoa.easing}`))
function mostrarDuvida(fig) {
  $$('.w i', fig).forEach((w, i) => animar(w, [{ transform: 'translateY(105%)' }, { transform: 'none' }], { duration: 700, delay: 150 + i * 30, easing: EASE }))
  animar($('figcaption', fig), [{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 600 })
  animar($('.duvida-objeto', fig), [{ transform: 'scale(.6) rotate(-20deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { ...spring({ stiffness: 80, damping: 13 }), fill: 'none' })
}
function irDuvida(n) {
  n = (n + duvidas.length) % duvidas.length
  if (n === duvidaAtual) return
  duvidas[duvidaAtual].classList.remove('is-ativo')
  duvidaAtual = n
  duvidas[n].classList.add('is-ativo')
  pontos.forEach((b, i) => b.setAttribute('aria-pressed', i === n))
  wipe($('.duvidas-fundo', secDuvidas), secDuvidas, duvidas[n].dataset.cor)
  mostrarDuvida(duvidas[n])
  agendarDuvida()
}
function agendarDuvida() { clearTimeout(duvidaRelogio); if (duvidaVisivel && !duvidaManual && !reduz) duvidaRelogio = setTimeout(() => irDuvida(duvidaAtual + 1), 8000) }
pontos.forEach((b, i) => b.addEventListener('click', () => { duvidaManual = true; clearTimeout(duvidaRelogio); irDuvida(i) }))
new IntersectionObserver(([e]) => { duvidaVisivel = e.isIntersecting; agendarDuvida() }, { threshold: .3 }).observe(secDuvidas)
aoAparecer(secDuvidas, () => mostrarDuvida(duvidas[0]))

// ---------------------------------------------------------------- VISITE
const visite = $('#visite')
aoAparecer($('.placa'), () => $$('.placa span').forEach((s, i) => animar(s, [{ transform: 'rotateX(-90deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 800, delay: i * 70 + (i % 2) * 40, easing: EASE })), .5)
function quadroVisite() {
  const r = visite.getBoundingClientRect()
  const q = clamp((innerHeight - r.top) / (innerHeight + r.height))
  $('.visite-foto').style.transform = `translateY(${mix(-7, 7, q)}%)`
  visite.style.setProperty('--sombra-luz', mix(.95, .55, faixa(q, .1, .6)).toFixed(3))
  visite.style.setProperty('--brilho', mix(.1, .85, faixa(q, .2, .7)).toFixed(3))
}

// ---------------------------------------------------------------- MARCAR
const secMarcar = $('#marcar')
const gsMarcar = $$('.g', secMarcar).map(aplicarZ)
function quadroMarcar() {
  const r = secMarcar.getBoundingClientRect()
  const e = clamp(1 - r.top / innerHeight)
  $('.marcar-palavra').style.transform = `translateY(${mix(45, 0, e)}%)`
  $('.marcar-objeto').style.transform = `translateY(${mix(38, 0, e)}%) rotate(${mix(-14, 3, e)}deg) scale(${mix(.82, 1, e)})`
  gsMarcar.forEach((g) => (g.style.transform = `translateY(${(1 - e) * 160 * g.z}px)`))
}

// ------------------------------------------------------------- LOOP RAF
let antes = performance.now()
function quadro(agora) {
  const dt = Math.min(.05, (agora - antes) / 1000)
  antes = agora
  const mx = mouse.x.passo(dt), my = mouse.y.passo(dt)
  const slide = slides[atual]
  // A rolagem desmonta a abertura: o objeto gira e afunda, os menores sobem conforme a profundidade.
  const sai = clamp(scrollY / hero.offsetHeight)
  if (sai < 1) {
    $('.produto-flutua', slide).style.transform = `translate(${mx * 22}px, ${my * 22 + sai * 180}px) rotate(${mx * 5 + sai * 38}deg) scale(${1 + sai * .18})`
    $$('.g', slide).forEach((g) => (g.style.transform = `translate(${mx * 46 * g.z}px, ${my * 46 * g.z - sai * 420 * g.z}px)`))
    $('.palavra', slide).style.transform = `translateY(${sai * -18}%)`
  }
  if (limpeza.classList.contains('is-scroll')) quadroLimpeza(dt)
  quadroVisite()
  quadroMarcar()
  requestAnimationFrame(quadro)
}
if (!reduz) requestAnimationFrame(quadro)
