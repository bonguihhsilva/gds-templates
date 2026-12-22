// Motor do palco: uma tela fixa atrás da página com névoa simulada e frascos de vidro.
// A página diz onde cada coisa está (em pixels da janela); aqui só se desenha.
import * as N from './nevoa.mjs'
import { FRASCO } from './vidro.mjs'

const raiz = new URL('../', import.meta.url)
export const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const mistura = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const limita = (v, a, b) => Math.min(b, Math.max(a, v))

const receita = (p) => ({
  caixa: p.frasco.caixa, tipo: p.frasco.tipo, tampa: p.frasco.tampa, tampaTipo: p.frasco.tampaTipo,
  tampaCor: rgb(p.frasco.tampaCor), mat: p.frasco.mat, liquido: rgb(p.frasco.liquido), cheio: [p.frasco.cheio], tinta: [1, .96, .9],
})

export function criarAmbiente(tela, { perfume, pequeno = false, dprMax = 1.5 } = {}) {
  const gl = tela.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', preserveDrawingBuffer: false })
  if (!gl || !(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'))) return null

  // Programas -------------------------------------------------------------
  const compila = (tipo, fonte) => { const s = gl.createShader(tipo); gl.shaderSource(s, fonte); gl.compileShader(s); return s }
  const programa = (v, f) => {
    const p = gl.createProgram(), a = compila(gl.VERTEX_SHADER, v), b = compila(gl.FRAGMENT_SHADER, f)
    gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'p'); gl.bindAttribLocation(p, 0, 'g'); gl.linkProgram(p)
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`${gl.getShaderInfoLog(b) || gl.getShaderInfoLog(a) || gl.getProgramInfoLog(p)}`)
    const u = {}
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const nome = gl.getActiveUniform(p, i).name
      u[nome.replace('[0]', '')] = gl.getUniformLocation(p, nome)
    }
    return { p, u }
  }
  let P
  try {
    P = {
      vel: programa(N.VERTICE, N.VELOCIDADE), div: programa(N.VERTICE, N.DIVERGENCIA), pre: programa(N.VERTICE, N.PRESSAO),
      gra: programa(N.VERTICE, N.GRADIENTE), den: programa(N.VERTICE, N.DENSIDADE), com: programa(N.VERTICE, N.COMPOSICAO),
      fra: programa(N.VERTICE, FRASCO), cop: programa(N.VERTICE, N.COPIA), got: programa(N.GOTAS_V, N.GOTAS_F),
    }
  } catch (erro) { console.warn('Palco 3D indisponível:', erro.message); return null }

  const quad = gl.createVertexArray(); gl.bindVertexArray(quad)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const vaoGotas = gl.createVertexArray(); gl.bindVertexArray(vaoGotas)
  const bufGotas = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufGotas)
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)

  // Alvos -----------------------------------------------------------------
  const alvo = (w, h, interno, formato, tipo) => {
    const tex = gl.createTexture(), fbo = gl.createFramebuffer()
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, interno, w, h, 0, formato, tipo, null)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT)
    return { tex, fbo, w, h, solta() { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo) } }
  }
  const meio = (w, h) => alvo(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT)
  const par = (w, h) => { let a = meio(w, h), b = meio(w, h); return { w, h, get le() { return a }, get esc() { return b }, troca() { [a, b] = [b, a] }, solta() { a.solta(); b.solta() } } }
  let vel, den, pre, div, cena, vidros = []
  let W = 1, H = 1, dpr = 1, escala = 1, aspecto = 1
  const cor8 = (w, h) => alvo(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE)

  function medir() {
    const w = tela.clientWidth, h = tela.clientHeight
    if (!w || !h || (w === W && Math.abs(h - H) < 2)) return
    // No celular a barra do navegador muda a altura a toda hora: só refaz a simulação se a largura mudar.
    const refaz = w !== W || !vel || Math.abs(h - H) > H * .25
    W = w; H = h; aspecto = W / H; dpr = Math.min(devicePixelRatio || 1, dprMax)
    tela.width = Math.round(W * dpr); tela.height = Math.round(H * dpr)
    if (!refaz) return
    for (const x of [vel, den, pre, div, cena]) x?.solta()
    const base = pequeno ? 88 : 120, tinta = pequeno ? 288 : 440
    const dim = (n) => aspecto > 1 ? [Math.round(n * aspecto), n] : [n, Math.round(n / aspecto)]
    vel = par(...dim(base)); pre = par(...dim(base)); div = meio(...dim(base)); den = par(...dim(tinta))
    cena = cor8(Math.round(W * .5), Math.round(H * .5))
  }

  // Texturas --------------------------------------------------------------
  const textura = () => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v)
    return t
  }
  const fotos = new Map()
  function foto(url) {
    if (fotos.has(url)) return fotos.get(url)
    const f = { tex: textura(), w: 16, h: 9, pronta: 0 }
    fotos.set(url, f)
    const img = new Image(); img.decoding = 'async'
    f.promessa = new Promise((ok) => {
      img.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, f.tex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); f.w = img.naturalWidth; f.h = img.naturalHeight; f.carregada = true; ok()
      }
      img.onerror = ok
    })
    img.src = new URL(url, raiz)
    return f
  }

  // Estado ----------------------------------------------------------------
  const canais = [0, 1].map(() => ({ foto: null, foco: [.5, .5], pig: rgb(perfume.pigmento) }))
  const nuvens = [0, 1].map(() => ({ x: W * .7, y: H * .5, w: 10, h: 10, nivel: 0 }))
  const jatos = [0, 1].map((i) => ({ t: 0, x: 0, y: 0, dx: 1, dy: 0, forca: 0, canal: i, tinta: 1 }))
  let fundo = rgb(perfume.fundo), fundoAlvo = fundo, tempo = 0, abrigos = []
  const vazio = textura()
  const novoFrasco = (p) => ({
    de: receita(p), para: receita(p), t: 1, x: 0, y: 0, alt: 0, opaco: 0, lado: 1, tampa: 0, aberto: 0, aperto: 0, giro: [-.32, .03], impulso: 0,
    onda: [0, 0], vOnda: [0, 0], ultimoX: null, texto: vazio, textoCanvas: null, tinta: [1, .97, .9], alvo: null,
  })
  const frascos = [novoFrasco(perfume), novoFrasco(perfume)]
  const entre = (f) => { const e = f.t * f.t * (3 - 2 * f.t), r = {}; for (const k in f.para) r[k] = mistura(f.de[k], f.para[k], e); return r }

  const gotas = []
  const dados = new Float32Array(260 * 4)

  // Desenho ---------------------------------------------------------------
  let unidade = 0
  const usar = (pr, dest) => {
    gl.useProgram(pr.p); unidade = 0
    gl.bindFramebuffer(gl.FRAMEBUFFER, dest ? dest.fbo : null)
    gl.viewport(0, 0, dest ? dest.w : tela.width, dest ? dest.h : tela.height)
    return pr.u
  }
  const tex = (loc, t) => { if (loc) { gl.activeTexture(gl.TEXTURE0 + unidade); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(loc, unidade++) } }
  const pinta = () => { gl.bindVertexArray(quad); gl.drawArrays(gl.TRIANGLES, 0, 3) }

  function simular(dt) {
    gl.disable(gl.BLEND)
    const jv = [], fv = [], fd = [], texel = [1 / vel.w, 1 / vel.h]
    for (const j of jatos) {
      const on = j.t > 0 ? Math.min(1, j.t * 6) : 0
      const treme = Math.sin(tempo * 31) * .10
      const c = Math.cos(treme), s = Math.sin(treme), k = (430 * j.forca * vel.h) / 120
      jv.push(j.x / W, 1 - j.y / H, .0011, on)
      fv.push((j.dx * c - j.dy * s) * k, -(j.dx * s + j.dy * c) * k, 0)
      const q = 9 * dt * j.forca * j.tinta; fd.push(j.canal ? 0 : q, j.canal ? q : 0, 0)
    }
    let u = usar(P.vel, vel.esc)
    tex(u.uVel, vel.le.tex); tex(u.uDens, den.le.tex)
    gl.uniform2fv(u.uTexel, texel); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uT, tempo); gl.uniform1f(u.uAspecto, aspecto)
    gl.uniform4fv(u.uJato, jv); gl.uniform3fv(u.uForca, fv); pinta(); vel.troca()
    u = usar(P.div, div); tex(u.uVel, vel.le.tex); gl.uniform2fv(u.uTexel, texel); pinta()
    gl.useProgram(P.pre.p)
    for (let i = 0, n = pequeno ? 10 : 14; i < n; i++) {
      u = usar(P.pre, pre.esc); tex(u.uP, pre.le.tex); tex(u.uDiv, div.tex); gl.uniform2fv(u.uTexel, texel); pinta(); pre.troca()
    }
    u = usar(P.gra, vel.esc); tex(u.uP, pre.le.tex); tex(u.uVel, vel.le.tex); gl.uniform2fv(u.uTexel, texel); pinta(); vel.troca()
    u = usar(P.den, den.esc); tex(u.uVel, vel.le.tex); tex(u.uDens, den.le.tex)
    gl.uniform2fv(u.uTexel, texel); gl.uniform1f(u.uDt, dt); gl.uniform1f(u.uT, tempo); gl.uniform1f(u.uAspecto, aspecto); gl.uniform2fv(u.uSome, nuvens.map((n) => n.some ?? .42))
    gl.uniform4fv(u.uJato, jv); gl.uniform3fv(u.uForca, fd)
    gl.uniform4fv(u.uNuvem, nuvens.flatMap((n) => [n.x / W, 1 - n.y / H, n.w / W, n.h / H]))
    gl.uniform2fv(u.uNivel, nuvens.map((n) => n.nivel)); pinta(); den.troca()
  }

  const corte = (c) => {
    if (!c.foto) return [1, 1, 0, 0]
    const r = c.foto.w / c.foto.h, sx = r > aspecto ? aspecto / r : 1, sy = r > aspecto ? 1 : r / aspecto
    return [sx, sy, limita(c.foco[0] - sx / 2, 0, 1 - sx), limita(1 - c.foco[1] - sy / 2, 0, 1 - sy)]
  }
  function compor(dest) {
    const u = usar(P.com, dest), [a, b] = canais
    tex(u.uDens, den.le.tex); tex(u.uFotoA, a.foto?.tex ?? vazio); tex(u.uFotoB, b.foto?.tex ?? vazio)
    gl.uniform2f(u.uTexel, 1 / den.w, 1 / den.h); gl.uniform2f(u.uTela, W, H); gl.uniform3fv(u.uFundo, fundo)
    gl.uniform3fv(u.uPigA, a.pig); gl.uniform3fv(u.uPigB, b.pig); gl.uniform4fv(u.uCorteA, corte(a)); gl.uniform4fv(u.uCorteB, corte(b))
    const ab = new Float32Array(24); abrigos.slice(0, 6).forEach((r, i) => ab.set([r.x + r.w / 2, H - r.y - r.h / 2, r.w / 2, r.h / 2], i * 4))
    gl.uniform4fv(u.uAbrigo, ab); gl.uniform1f(u.uVeu, pequeno ? 60 : 110); gl.uniform1f(u.uT, tempo)
    gl.uniform1f(u.uTemA, a.foto?.pronta ?? 0); gl.uniform1f(u.uTemB, b.foto?.pronta ?? 0); pinta()
  }

  const JX = 1.18, JY = 1.69                       // metade da janela vista pelo raymarching
  function desenharFrasco(f, i) {
    if (f.opaco < .01 || f.alt < 8) return
    const un = f.alt / 2                           // px por unidade: alt = altura de 2 unidades
    const r = entre(f), lx = JX * un * 2, ly = JY * un * 2
    const x0 = f.x - lx / 2, yBase = f.y + f.alt / 2 // o fundo do frasco encosta em yBase
    const baixo = yBase + .34 * un, y0 = baixo - ly
    if (x0 > W || x0 + lx < 0 || y0 > H || baixo < 0) return
    const q = [x0 / W, 1 - baixo / H, lx / W, ly / H]
    const w = Math.max(8, Math.min(1400, Math.round(lx * Math.max(dpr, 1.6) * Math.max(.7, escala) / 16) * 16)), h = Math.round(w * JY / JX)
    if (!vidros[i] || vidros[i].w !== w) { vidros[i]?.solta(); vidros[i] = cor8(w, h) }
    gl.disable(gl.BLEND)
    let u = usar(P.fra, vidros[i])
    tex(u.uCena, cena.tex); tex(u.uTexto, f.texto)
    gl.uniform4fv(u.uQuadro, q); gl.uniform2f(u.uJanela, JX, JY)
    gl.uniform3fv(u.uCaixa, r.caixa); gl.uniform4fv(u.uTipo, r.tipo); gl.uniform3fv(u.uTampaDim, r.tampa); gl.uniform3fv(u.uTampaTipo, f.t < .5 ? f.de.tampaTipo : f.para.tampaTipo)
    gl.uniform3fv(u.uTampaCor, r.tampaCor); gl.uniform2fv(u.uTampaMat, r.mat); gl.uniform3fv(u.uLiq, r.liquido); gl.uniform3fv(u.uFundo, fundo); gl.uniform3fv(u.uTexCor, f.tinta)
    gl.uniform2fv(u.uGiro, f.giro); gl.uniform2fv(u.uOnda, f.onda); gl.uniform1f(u.uCheio, r.cheio[0])
    gl.uniform1f(u.uTampa, f.aberto); gl.uniform1f(u.uAperto, f.aperto); gl.uniform1f(u.uEspelho, f.lado); gl.uniform1f(u.uPx, 2 * JX / w * 1.6); gl.uniform1f(u.uOpaco, f.opaco); gl.uniform1f(u.uSombra, 1)
    pinta()
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    u = usar(P.cop, null)
    gl.viewport(Math.round(x0 * dpr), Math.round((H - baixo) * dpr), Math.round(lx * dpr), Math.round(ly * dpr))
    tex(u.uTex, vidros[i].tex); pinta(); gl.disable(gl.BLEND)
  }
  function desenharGotas() {
    if (!gotas.length) return
    gotas.forEach((g, i) => dados.set([g.x, g.y, g.r, Math.min(1, g.v * 3)], i * 4))
    const u = usar(P.got, null)
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.uniform2f(u.uTela, W, H); gl.uniform1f(u.uDpr, dpr); gl.uniform3fv(u.uCor, mistura(canais[jatos[0].canal].pig, [1, 1, 1], .75))
    gl.bindVertexArray(vaoGotas); gl.bindBuffer(gl.ARRAY_BUFFER, bufGotas)
    gl.bufferData(gl.ARRAY_BUFFER, dados.subarray(0, gotas.length * 4), gl.DYNAMIC_DRAW)
    gl.drawArrays(gl.POINTS, 0, gotas.length); gl.disable(gl.BLEND)
  }

  // Animação --------------------------------------------------------------
  function mover(dt) {
    tempo += dt
    fundo = mistura(fundo, fundoAlvo, 1 - Math.exp(-dt * 4.2))
    for (const c of canais) if (c.foto?.carregada) c.foto.pronta = Math.min(1, c.foto.pronta + dt * 2.5)
    for (const f of frascos) {
      f.t = Math.min(1, f.t + dt / 1.1)
      f.tampa = Math.max(0, f.tampa - dt)
      f.aberto += ((f.tampa > 0 ? 1 : 0) - f.aberto) * (1 - Math.exp(-dt * (f.tampa > 0 ? 9 : 4)))
      f.aperto += ((f.jato > 0 ? 1 : 0) - f.aperto) * (1 - Math.exp(-dt * 22)); f.jato = Math.max(0, (f.jato ?? 0) - dt)
      // o líquido é uma mola puxada pelo movimento do frasco
      const vx = f.ultimoX == null ? 0 : (f.x - f.ultimoX) / Math.max(f.alt, 60); f.ultimoX = f.x
      const puxo = [limita(vx * 34 + f.impulso * 1.1, -6, 6), 0]; f.impulso *= Math.exp(-dt * 5)
      for (let n = 0, k = Math.max(1, Math.ceil(dt / .008)), h = dt / k; n < k; n++) for (const e of [0, 1]) {
        f.vOnda[e] += (-90 * f.onda[e] - 2.6 * f.vOnda[e] + puxo[e] * 9) * h; f.onda[e] = limita(f.onda[e] + f.vOnda[e] * h, -.42, .42)
      }
      if (f.alvo) { f.giro[0] += (f.alvo[0] - f.giro[0]) * (1 - Math.exp(-dt * 5)); f.giro[1] += (f.alvo[1] - f.giro[1]) * (1 - Math.exp(-dt * 5)) }
    }
    for (const [i, j] of jatos.entries()) {
      j.t = Math.max(0, j.t - dt)
      if (j.t > 0 && j.tinta) for (let n = 0; n < 3 && gotas.length < 250; n++) {
        const a = Math.atan2(j.dy, j.dx) + (Math.random() - .5) * .75, v = (420 + Math.random() * 900) * j.forca
        gotas.push({ x: j.x, y: j.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.2 + Math.random() * 3.2, v: .5 + Math.random() * .7, i })
      }
    }
    for (let i = gotas.length - 1; i >= 0; i--) {
      const g = gotas[i], k = Math.exp(-dt * 3.4)
      g.vx *= k; g.vy = g.vy * k + 90 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.v -= dt
      if (g.v <= 0) gotas.splice(i, 1)
    }
  }
  function passo(dt) { medir(); mover(dt); simular(dt) }
  function desenhar() {
    medir(); compor(cena); compor(null)
    frascos.forEach(desenharFrasco); desenharGotas()
  }

  // Laço com resolução que se ajusta ao aparelho --------------------------
  let rodando = false, antes = 0, lento = 16, subidas = 0, quadro = null
  function laco(agora) {
    if (!rodando) return
    requestAnimationFrame(laco)
    const dt = Math.min(.034, Math.max(.001, (agora - antes) / 1000)); const real = agora - antes; antes = agora
    if (real < 200) { lento += (real - lento) * .06; if (lento > 24 && escala > .5) { escala = Math.max(.5, escala - .14); lento = 17 }
      // engasgo passageiro não condena a página à resolução baixa
      else if (lento < 11 && escala < 1 && subidas < 3) { escala = Math.min(1, escala + .28); subidas++; lento = 17 } }
    quadro?.(dt); passo(dt); desenhar()
  }
  tela.addEventListener('webglcontextlost', (e) => { e.preventDefault(); rodando = false; tela.dispatchEvent(new CustomEvent('palco-perdido')) })

  return {
    gl, frascos, nuvens, canais,
    get largura() { return W }, get altura() { return H },
    aoQuadro(fn) { quadro = fn },
    iniciar() { if (rodando) return; rodando = true; antes = performance.now(); requestAnimationFrame(laco) },
    parar() { rodando = false },
    passo, desenhar, medir, foto, vidro: (i) => vidros[i],
    fundo(h, ja) { fundoAlvo = rgb(h); if (ja) fundo = fundoAlvo },
    abrigar(l) { abrigos = l },
    canal(i, { foto: url, foco, pigmento }) { const c = canais[i]; c.foto = url ? foto(url) : null; if (foco) c.foco = foco; if (pigmento) c.pig = rgb(pigmento) },
    vestir(i, p, ja) { const f = frascos[i]; f.de = entre(f); f.para = receita(p); f.t = ja ? 1 : 0; f.impulso += .9 },
    // O ponteiro mexe na névoa sem soltar perfume.
    mexer(x, y, dx, dy) {
      const j = jatos[1], n = Math.hypot(dx, dy); if ((j.t > 0 && j.tinta) || n < 1) return
      Object.assign(j, { t: .12, x, y, dx: dx / n, dy: dy / n, forca: limita(n / 34, .05, .7), tinta: 0 })
    },
    // Escreve na face da frente. O texto encolhe até caber.
    gravar(i, linha, cor, menor = '') {
      const f = frascos[i], c = f.textoCanvas ??= document.createElement('canvas'); c.width = 768; c.height = 384
      const x = c.getContext('2d'); x.clearRect(0, 0, 768, 384); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'
      let t = 128; const fonte = () => `400 ${t}px "Bodoni Moda", Kalnia, Georgia, serif`
      x.font = fonte(); while (x.measureText(linha).width > 610 && t > 40) { t -= 6; x.font = fonte() }
      x.fillText(linha, 384, menor ? 165 : 192)
      if (menor) { x.font = '500 34px "Schibsted Grotesk", system-ui, sans-serif'; x.fillText(menor, 384, 165 + t * .5 + 52) }
      if (f.texto === vazio) f.texto = textura()
      gl.bindTexture(gl.TEXTURE_2D, f.texto); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      if (cor) f.tinta = rgb(cor)
    },
    bico(i) { const f = frascos[i], un = f.alt / 2, r = entre(f); return [f.x + .13 * un * f.lado, f.y + f.alt / 2 - (2 * r.caixa[1] + .25) * un] },
    // Aperta a válvula na direção de um ponto da tela.
    borrifar(i, alvoX, alvoY, { dur = .42, forca = 1, canal = i } = {}) {
      const f = frascos[i], [x, y] = this.bico(i), dx = alvoX - x, dy = alvoY - y, n = Math.hypot(dx, dy) || 1
      Object.assign(jatos[i], { t: dur, x: x + dx / n * 16, y: y + dy / n * 16, dx: dx / n, dy: dy / n, forca, canal, tinta: 1 })
      f.tampa = 4; f.jato = dur; f.impulso -= .5 * f.lado
    },
  }
}
