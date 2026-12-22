import { atendimentos, queixas, passos, faixasDeMedo } from './dados.mjs'
import { dentes, contorno, sulcos, queixasDoDente } from './boca.mjs'
import { adicionar, remover, itens, tempo, quantidade, formatarTempo, linkWhatsApp, respostaAoMedo, ler, salvar, lerMedo, salvarMedo, MAXIMO } from './consulta.mjs'

const $ = (s, e = document) => e.querySelector(s)
const $$ = (s, e = document) => [...e.querySelectorAll(s)]
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
const limita = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const suave = (v) => { v = limita(v); return v * v * (3 - 2 * v) }
let armazenamento = null
try { armazenamento = localStorage } catch { /* bloqueado pelo navegador */ }

/* Recados no espelho ---------------------------------------------------- */
let consulta = ler(armazenamento)
let medo = lerMedo(armazenamento)
const lista = $('.recados'), bloco = $('.espelho-bloco'), topo = $('.topo-recados')
const giros = ['-3deg', '2deg', '-1deg', '3.5deg', '-2deg']

function desenharRecados(novo) {
  const escolhidos = itens(consulta, atendimentos)
  lista.replaceChildren(...escolhidos.map(({ atendimento: a, n }, i) => {
    const li = document.createElement('li')
    li.className = 'recado' + (a.id === novo ? ' novo' : '')
    li.style.setProperty('--r', giros[i % giros.length])
    li.innerHTML = '<p></p><div><button type="button" data-menos>−</button><span></span><button type="button" data-mais>+</button></div>'
    $('p', li).textContent = a.nome
    $('span', li).textContent = n === 1 ? '1 pessoa' : `${n} pessoas`
    const menos = $('[data-menos]', li), mais = $('[data-mais]', li)
    menos.dataset.menos = mais.dataset.mais = a.id
    menos.setAttribute('aria-label', n === 1 ? `Tirar ${a.nome}` : `Uma pessoa a menos em ${a.nome}`)
    mais.setAttribute('aria-label', `Mais uma pessoa em ${a.nome}`)
    mais.disabled = n >= MAXIMO
    return li
  }))
  $('.espelho-vazio').hidden = escolhidos.length > 0
  bloco.replaceChildren(...atendimentos.filter((a) => !consulta[a.id]).map((a) => {
    const b = document.createElement('button')
    b.type = 'button'; b.dataset.colar = a.id; b.textContent = `+ ${a.nome}`
    return b
  }))
  $('[data-contagem]').textContent = quantidade(consulta, atendimentos)
  $('[data-tempo]').textContent = formatarTempo(tempo(consulta, atendimentos))
  $('[data-whatsapp]').href = linkWhatsApp(consulta, atendimentos, medo)
}

function colar(id) {
  if (consulta[id]) return
  consulta = adicionar(consulta, id)
  salvar(armazenamento, consulta)
  desenharRecados(id)
  topo.classList.remove('pula'); void topo.offsetWidth; topo.classList.add('pula')
}

document.addEventListener('click', (e) => {
  const alvo = e.target.closest('[data-add],[data-colar],[data-mais],[data-menos]')
  if (!alvo) return
  const { add, colar: novo, mais, menos } = alvo.dataset
  if (add || novo) return colar(add ?? novo)
  consulta = mais ? adicionar(consulta, mais) : remover(consulta, menos)
  salvar(armazenamento, consulta)
  desenharRecados()
  // O botão foi redesenhado: devolve o foco para quem usa teclado.
  ;($(mais ? `[data-mais="${mais}"]` : `[data-menos="${menos}"]`) ?? $(`[data-colar="${menos}"]`))?.focus({ preventScroll: true })
})
desenharRecados()

/* Abertura: escovar o sorriso --------------------------------------------- */
const escove = $('#escove'), boca = $('.escove-boca'), sujeira = $('.escove-sujeira'), espuma = $('.escove-espuma')
const escova = $('.escove-escova'), dica = $('.escove-dica'), botaoLimpar = $('[data-escovar]')
const L = 1000, A = 535
const RAIO = 78
for (const c of [sujeira, espuma]) { c.width = L; c.height = A }
const tinta = sujeira.getContext('2d'), bolhas = espuma.getContext('2d')
const suja = new Image()
// Área dos dentes dividida em quadradinhos: serve para saber quanto já foi escovado.
const casas = []
for (let x = 110; x <= 890; x += 60) for (let y = 165; y <= 380; y += 54) {
  if (((x - 500) / 430) ** 2 + ((y - 255) / 170) ** 2 <= 1) casas.push({ x, y, ok: false })
}
let limpo = false, andado = 0, ultimo = null, particulas = [], mira = null, pos = { x: 500, y: 250 }, giro = 0, usando = 0

const pincel = document.createElement('canvas')
pincel.width = pincel.height = RAIO * 2
{
  const p = pincel.getContext('2d'), g = p.createRadialGradient(RAIO, RAIO, RAIO * .45, RAIO, RAIO, RAIO)
  g.addColorStop(0, '#000'); g.addColorStop(1, '#0000')
  p.fillStyle = g; p.fillRect(0, 0, RAIO * 2, RAIO * 2)
}

function sujar() {
  tinta.globalCompositeOperation = 'source-over'
  tinta.clearRect(0, 0, L, A); tinta.drawImage(suja, 0, 0, L, A)
  sujeira.style.opacity = 1
  casas.forEach((c) => { c.ok = false }); limpo = false
  dica.textContent = 'Arraste sobre os dentes, ou só role a página.'
  botaoLimpar.textContent = 'Limpar tudo'
}

function terminar() {
  if (limpo) return
  limpo = true; sujeira.style.opacity = 0
  dica.textContent = 'Limpo. Na cadeira leva 40 minutos, e a gente faz o resto.'
  botaoLimpar.textContent = 'Sujar de novo'
}

function esfregar(x, y, de) {
  if (limpo) return
  tinta.globalCompositeOperation = 'destination-out'
  const n = de ? Math.max(1, Math.ceil(Math.hypot(x - de.x, y - de.y) / 16)) : 1
  for (let i = 1; i <= n; i++) {
    const px = de ? de.x + (x - de.x) * i / n : x, py = de ? de.y + (y - de.y) * i / n : y
    tinta.drawImage(pincel, px - RAIO, py - RAIO)
    for (const c of casas) if (!c.ok && Math.hypot(c.x - px, c.y - py) < RAIO * .74) c.ok = true
    if (!calmo && particulas.length < 70) {
      particulas.push({ x: px + (Math.random() - .5) * 110, y: py + (Math.random() - .5) * 90, r: 3 + Math.random() ** 2 * 16, v: Math.random() * .5 + .15, t: 1 })
    }
  }
  const meia = meiaVisivel(), aVista = casas.filter((c) => Math.abs(c.x - 500) < meia)
  if (aVista.filter((c) => c.ok).length / aVista.length > .86) terminar()
}

// No celular a boca passa da tela: só conta (e só escova) o que aparece.
const meiaVisivel = () => Math.min(500, innerWidth / boca.clientWidth * 500)
const noQuadro = (e) => { const r = boca.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * L, y: (e.clientY - r.top) / r.height * A } }
boca.addEventListener('pointermove', (e) => {
  const p = noQuadro(e)
  mira = p; usando = performance.now()
  if (e.pointerType === 'mouse' || e.buttons) { esfregar(p.x, p.y, ultimo); ultimo = p }
})
boca.addEventListener('pointerdown', (e) => { const p = noQuadro(e); mira = p; ultimo = p; usando = performance.now(); esfregar(p.x, p.y) })
for (const t of ['pointerleave', 'pointerup', 'pointercancel']) boca.addEventListener(t, (e) => { ultimo = null; if (t !== 'pointerup' || e.pointerType !== 'mouse') mira = null })
botaoLimpar.addEventListener('click', () => { if (limpo) { sujar(); andado = passada() } else terminar() })

// Caminho da rolagem: dentes de cima da esquerda para a direita, de baixo na volta.
const passada = () => limita((64 - escove.getBoundingClientRect().top) / Math.max(1, escove.offsetHeight - innerHeight) * 1.25)
const alcance = () => Math.min(410, meiaVisivel() - 50)
const caminho = (p) => p < .5
  ? { x: 500 + (p * 4 - 1) * alcance(), y: 205 + Math.sin(p * 74) * 26 }
  : { x: 500 + (3 - p * 4) * alcance(), y: 325 + Math.sin(p * 74) * 22 }

suja.src = 'img/boca-suja.webp'
suja.decode().then(() => { sujar(); if (!calmo) andado = 0 }).catch(() => { botaoLimpar.hidden = true })

function quadroEscova(agora) {
  if (!calmo) {
    const p = passada()
    if (p > andado && !limpo && suja.complete) {
      let de = caminho(andado)
      for (let q = andado; q < p;) { q = Math.min(p, q + .02); const c = caminho(q); esfregar(c.x, c.y, de); de = c }
    }
    andado = p
    if (!mira && p > .005 && p < .995 && agora - usando > 300) { const c = caminho(p); pos.x += (c.x - pos.x) * .35; pos.y += (c.y - pos.y) * .35 }
    escova.classList.toggle('is-visivel', !!mira || (p > .005 && p < .97))
  } else escova.classList.toggle('is-visivel', !!mira)
  const antes = pos.x
  if (mira) { pos.x += (mira.x - pos.x) * .5; pos.y += (mira.y - pos.y) * .5 }
  giro += (limita((pos.x - antes) * .5, -14, 14) - giro) * .15
  const k = boca.clientWidth / L
  escova.style.transform = `translate(${pos.x * k - escova.clientWidth / 2}px, ${pos.y * k - escova.clientHeight * .09}px) rotate(${-32 + giro}deg)`

  if (particulas.length) {
    bolhas.clearRect(0, 0, L, A)
    particulas = particulas.filter((b) => (b.t -= .014) > 0)
    for (const b of particulas) {
      b.y += b.v
      const r = b.r * Math.min(1, (1 - b.t) * 8)
      bolhas.globalAlpha = Math.min(1, b.t * 2.2)
      bolhas.fillStyle = '#fff'; bolhas.beginPath(); bolhas.arc(b.x, b.y, r, 0, 7); bolhas.fill()
      bolhas.strokeStyle = '#C9DCF2'; bolhas.lineWidth = 1.2; bolhas.stroke()
    }
    bolhas.globalAlpha = 1
    if (!particulas.length) bolhas.clearRect(0, 0, L, A)
  }
}

/* Mapa da boca ------------------------------------------------------------- */
const svg = $('.boca-svg'), ficha = $('.boca-ficha'), resposta = $('.boca-resposta')
let idade = 'adulto', arcadas = [], escolhido = null
const intro = $('.boca-intro').textContent

function desenharBoca() {
  arcadas = dentes(idade)
  const esc = idade === 'crianca' ? 1.12 : .87
  const banda = (nome) => {
    const lado = (l) => arcadas.filter((d) => d.arcada === nome && d.lado === l)
    const p = [...lado('direito').reverse(), ...lado('esquerdo')], fim = p.at(-1)
    // Curva que passa pelo meio de cada par de dentes, para a gengiva não fazer quina.
    return `M${p[0].x} ${p[0].y}` + p.slice(0, -1).map((d, i) => `Q${d.x} ${d.y} ${(d.x + p[i + 1].x) / 2} ${(d.y + p[i + 1].y) / 2}`).join('') + `L${fim.x} ${fim.y}`
  }
  svg.innerHTML = `<defs><radialGradient id="esmalte" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#F7F9FC"/><stop offset="1" stop-color="#DDE3EC"/></radialGradient></defs>
    <g transform="scale(${esc})">${['superior', 'inferior'].map((a) => `<path class="gengiva" d="${banda(a)}"/><path class="gengiva dentro" d="${banda(a)}"/>`).join('')}
    ${arcadas.map((d, i) => `<g class="dente" role="button" tabindex="${i ? -1 : 0}" aria-pressed="false" aria-label="${d.nome}, número ${d.fdi}" data-i="${i}" style="--i:${i}" transform="translate(${d.x} ${d.y}) rotate(${d.r + (d.arcada === 'inferior' ? 180 : 0)})"><g class="corpo"><path class="casca" d="${contorno(d)}"/><path class="sulco" d="${sulcos(d)}"/><ellipse class="marca m-mancha" cx="${d.w * .08}" cy="0" rx="${d.w * .26}" ry="${d.d * .22}"/><path class="marca m-trinca" d="M${-d.w * .08} ${-d.d * .5}l${d.w * .14} ${d.d * .22}l${-d.w * .2} ${d.d * .16}l${d.w * .22} ${d.d * .26}l${-d.w * .1} ${d.d * .32}"/><g class="marca m-frio"><circle r="${d.w * .75}"/><path d="M0-2.400V2.400M-2.100-1.200L2.100 1.200M-2.100 1.200L2.100-1.200"/></g><path class="marca m-brilho" d="M0-2.800Q.4-.4 2.800 0Q.4.4 0 2.800Q-.4.4-2.800 0Q-.4-.4 0-2.800Z"/></g></g>`).join('')}</g>
    <text class="boca-lado" x="-32" y="1">direita</text><text class="boca-lado" x="32" y="1">esquerda</text>`
  if (!calmo) { svg.classList.remove('troca'); void svg.clientWidth; svg.classList.add('troca') }
}

function escolherDente(i, focar) {
  const d = arcadas[i]
  if (!d) return
  escolhido = d
  $$('.dente', svg).forEach((g, k) => {
    const sim = k === i
    g.classList.toggle('is-ativo', sim); g.setAttribute('aria-pressed', sim); g.setAttribute('tabindex', sim ? 0 : -1); g.removeAttribute('data-marca')
    if (sim) { g.parentNode.append(g); if (focar) g.focus({ preventScroll: true }) }
  })
  ficha.hidden = false; resposta.hidden = true
  $('.boca-dente b').textContent = d.fdi
  $('.boca-dente span').textContent = d.nome
  $('.boca-queixas').replaceChildren(...queixasDoDente(queixas[idade], d).map((q) => {
    const b = document.createElement('button')
    b.type = 'button'; b.textContent = q.rotulo; b.setAttribute('aria-pressed', 'false')
    b.addEventListener('click', () => responder(q, b))
    return b
  }))
}

function responder(q, botao) {
  $$('.boca-queixas button').forEach((b) => b.setAttribute('aria-pressed', b === botao))
  $('.dente.is-ativo', svg)?.setAttribute('data-marca', q.marca)
  const a = atendimentos.find((x) => x.id === q.atendimento)
  $('p', resposta).textContent = q.texto
  const link = $('.botao', resposta)
  link.dataset.add = a.id; link.textContent = `Anotar: ${a.nome}, ${formatarTempo(a.minutos)}`
  resposta.hidden = false
}

svg.addEventListener('click', (e) => { const g = e.target.closest('.dente'); if (g) escolherDente(+g.dataset.i) })
svg.addEventListener('keydown', (e) => {
  const g = e.target.closest('.dente')
  if (!g) return
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return escolherDente(+g.dataset.i, true) }
  const passo = { ArrowRight: 1, ArrowLeft: -1, ArrowUp: 'superior', ArrowDown: 'inferior' }[e.key]
  if (!passo) return
  e.preventDefault()
  const atual = arcadas[+g.dataset.i]
  const naTela = (arc) => arcadas.map((d, i) => ({ d, i })).filter((o) => o.d.arcada === arc).sort((a, b) => (a.d.lado === b.d.lado ? (a.d.lado === 'direito' ? b.d.posicao - a.d.posicao : a.d.posicao - b.d.posicao) : (a.d.lado === 'direito' ? -1 : 1)))
  const fila = naTela(typeof passo === 'string' ? passo : atual.arcada)
  const onde = naTela(atual.arcada).findIndex((o) => o.d === atual)
  const alvo = fila[limita(onde + (typeof passo === 'string' ? 0 : passo), 0, fila.length - 1)].i
  $$('.dente', svg).forEach((x) => x.setAttribute('tabindex', +x.dataset.i === alvo ? 0 : -1))
  $(`.dente[data-i="${alvo}"]`, svg).focus({ preventScroll: true })
})
$$('[data-idade]').forEach((b) => b.addEventListener('click', () => {
  if (b.dataset.idade === idade) return
  idade = b.dataset.idade
  $$('[data-idade]').forEach((x) => x.setAttribute('aria-pressed', x === b))
  ficha.hidden = true; escolhido = null
  $('.boca-intro').textContent = idade === 'crianca' ? 'São 20 dentes de leite, e cada um guarda o lugar de um permanente. Toque no que preocupa.' : intro
  desenharBoca()
}))
desenharBoca()

/* A limpeza vista da cadeira -------------------------------------------------- */
const cadeira = $('#cadeira'), maos = $$('.mao'), teto = $('.cadeira-teto'), luz = $('.cadeira-luz')
const [palpebraCima, palpebraBaixo] = $$('.cadeira-palpebra'), chamada = $('#t-cadeira'), legenda = $('.cadeira-legenda'), gotas = $('.cadeira-gotas')
const total = passos.reduce((s, p) => s + p.minutos, 0)
let passoAtual = -1
gotas.innerHTML = Array.from({ length: 16 }, (_, i) => {
  const t = 14 + (i * 37 % 46), x = (i * 61 + 7) % 96, y = (i * 43 + 11) % 90
  return `<i style="left:${x}%;top:${y}%;width:${t}px;height:${t * 1.12}px"></i>`
}).join('')
const pingos = [...gotas.children]

function mostrarPasso(i) {
  if (i === passoAtual) return
  passoAtual = i
  if (i < 0) return
  const p = passos[i], falta = total - passos.slice(0, i).reduce((s, x) => s + x.minutos, 0)
  $('.cadeira-falta').textContent = falta ? `Faltam ${falta} min` : 'Terminou'
  $('h3', legenda).textContent = p.titulo
  $('.cadeira-texto').textContent = p.texto
  const [ouve, sente] = $$('dd', legenda)
  ouve.textContent = p.ouve; sente.textContent = p.sente
}

// Cada instrumento trabalha do seu jeito enquanto está em cena.
const trabalho = [
  (t) => [Math.sin(t * 1.1) * 10, Math.cos(t * .9) * 7, Math.sin(t * .8) * 1.6],
  (t) => [Math.sin(t * 1.3) * 14 + Math.sin(t * 70) * .9, Math.cos(t * 1.7) * 8, 0],
  (t) => [Math.cos(t * 6) * 6, Math.sin(t * 6) * 6, 0],
  (t) => [Math.sin(t * 3.2) * 20, Math.sin(t * 1.6) * 9, 0],
  (t) => [Math.sin(t * 1.2) * 18, Math.cos(t * 1.2) * 5, Math.sin(t * 1.2) * 1.5],
  (t) => [0, Math.sin(t * 1.4) * 6, Math.sin(t * .9) * 1.2],
]

function quadroCadeira(agora) {
  const r = cadeira.getBoundingClientRect(), h = innerHeight
  if (r.top > h || r.bottom < 0) return
  const p = limita(-r.top / (r.height - h)), t = agora / 1000
  const abre = suave((h * .55 - r.top) / (h * .62))
  palpebraCima.style.transform = `translateY(${-abre * 101}%)`
  palpebraBaixo.style.transform = `translateY(${abre * 101}%)`
  teto.style.transform = `scale(${1.1 - p * .1}) translateY(${Math.sin(t * .7) * .35}%)`
  luz.style.opacity = .62 + Math.sin(t * 1.3) * .05 - suave((p - .82) / .1) * .4
  const some = suave((p - .035) / .035)
  chamada.style.opacity = 1 - some; chamada.style.transform = `translateY(${-some * 30}px)`

  let atual = -1
  passos.forEach((passo, i) => {
    const entra = suave((p - passo.at + .055) / .05)
    const sai = i < passos.length - 1 ? suave((p - passos[i + 1].at + .075) / .05) : 0
    const k = entra * (1 - sai), m = maos[i]
    if (p >= passo.at - .035) atual = i
    m.style.visibility = k > .002 ? 'visible' : 'hidden'
    if (k <= .002) return
    const [x, y, g] = trabalho[i](t), fora = 1 - k
    const dx = i === 3 || i === 5 ? 0 : fora * 70, dy = fora * (i === 3 ? 220 : i === 5 ? 110 : 80)
    m.style.transform = `translate(${dx}%, ${dy}%) translate(${x}px, ${y}px) rotate(${g + (i === 3 || i === 5 ? 0 : fora * 16)}deg)`
  })
  mostrarPasso(atual)
  legenda.style.opacity = atual < 0 ? 0 : Math.min(...passos.slice(1).map((q) => limita(Math.abs(p - q.at + .035) / .014)), limita((p - passos[0].at + .035) / .02))
  const molhado = suave((p - passos[1].at) / .03) * (1 - suave((p - passos[2].at + .03) / .05))
  gotas.style.visibility = molhado > .01 ? 'visible' : 'hidden'
  if (molhado > .01) pingos.forEach((g, i) => { g.style.transform = `translateY(${(p - passos[1].at) * (300 + i * 60)}px) scale(${suave(molhado * 2.4 - i * .09)})` })
}

/* Régua do medo ------------------------------------------------------------------ */
const secaoMedo = $('#medo'), regua = $('#medo-n')
function mostrarMedo(n) {
  secaoMedo.style.setProperty('--m', n / 10)
  secaoMedo.classList.toggle('is-tenso', n >= 5)
  secaoMedo.classList.toggle('is-tremendo', n >= 9)
  $('output', secaoMedo).textContent = n
  const f = respostaAoMedo(n, faixasDeMedo)
  const h = $('.medo-resposta h3')
  if (h.textContent !== f.titulo) { h.textContent = f.titulo; $('.medo-resposta p').textContent = f.texto }
}
if (medo !== null) regua.value = medo
mostrarMedo(+regua.value)
regua.addEventListener('input', () => {
  medo = +regua.value; mostrarMedo(medo); salvarMedo(armazenamento, medo)
  $('[data-whatsapp]').href = linkWhatsApp(consulta, atendimentos, medo)
})

/* Um laço só para tudo que se mexe --------------------------------------------------- */
let aberturaVisivel = true
new IntersectionObserver(([e]) => { aberturaVisivel = e.isIntersecting }).observe(escove)
requestAnimationFrame(function quadro(agora) {
  if (aberturaVisivel) quadroEscova(agora)
  if (!calmo) quadroCadeira(agora)
  requestAnimationFrame(quadro)
})
