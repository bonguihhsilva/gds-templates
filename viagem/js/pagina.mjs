// Comportamento da página. Sem dependências: springs, scroll e parallax feitos à mão.
import { destinos, quartos } from './dados.mjs'
import * as V from './viagem.mjs'

const $ = (s, el = document) => el.querySelector(s)
const $$ = (s, el = document) => [...el.querySelectorAll(s)]
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const mix = (a, b, t) => a + (b - a) * t
const faixa = (v, a, b) => clamp((v - a) / (b - a))
const texto = (s, t) => $$(s).forEach((el) => (el.textContent = t))
const criar = (tag, props = {}, ...filhos) => { const el = Object.assign(document.createElement(tag), props); el.append(...filhos); return el }
const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches
const EASE = 'cubic-bezier(.22,1,.36,1)'
const raiz = document.documentElement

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
const animar = (el, quadros, opcoes) => (reduz || !el ? null : el.animate(quadros, { fill: 'both', ...opcoes }))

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

// ---------------------------------------------------------------- ESTADO
let viagem = V.ler(localStorage)
const hoje = V.hojeISO()
const primeiroDia = V.somarDias(hoje, V.ANTECEDENCIA)
const ultimoDia = V.somarDias(hoje, 365)
let mexeu = Boolean(viagem.ida || viagem.quarto || viagem.passeios.length)
function mudar(nova) {
  if (nova === viagem) return
  const antes = viagem
  viagem = nova
  V.salvar(localStorage, viagem)
  pintar(antes)
}

// --------------------------------------------------------------- DESTINO
const hero = $('#destino')
const slides = $$('.slide', hero)
const mouse = { x: new Mola(0, { stiffness: 60, damping: 18 }), y: new Mola(0, { stiffness: 60, damping: 18 }) }
let heroVisivel = true, emCima = false, relogio

// Um único número por objeto define blur, sombra, camada e força do parallax.
function aplicarZ(g, i) {
  const z = parseFloat(g.style.getPropertyValue('--z')) || .5
  const blur = z > 1.25 ? 3 : z > 1 ? 1.5 : 0
  const sombra = Math.round(10 + z * 22)
  g.style.zIndex = z > 1 ? 20 : 2
  g.style.filter = `blur(${blur}px) drop-shadow(0 ${sombra}px ${sombra}px rgba(5,20,40,${(.16 + z * .1).toFixed(2)}))`
  g.style.setProperty('--dur', `${(4.2 + (i % 4) * .6).toFixed(1)}s`)
  g.style.setProperty('--atraso', `${(-i * .7).toFixed(1)}s`)
  g.z = z
}
slides.forEach((slide) => {
  const palavra = $('.palavra', slide)
  palavra.innerHTML = [...palavra.textContent].map((l) => `<span><i>${l}</i></span>`).join('')
  const img = $('.produto', slide)
  const flutua = criar('div', { className: 'produto-flutua' })
  img.replaceWith(flutua); flutua.append(img)
  $$('.g', slide).forEach(aplicarZ)
})
// Palavra gigante: mede a 100 px e escala para caber na largura e na altura da abertura.
function ajustarPalavras() {
  slides.forEach((slide) => {
    const p = $('.palavra', slide)
    p.style.fontSize = '100px'
    const estreito = innerWidth <= 1100
    p.style.fontSize = `${Math.min((hero.clientWidth * (estreito ? .92 : .8) / p.scrollWidth) * 100, hero.clientHeight * .4)}px`
  })
}
ajustarPalavras()
document.fonts?.ready.then(ajustarPalavras)
addEventListener('resize', ajustarPalavras)

function entrar(slide) {
  $$('.palavra i', slide).forEach((l, i) => animar(l, [{ transform: 'translateY(115%) rotate(8deg)' }, { transform: 'none' }], { duration: 900, delay: 60 + i * 45, easing: EASE }))
  animar($('.produto', slide), [
    { transform: 'translateY(60%) scale(.35) rotate(-40deg)', opacity: 0 },
    { transform: 'none', opacity: 1 },
  ], { ...spring({ stiffness: 85, damping: 13 }), delay: 90 })
  const palco = $('.palco', slide)
  $$('.g', slide).forEach((g) => {
    const dx = -palco.clientWidth * parseFloat(g.style.getPropertyValue('--x')) / 100
    const dy = -palco.clientHeight * parseFloat(g.style.getPropertyValue('--y')) / 100
    animar($('.g-in', g), [
      { transform: `translate(${dx}px, ${dy}px) scale(0) rotate(-120deg)`, opacity: 0 },
      { transform: 'none', opacity: 1 },
    ], { ...spring({ stiffness: 70, damping: 12, mass: 1 + g.z * .6 }), delay: 260 })
  })
  $$('.slide-info > *, .slide-acao > *', slide).forEach((el, i) => animar(el, [{ opacity: 0, transform: 'translateY(22px)' }, { opacity: 1, transform: 'none' }], { duration: 650, delay: 260 + i * 70, easing: EASE }))
}
function sair(slide) {
  const anims = [
    animar($('.produto', slide), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-70%) scale(.5) rotate(30deg)', opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.55,0,.8,.4)' }),
    ...$$('.palavra i', slide).map((l, i) => animar(l, [{ transform: 'none' }, { transform: 'translateY(-125%)' }], { duration: 420, delay: i * 22, easing: 'cubic-bezier(.55,0,.2,1)' })),
    ...$$('.g-in', slide).map((g) => animar(g, [{ opacity: 1 }, { opacity: 0, transform: 'scale(.3)' }], { duration: 300 })),
    ...$$('.slide-info > *, .slide-acao > *', slide).map((el) => animar(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 240 })),
  ].filter(Boolean)
  const fim = () => { if (slide.dataset.destino !== viagem.destino) slide.classList.remove('is-ativo') }
  anims.length ? Promise.all(anims.map((a) => a.finished)).then(fim, () => {}) : fim()
}
const irPara = (id) => mudar(V.escolherDestino(viagem, id))
// Enquanto ninguém escolheu nada, a abertura passeia sozinha pelos destinos.
function agendar() {
  clearTimeout(relogio)
  if (mexeu || emCima || !heroVisivel || reduz) return
  relogio = setTimeout(() => irPara(destinos[(destinos.findIndex((d) => d.id === viagem.destino) + 1) % destinos.length].id), 5500)
}
const minis = $$('[data-ir]')
minis.forEach((b) => b.addEventListener('click', () => { mexeu = true; irPara(b.dataset.ir); agendar() }))
$$('.slide-acao .botao').forEach((b) => b.addEventListener('click', () => { mexeu = true; clearTimeout(relogio) }))
hero.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { emCima = true; clearTimeout(relogio) } })
hero.addEventListener('pointerleave', () => { emCima = false; mouse.x.alvo = 0; mouse.y.alvo = 0; agendar() })
hero.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return
  mouse.x.alvo = e.clientX / innerWidth - .5
  mouse.y.alvo = e.clientY / innerHeight - .5
})

// Setas do teclado nos grupos de escolha única.
$$('[role="radiogroup"]').forEach((grupo) => grupo.addEventListener('keydown', (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
  if (!d) return
  e.preventDefault()
  const itens = $$('[role="radio"]', grupo)
  const alvo = itens[(itens.indexOf(document.activeElement) + d + itens.length) % itens.length]
  alvo.focus(); alvo.click()
}))

// ------------------------------------------------------------------ DATA
const barraMeses = $('.meses')
const inicio = { ano: +primeiroDia.slice(0, 4), mes: V.mesDe(primeiroDia) }
const mesNa = (i) => ({ ano: inicio.ano + Math.floor((inicio.mes + i) / 12), mes: (inicio.mes + i) % 12 })
const indiceDe = (iso) => (+iso.slice(0, 4) - inicio.ano) * 12 + V.mesDe(iso) - inicio.mes
const ULTIMO_MES = indiceDe(ultimoDia)
let mesAtual = viagem.ida ? indiceDe(viagem.ida) : 1
for (let i = 0; i < 12; i++) {
  const b = criar('button', { type: 'button', className: 'mes' }, criar('b'), criar('i'), criar('span', { textContent: V.MESES[mesNa(i).mes].slice(0, 3) }))
  b.addEventListener('click', () => { mesAtual = i; pintarCalendario(true) })
  barraMeses.append(b)
}
$$('[data-mes]').forEach((b) => b.addEventListener('click', () => { mesAtual = clamp(mesAtual + +b.dataset.mes, 0, ULTIMO_MES); pintarCalendario(true) }))
function pintarMeses() {
  const d = V.destinoDe(viagem)
  $$('.mes').forEach((b, i) => {
    const { mes } = mesNa(i), t = d.maximas[mes]
    b.className = `mes t-${d.temporada[mes]}`
    b.style.setProperty('--t', (t / 40) * 78)
    $('b', b).textContent = `${t}°`
    b.setAttribute('aria-label', `${V.MESES[mes]}: máxima média de ${t} graus, ${V.TEMPORADA[d.temporada[mes]].toLowerCase()}`)
  })
}
function pintarCalendario(animado) {
  const { ano, mes } = mesNa(mesAtual)
  $('.cal-topo h3').textContent = `${V.MESES[mes]} ${ano}`
  $('[data-mes="-1"]').disabled = mesAtual === 0
  $('[data-mes="1"]').disabled = mesAtual === ULTIMO_MES
  $$('.mes').forEach((b, i) => b.setAttribute('aria-pressed', i === mesAtual))
  const foco = document.activeElement?.dataset?.dia
  const limite = viagem.ida && !viagem.volta ? V.somarDias(viagem.ida, V.NOITES_MAX) : null
  const dias = $('.cal-dias')
  dias.replaceChildren(...V.grade(ano, mes).map((iso) => {
    if (!iso) return criar('span')
    const b = criar('button', { type: 'button', className: 'dia', textContent: +iso.slice(8) })
    b.dataset.dia = iso
    b.disabled = iso < primeiroDia || iso > ultimoDia || (limite !== null && iso > limite)
    const ida = iso === viagem.ida, volta = iso === viagem.volta
    b.classList.toggle('e-ida', ida); b.classList.toggle('e-volta', volta)
    b.classList.toggle('fechado', ida && Boolean(viagem.volta))
    b.classList.toggle('no-meio', Boolean(viagem.volta) && iso > viagem.ida && iso < viagem.volta)
    b.setAttribute('aria-label', `${V.dataLonga(iso)}${ida ? ', ida' : volta ? ', volta' : ''}`)
    b.addEventListener('click', () => { mexeu = true; mudar(V.escolherDia(viagem, iso)) })
    return b
  }))
  if (foco) $(`[data-dia="${foco}"]`, dias)?.focus({ preventScroll: true })
  if (animado) animar(dias, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 350, easing: EASE, fill: 'none' })
}
function pintarResumoDatas() {
  const d = V.destinoDe(viagem), n = V.noites(viagem)
  $('.datas-frase').textContent = n ? `${n} noites, de ${V.dataCurta(viagem.ida)} a ${V.dataCurta(viagem.volta)}` : viagem.ida ? `Ida em ${V.dataCurta(viagem.ida)}. E a volta?` : 'Marque o dia da ida.'
  $('.datas-nota').textContent = viagem.ida
    ? `${V.TEMPORADA[V.temporada(d, viagem.ida)]} em ${d.nome}, máxima perto de ${d.maximas[V.mesDe(viagem.ida)]} graus.${n ? '' : ` A volta fica entre ${V.NOITES_MIN} e ${V.NOITES_MAX} noites depois.`}`
    : `Saídas a partir de ${V.dataLonga(primeiroDia)}.`
  $('.qtd output').textContent = viagem.pessoas
  $('[data-pessoas="-1"]').disabled = viagem.pessoas === 1
  $('[data-pessoas="1"]').disabled = viagem.pessoas === V.PESSOAS_MAX
}
$$('[data-pessoas]').forEach((b) => b.addEventListener('click', () => mudar({ ...viagem, pessoas: clamp(viagem.pessoas + +b.dataset.pessoas, 1, V.PESSOAS_MAX) })))

// ------------------------------------------------------------ ACOMODAÇÃO
const hosp = $('#hospedagem')
const vista = $('.vista')
const faixaHora = $('.relogio input')
let horaManual = false, horaVista = null
const imagemVista = (id) => {
  let img = $(`[data-vista="${id}"]`, vista)
  if (!img) { img = criar('img', { src: `img/vista-${id}.webp`, alt: '', loading: 'lazy' }); img.dataset.vista = id; vista.append(img) }
  return img
}
$$('[data-quarto]').forEach((b) => b.addEventListener('click', () => { mexeu = true; mudar({ ...viagem, quarto: b.dataset.quarto }) }))
// Luz por hora: [hora, brilho lá fora, brilho dentro, r, g, b, força da cor, abajur]
const LUZ = [
  [6, .72, .62, 255, 150, 120, .62, .35], [8, .98, .92, 255, 214, 170, .3, 0], [11, 1.05, 1, 255, 255, 255, 0, 0], [15, 1.03, 1, 255, 246, 220, .12, 0],
  [17.5, .92, .8, 255, 150, 70, .62, .15], [19, .85, .7, 214, 110, 130, .78, .6], [20.5, .82, .58, 88, 98, 176, .9, .9], [23, .66, .5, 52, 66, 140, .95, 1],
]
function pintarHora(h) {
  if (horaVista !== null && Math.abs(h - horaVista) < .02) return
  horaVista = h
  let i = LUZ.findIndex((l) => l[0] >= h)
  i = clamp(i < 0 ? LUZ.length - 1 : i, 1, LUZ.length - 1)
  const a = LUZ[i - 1], b = LUZ[i], t = faixa(h, a[0], b[0])
  const [, fora, dentro, r, g, bl, forca, abajur] = a.map((v, k) => mix(v, b[k], t))
  hosp.style.setProperty('--luz-fora', fora.toFixed(3))
  hosp.style.setProperty('--luz-dentro', dentro.toFixed(3))
  hosp.style.setProperty('--quente', (abajur * .25).toFixed(3))
  hosp.style.setProperty('--ceu', `rgba(${r | 0},${g | 0},${bl | 0},${forca.toFixed(3)})`)
  hosp.style.setProperty('--abajur', abajur.toFixed(3))
  $('.relogio output').textContent = `${Math.floor(h)}h`
}
faixaHora.addEventListener('input', () => { horaManual = true; pintarHora(+faixaHora.value) })
pintarHora(9)
function quadroHospedagem(mx) {
  const r = hosp.getBoundingClientRect()
  if (r.bottom < 0 || r.top > innerHeight) return
  const q = clamp((innerHeight - r.top) / (innerHeight + r.height))
  vista.style.transform = `translate(${mx * -26}px, ${mix(-3.5, 3.5, q)}%)`
  $('.comodo').style.transform = `scale(1.03) translateX(${mx * 14}px)`
  // A rolagem gira o relógio, até a pessoa pegar no controle.
  if (!horaManual) { const h = mix(6.5, 21, faixa(q, .15, .85)); faixaHora.value = h; pintarHora(h) }
}

// -------------------------------------------------------------- PASSEIOS
const vagas = $('.mala-vagas')
const LUGAR = [[28, 29, -10], [72, 30, 8], [28, 70, 9], [72, 71, -7]]
function pintarMala() {
  vagas.replaceChildren(...viagem.passeios.map((id, i) => {
    const img = criar('img', { src: `img/p-${id}.webp`, alt: '' })
    img.dataset.vaga = id
    const [x, y, r] = LUGAR[i]
    img.style.cssText = `left:${x}%;top:${y}%;rotate:${r}deg`
    return img
  }))
  const n = viagem.passeios.length
  $('.mala-conta').textContent = n ? `${n} ${n === 1 ? 'passeio' : 'passeios'} na mala` : 'Mala vazia'
}
// O objeto sai do cartão, faz um arco e cai na mala.
function voar(id, de) {
  const destino = $(`[data-vaga="${id}"]`, vagas)
  if (reduz || !destino) return
  const a = de.getBoundingClientRect(), b = destino.getBoundingClientRect()
  const clone = criar('img', { src: destino.src, alt: '', className: 'voando' })
  clone.style.width = `${b.width}px`; clone.style.height = `${b.height}px`
  document.body.append(clone)
  destino.style.opacity = 0
  const ponto = (x, y, esc, rot) => `translate(${x}px, ${y}px) scale(${esc}) rotate(${rot}deg)`
  const xA = a.left + a.width / 2 - b.width / 2, yA = a.top + a.height / 2 - b.height / 2
  const topo = Math.min(yA, b.top) - 90
  const anim = clone.animate([
    { transform: ponto(xA, yA, a.width / b.width, 0), easing: 'cubic-bezier(.2,.7,.5,1)' },
    { transform: ponto(mix(xA, b.left, .55), topo, 1.25, -14), easing: 'cubic-bezier(.5,0,.9,.6)', offset: .55 },
    { transform: ponto(b.left, b.top, 1, parseFloat(destino.style.rotate)) },
  ], { duration: 720 })
  const fim = () => {
    clone.remove(); destino.style.opacity = ''
    animar(destino, [{ scale: '1.12 .8' }, { scale: '1 1' }], { ...spring({ stiffness: 220, damping: 11 }), fill: 'none' })
    animar($('.mala > img'), [{ transform: 'none' }, { transform: 'translateY(7px) rotate(-.6deg)' }, { transform: 'none' }], { duration: 380, easing: 'ease-out', fill: 'none' })
  }
  anim.finished.then(fim, fim)
}
$$('[data-passeio]').forEach((b) => b.addEventListener('click', () => {
  mexeu = true
  const entra = !viagem.passeios.includes(b.dataset.passeio)
  const origem = $('img', b)
  mudar(V.alternarPasseio(viagem, b.dataset.passeio))
  if (entra) voar(b.dataset.passeio, origem)
}))

// --------------------------------------------------------------- ROTEIRO
const secRoteiro = $('#roteiro')
const trilho = $('.roteiro-trilho')
const capitulo = { prog: new Mola(0, { stiffness: 120, damping: 26, mass: .4 }), etapa: -1, dias: [], passo: 1, largura: 1, cume: 0, queda: 0 }
const rotuloDia = (p) => (p.ate > p.de ? `Dias ${p.de} ${p.ate - p.de === 1 ? 'e' : 'a'} ${p.ate}` : `Dia ${p.de}`)
const dataDaParada = (p) => {
  if (!V.noites(viagem)) return ''
  const de = V.dataCurta(V.somarDias(viagem.ida, p.de - 1))
  return p.ate > p.de ? `${de} ${p.ate - p.de === 1 ? 'e' : 'a'} ${V.dataCurta(V.somarDias(viagem.ida, p.ate - 1))}` : de
}
const imagemDaParada = (p) => (p.tipo === 'passeio' ? `img/p-${p.id}.webp` : p.tipo === 'livre' ? `img/vista-${viagem.destino}.webp` : p.tipo === 'volta' ? 'img/mala-fechada.webp' : `img/${viagem.destino}.webp`)
if (!reduz) secRoteiro.classList.add('is-scroll')
function irParaDia(i) {
  const topo = secRoteiro.getBoundingClientRect().top + scrollY
  scrollTo({ top: topo + mix(.05, .95, i / (capitulo.dias.length - 1)) * (secRoteiro.offsetHeight - innerHeight), behavior: 'smooth' })
}
function pintarRoteiro() {
  const paradas = V.roteiro(viagem)
  secRoteiro.style.setProperty('--paradas', paradas.length)
  $('.roteiro-nota').textContent = V.noites(viagem) ? '' : 'Exemplo com 5 noites. Marque sua data para ver os dias certos.'
  capitulo.dias = paradas.map((p) => {
    const foto = criar('div', { className: 'foto' }, criar('img', { src: imagemDaParada(p), alt: '', className: p.tipo === 'livre' ? 'postal' : '' }))
    const nome = criar('b', { textContent: rotuloDia(p) })
    const li = criar('li', {}, foto, nome, criar('time', { textContent: dataDaParada(p) }), criar('h3', { textContent: p.titulo }), criar('p', { textContent: p.texto }))
    return { li, foto, nome }
  })
  $('.roteiro-dias').replaceChildren(...capitulo.dias.map((d) => d.li))
  $('.roteiro-botoes').replaceChildren(...paradas.map((p, i) => {
    const b = criar('button', { type: 'button', textContent: p.de })
    b.setAttribute('aria-label', `${rotuloDia(p)}: ${p.titulo}`)
    b.addEventListener('click', () => irParaDia(i))
    return b
  }))
  capitulo.etapa = -1
  medirRota()
}
// A rota é uma onda: passa por cima de cada dia e mergulha no vão entre dois.
const alturaRota = (s) => capitulo.cume + capitulo.queda * (1 - Math.cos(s * Math.PI * 2)) / 2
function medirRota() {
  if (reduz) return
  // "Dias 10 a 12" é mais comprido que "Dia 1": encolhe até caber na parada.
  capitulo.dias.forEach(({ li, nome }) => {
    nome.style.fontSize = ''
    const cabe = li.offsetWidth * .86
    nome.style.width = 'max-content'
    const largo = nome.offsetWidth
    nome.style.width = ''
    if (largo > cabe) nome.style.fontSize = `${parseFloat(getComputedStyle(nome).fontSize) * cabe / largo}px`
  })
  const { li, foto } = capitulo.dias[0], n = capitulo.dias.length
  Object.assign(capitulo, { passo: li.offsetWidth, largura: secRoteiro.clientWidth, cume: parseFloat(getComputedStyle(secRoteiro).getPropertyValue('--cume')) })
  capitulo.queda = foto.offsetTop - capitulo.cume + foto.offsetHeight * .5
  const pontos = []
  for (let s = -1; s <= n + .001; s += 1 / 60) pontos.push(`${((s + .5) * capitulo.passo).toFixed(1)} ${alturaRota(s).toFixed(1)}`)
  $$('.rota', trilho).forEach((svg) => { svg.setAttribute('width', n * capitulo.passo); $('path', svg).setAttribute('d', `M${pontos.join('L')}`) })
  $('.rota g').replaceChildren(...capitulo.dias.map((_, i) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
    Object.entries({ cx: (i + .5) * capitulo.passo, cy: capitulo.cume, r: 8 }).forEach(([k, v]) => c.setAttribute(k, v))
    return c
  }))
}
addEventListener('resize', medirRota)
document.fonts?.ready.then(medirRota)
// Os dias também passam com o dedo de lado ou com o trackpad.
let toque = null
const palcoDias = $('.roteiro-sticky')
if (!reduz) {
  palcoDias.addEventListener('touchstart', (e) => { toque = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null }, { passive: true })
  palcoDias.addEventListener('touchend', (e) => {
    if (!toque) return
    const dx = e.changedTouches[0].clientX - toque.x, dy = e.changedTouches[0].clientY - toque.y
    toque = null
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) irParaDia(clamp(capitulo.etapa - Math.sign(dx), 0, capitulo.dias.length - 1))
  }, { passive: true })
  palcoDias.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
    e.preventDefault()
    scrollBy({ top: e.deltaX, behavior: 'instant' })
  }, { passive: false })
}
function quadroRoteiro(dt) {
  const r = secRoteiro.getBoundingClientRect()
  if (r.top > innerHeight * 1.2 || r.bottom < -innerHeight * .2) return
  capitulo.prog.alvo = faixa(-r.top / (secRoteiro.offsetHeight - innerHeight), .05, .95)
  const { passo, largura, dias, queda } = capitulo
  const cru = clamp(capitulo.prog.passo(dt)) * (dias.length - 1), base = Math.floor(cru), f = cru - base
  // Cada dia segura um pouco no centro antes de dar lugar ao próximo.
  const s = base + mix(f, f * f * (3 - 2 * f), .75)
  const x = (s + .5) * passo
  trilho.style.transform = `translate3d(${(largura / 2 - x).toFixed(1)}px, 0, 0)`
  $('.rota-feita').style.clipPath = `inset(-20px ${(dias.length * passo - x).toFixed(1)}px -20px ${-largura}px)`
  dias.forEach(({ li, foto, nome }, i) => {
    const d = i - s, longe = clamp(Math.abs(d))
    if (Math.abs(d) > 2) return
    li.style.opacity = (1 - longe * .6).toFixed(3)
    foto.style.transform = `rotate(${(d * 14).toFixed(2)}deg) scale(${(1 - longe * .28).toFixed(3)})`
    nome.style.transform = `translateX(${(d * passo * .16).toFixed(1)}px)`
  })
  // A imagem do avião aponta para cima; somar 90 graus põe o nariz no rumo da rota.
  const rumo = Math.atan(queda * Math.PI * Math.sin(s * Math.PI * 2) / passo) * 180 / Math.PI
  $('.aviao').style.transform = `translateY(${alturaRota(s).toFixed(1)}px) rotate(${(90 + rumo).toFixed(2)}deg)`
  const etapa = Math.round(s)
  if (etapa !== capitulo.etapa) {
    capitulo.etapa = etapa
    $$('.roteiro-botoes button').forEach((b, j) => { b.classList.toggle('is-ativo', j === etapa); j === etapa ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current') })
  }
}

// --------------------------------------------------------------- BILHETE
const secBilhete = $('#bilhete')
const carimbo = $('.carimbo')
const campo = (nome, ...conteudo) => $(`[data-campo="${nome}"]`).replaceChildren(...conteudo)
const linkPara = (alvo, rotulo) => criar('a', { href: `#${alvo}`, textContent: rotulo })
let bilheteVisivel = false
let totalMola = new Mola(0, { stiffness: 90, damping: 20 }), totalPintado = null
function pintarBilhete() {
  const d = V.destinoDe(viagem), q = V.quartoDe(viagem), n = V.noites(viagem), c = V.conta(viagem), lista = V.passeiosDe(viagem)
  $('.passe-mundo').src = `img/${d.id}.webp`
  texto('[data-completo]', d.completo); texto('[data-sigla]', d.sigla)
  campo('data', n ? `${V.dataCurta(viagem.ida)} a ${V.dataCurta(viagem.volta)} de ${viagem.volta.slice(0, 4)}, ${n} noites` : linkPara('quando', 'Escolher a data'))
  campo('quarto', q ? q.nome : linkPara('hospedagem', 'Escolher onde dormir'))
  campo('passeios', lista.length ? lista.map((p) => p.nome).join(', ') : linkPara('passeios', 'Pôr algum na mala'))
  campo('pessoas', String(viagem.pessoas))
  campo('grupo', viagem.pessoas === 1 ? '1 pessoa' : `${viagem.pessoas} pessoas`)
  campo('voo', V.dinheiro(c.voo))
  campo('hospedagem', c.hospedagem ? V.dinheiro(c.hospedagem) : 'a definir')
  campo('valor-passeios', c.passeios ? V.dinheiro(c.passeios) : 'nenhum')
  $('[data-whatsapp]').href = V.linkWhatsApp(viagem)
  totalMola.alvo = c.total
  if (reduz || totalPintado === null) { totalMola.valor = c.total; mostrarTotal(c.total) }
  bater()
}
function mostrarTotal(v) {
  const t = V.dinheiro(Math.round(v / 100) * 100)
  if (t === totalPintado) return
  totalPintado = t
  campo('total', t)
  $('.barra-total b').textContent = t
}
// Tudo escolhido: o carimbo bate no bilhete na primeira vez que ele aparece.
function bater() {
  const pronto = !V.faltando(viagem).length
  if (!pronto) { carimbo.classList.remove('is-batido'); return }
  if (!bilheteVisivel || carimbo.classList.contains('is-batido')) return
  carimbo.classList.add('is-batido')
  animar(carimbo, [{ transform: 'scale(2.6) rotate(24deg)', opacity: 0 }, { transform: 'scale(.93)', opacity: 1, offset: .7 }, { transform: 'none', opacity: .92 }], { duration: 420, delay: 350, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'backwards' })
  animar($('.passe'), [{ transform: 'none' }, { transform: 'translateY(9px) rotate(-.5deg)' }, { transform: 'none' }], { duration: 320, delay: 640, easing: 'ease-out', fill: 'none' })
}
new IntersectionObserver(([e]) => { bilheteVisivel = e.isIntersecting; if (bilheteVisivel) bater() }, { rootMargin: '-30% 0px' }).observe($('.passe'))
function quadroBilhete() {
  const r = secBilhete.getBoundingClientRect()
  if (r.top > innerHeight || r.bottom < 0) return
  const e = clamp(1 - r.top / innerHeight)
  $('.bilhete-palavra').style.transform = `translateY(${mix(60, 0, e)}%)`
  $('.passe-mundo').style.transform = `translateY(${mix(70, 0, e)}px) rotate(${mix(-24, 5, e)}deg)`
}

// ---------------------------------------------------------------- RESUMO
const barra = $('.barra')
barra.hidden = false
function pintarBarra() {
  const n = V.noites(viagem), q = V.quartoDe(viagem)
  const valores = { destino: V.destinoDe(viagem).nome, data: n ? V.dataCurta(viagem.ida) : 'Escolher', quarto: q ? q.nome.split(' ')[0] : 'Escolher', passeios: viagem.passeios.length || 'Nenhum' }
  Object.entries(valores).forEach(([k, v]) => ($(`[data-passo="${k}"] b`).textContent = v))
}
// Some na abertura e no bilhete, onde a informação já está na tela.
let noBilhete = false
const mostrarBarra = () => barra.classList.toggle('is-fora', heroVisivel || noBilhete)
new IntersectionObserver(([e]) => { heroVisivel = e.isIntersecting; mostrarBarra(); agendar() }, { rootMargin: '-35% 0px 0px' }).observe(hero)
new IntersectionObserver(([e]) => { noBilhete = e.isIntersecting; mostrarBarra() }, { rootMargin: '-40% 0px 0px' }).observe(secBilhete)
barra.classList.add('is-fora')

// ---------------------------------------------------------------- PINTAR
function pintar(antes) {
  const d = V.destinoDe(viagem), mudouDestino = !antes || antes.destino !== viagem.destino
  if (mudouDestino) {
    raiz.dataset.destino = d.id
    const novo = slides.find((s) => s.dataset.destino === d.id)
    if (antes) sair(slides.find((s) => s.dataset.destino === antes.destino))
    slides.forEach((s) => { if (!antes) s.classList.remove('is-ativo') })
    novo.classList.add('is-ativo')
    entrar(novo)
    minis.forEach((b) => b.setAttribute('aria-checked', b.dataset.ir === d.id))
    texto('[data-nome]', d.nome)
    pintarMeses()
    imagemVista(d.id)
    $$('img', vista).forEach((img) => img.classList.toggle('is-ativo', img.dataset.vista === d.id))
    $$('.passeios-lista').forEach((ul) => ul.classList.toggle('is-ativo', ul.dataset.passeios === d.id))
    agendar()
  }
  pintarCalendario()
  pintarResumoDatas()
  const cena = viagem.quarto ?? quartos[0].id
  $$('[data-cena]').forEach((c) => c.classList.toggle('is-ativo', c.dataset.cena === cena))
  $$('[data-quarto]').forEach((b) => b.setAttribute('aria-checked', b.dataset.quarto === viagem.quarto))
  const fator = viagem.ida ? V.conta({ ...viagem, pessoas: 1 }).voo / d.voo : 1
  $$('[data-diaria]').forEach((el) => (el.textContent = V.dinheiro(quartos.find((q) => q.id === el.dataset.diaria).diaria * fator)))
  $$('[data-passeio]').forEach((b) => b.setAttribute('aria-pressed', viagem.passeios.includes(b.dataset.passeio)))
  if (!antes || mudouDestino || antes.passeios !== viagem.passeios) pintarMala()
  if (!antes || mudouDestino || antes.passeios !== viagem.passeios || antes.ida !== viagem.ida || antes.volta !== viagem.volta) pintarRoteiro()
  pintarBilhete()
  pintarBarra()
}
pintar()

// ------------------------------------------------------------- LOOP RAF
let anterior = performance.now()
function quadro(agora) {
  const dt = Math.min(.05, (agora - anterior) / 1000)
  anterior = agora
  const mx = mouse.x.passo(dt), my = mouse.y.passo(dt)
  // A rolagem desmonta a abertura: a miniatura gira e afunda, os objetos sobem conforme a profundidade.
  const sai = clamp(scrollY / hero.offsetHeight)
  if (sai < 1) {
    const slide = slides.find((s) => s.dataset.destino === viagem.destino)
    $('.produto-flutua', slide).style.transform = `translate(${mx * 22}px, ${my * 18 + sai * 160}px) rotate(${mx * 4 + sai * 22}deg) scale(${1 + sai * .16})`
    $$('.g', slide).forEach((g) => (g.style.transform = `translate(${mx * 46 * g.z}px, ${my * 46 * g.z - sai * 420 * g.z}px)`))
    $('.palavra', slide).style.transform = `translateY(${sai * 40}%)`
  }
  quadroHospedagem(mx)
  quadroRoteiro(dt)
  quadroBilhete()
  mostrarTotal(Math.abs(totalMola.alvo - totalMola.passo(dt)) < 60 ? totalMola.alvo : totalMola.valor)
  requestAnimationFrame(quadro)
}
if (!reduz) requestAnimationFrame(quadro)
