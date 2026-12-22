// Liga o HTML ao motor: cada [data-cena] tem lugares vazios ([data-frasco], [data-nuvem]) e o palco
// desenha exatamente em cima deles, passando de uma cena para a outra conforme a rolagem.
import { criarAmbiente } from './ambiente.mjs'
import { $, $$, limita, quieto } from './base.mjs'

const suave = (t) => t * t * (3 - 2 * t)
const entre = (a, b, t) => a + (b - a) * t

export function criarPalco(perfume, { roteiro = {}, aoTrocar } = {}) {
  const tela = $('#palco'), raiz = document.documentElement
  const semPalco = () => { raiz.classList.remove('palco'); raiz.classList.add('sem-palco'); return null }
  if (!tela || quieto) return semPalco()
  const amb = criarAmbiente(tela, { perfume, pequeno: innerWidth < 821, dprMax: innerWidth < 821 ? 2 : 1.5 })
  if (!amb) return semPalco()
  raiz.classList.add('palco'); amb.medir()

  const cenas = $$('[data-cena]').map((el) => ({ el, id: el.id || 'produto', frasco: $('[data-frasco]', el), frasco2: $('[data-frasco2]', el), nuvem: $('[data-nuvem]', el), ...roteiro[el.id || 'produto'] }))
  const estado = { ativo: 0, cena: cenas[0], abertura: 0, aberta: 0, giro: [-.32, .03], perfume, solta: 0 }
  // a névoa desvia do texto, sem contar o respiro acima dele
  const abrigos = $$('[data-abrigo]').map((el) => ({ el, topo: 0 }))
  const medirAbrigos = () => abrigos.forEach((a) => { a.topo = parseFloat(getComputedStyle(a.el).paddingTop) || 0 })
  medirAbrigos(); addEventListener('resize', medirAbrigos)

  // Troca a foto do canal livre; o antigo se dissolve enquanto o novo entra.
  function mostrar({ foto, foco = [.5, .5], pigmento }) {
    const c = amb.canais[estado.ativo]
    if (c.url === foto) return
    if (c.url) estado.ativo = 1 - estado.ativo
    const n = amb.canais[estado.ativo]; n.url = foto; amb.canal(estado.ativo, { foto, foco, pigmento })
  }
  const caixa = (el) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width / 2, h: r.height / 2 } }
  const naTela = (r) => r.y + r.h > -300 && r.y - r.h < innerHeight + 300

  function posicionar(dt) {
    const H = innerHeight
    let i = 0; for (let k = 1; k < cenas.length; k++) if (cenas[k].el.getBoundingClientRect().top < H * .86) i = k
    const b = cenas[i], a = cenas[i - 1], topo = b.el.getBoundingClientRect().top
    const t = a ? suave(limita((H * .86 - topo) / (H * .62))) : 1
    const atual = t > .5 || !a ? b : a
    if (atual !== estado.cena) { estado.cena = atual; aoTrocar?.(atual) }
    // frascos
    for (const [k, nome] of [[0, 'frasco'], [1, 'frasco2']]) {
      const f = amb.frascos[k], pb = b[nome] && caixa(b[nome]), pa = a?.[nome] && caixa(a[nome])
      // sem frasco na cena vizinha, ele entra ou sai junto com a rolagem
      const para = pb ?? pa, de = pa ?? pb
      if (!para) { f.opaco = 0; continue }
      const alt = (p) => p.h * 2
      f.x = entre(de.x, para.x, t); f.y = entre(de.y, para.y, t); f.alt = entre(alt(de), alt(para), t)
      f.opaco = naTela({ y: f.y, h: f.alt }) ? 1 : 0; f.lado = k ? -1 : 1
      const g = estado.arrasto === k ? estado.alvo : [(k ? .32 : estado.giro[0]) + Math.sin(performance.now() / 2600 + k) * .05, estado.giro[1]]
      f.alvo = g
    }
    // névoa
    const ra = a?.nuvem && caixa(a.nuvem), rb = b.nuvem && caixa(b.nuvem), q = ra && rb ? t : 1, r0 = rb ?? ra
    const n = { x: entre((ra ?? r0).x, r0.x, q), y: entre((ra ?? r0).y, r0.y, q), w: entre((ra ?? r0).w, r0.w, q), h: entre((ra ?? r0).h, r0.h, q) }
    const nivel = entre(a?.nivel ?? b.nivel ?? 1, b.nivel ?? 1, t)
    estado.abertura += (estado.aberta - estado.abertura) * (1 - Math.exp(-dt * 1.6))
    amb.nuvens.forEach((c, k) => { Object.assign(c, n); const on = k === estado.ativo; c.nivel = on ? nivel * estado.abertura : 0; c.some = on ? .34 : 1.7 })
    atual.quadro?.(dt, estado)
    amb.abrigar(abrigos.map(({ el, topo }) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + topo, w: r.width, h: r.height - topo } }).filter((r) => r.w && r.y + r.h > -40 && r.y < H + 40))
  }
  amb.aoQuadro(posicionar)

  // Borrifar: na direção do centro da névoa ou de onde a pessoa tocou
  function borrifar(x, y, k = 0) {
    const n = amb.nuvens[estado.ativo]
    amb.borrifar(k, x ?? n.x, y ?? n.y - n.h * .2, { canal: k ? 1 - estado.ativo : estado.ativo, dur: .5, forca: innerWidth < 821 ? .75 : 1 })
    estado.aberta = 1; if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(18)
  }

  // Girar o frasco com o dedo ou o mouse; toque simples aperta a válvula
  for (const [k, sel] of [[0, '[data-frasco]'], [1, '[data-frasco2]']]) for (const el of $$(sel)) {
    let x0 = 0, y0 = 0, andou = 0
    el.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; andou = 0; estado.arrasto = k; estado.base = [...amb.frascos[k].giro]; estado.alvo = estado.base; el.setPointerCapture?.(e.pointerId) })
    el.addEventListener('pointermove', (e) => {
      if (estado.arrasto !== k) return
      andou = Math.max(andou, Math.hypot(e.clientX - x0, e.clientY - y0)); estado.alvo = [estado.base[0] + (e.clientX - x0) * .012, limita(estado.base[1] + (e.clientY - y0) * .004, -.3, .4)]
      amb.frascos[k].impulso = limita((e.movementX || 0) * .09, -2, 2)
    })
    const solta = () => { if (estado.arrasto === k) estado.arrasto = null }
    el.addEventListener('pointerup', solta); el.addEventListener('pointercancel', solta)
    el.addEventListener('click', (e) => { e.stopPropagation(); if (andou < 6) borrifar(undefined, undefined, k) })
  }
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && estado.arrasto == null) amb.mexer(e.clientX, e.clientY, e.movementX, e.movementY) }, { passive: true })

  document.addEventListener('visibilitychange', () => document.hidden ? amb.parar() : amb.iniciar())
  tela.addEventListener('palco-perdido', semPalco)
  posicionar(.016)
  if (!new URLSearchParams(location.search).has('parado')) amb.iniciar()
  return { amb, estado, mostrar, borrifar, cenas, posicionar }
}
