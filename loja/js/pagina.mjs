// Página inicial: um perfume ativo muda cor, frasco, lembrança e textos de todas as cenas.
import { $, $$, limita, quieto, produtoDe, levar, gravar, avisar } from './base.mjs'
import { formatar, precoDe, limparGravacao, linkWhatsApp } from './carrinho.mjs'
import { perfumes, perfumeDe, parDe, proporcao } from './perfumes.mjs'
import { criarPalco } from './palco.mjs'

const raiz = document.documentElement
let perfume = perfumes[0], camadas = { a: 'ambar', b: 'rosa', dose: 40 }, etapa = 0, nome = ''
const lembranca = (p) => ({ ...p.memoria, pigmento: p.pigmento })

// Cenas ------------------------------------------------------------------
const roteiro = {
  borrife: { nivel: 1 },
  pele: { nivel: 1, quadro: naPele },
  fitas: { nivel: .8 },
  camadas: { nivel: 1, quadro: emCamadas },
  gravacao: { nivel: .85 },
  amostras: { nivel: 0 },
}
const palco = criarPalco(perfume, { roteiro, aoTrocar: vestirCena })

function vestirCena(cena) {
  if (!palco) return
  const { amb } = palco
  if (cena.id === 'pele') palco.mostrar(etapa < 3 ? { ...perfume.notas[etapa], pigmento: perfume.pigmento } : { ...perfume.notas[2], pigmento: perfume.pigmento })
  else palco.mostrar(lembranca(perfume))
  if (cena.id === 'camadas') porSegundo()
  const letras = cena.id === 'gravacao'
  amb.gravar(0, letras ? (nome.trim() || 'seu nome') : perfume.nome, perfume.tinta, letras ? perfume.nome : '')
}

function vestir(id, { rolagem = false } = {}) {
  const anterior = perfume.chave
  perfume = perfumeDe(id); const p = produtoDe(perfume.id)
  raiz.style.setProperty('--fundo', perfume.fundo); raiz.style.setProperty('--tinta', perfume.tinta); raiz.style.setProperty('--pigmento', perfume.pigmento)
  $('meta[name=theme-color]').content = perfume.fundo
  for (const b of $$('[data-perfume]')) b.setAttribute('aria-pressed', b.dataset.perfume === id)
  const textos = {
    preco: p.available ? formatar(precoDe(p)) : 'esgotado', memoria: perfume.memoria.texto, nome: perfume.nome, frase: perfume.frase, familia: perfume.familia,
    quando: perfume.quando, fixacao: `${perfume.fixacao} horas`, volume: `${p.volumeMl} ml`,
  }
  for (const [k, v] of Object.entries(textos)) for (const el of $$(`[data-t=${k}]`)) el.textContent = v
  const cheio = $('[data-t=precoCheio]'); cheio.replaceChildren()
  if (!p.available) cheio.textContent = 'Esgotado'
  else { if (p.offerPrice) { const s = document.createElement('s'); s.textContent = formatar(p.price); cheio.append(s, ' ') } cheio.append(formatar(precoDe(p))) }
  $('[data-t=link]').href = `produto/${perfume.slug}/`
  for (const b of $$('[data-levar]')) { b.dataset.levar = perfume.id; b.disabled = !p.available }
  for (const i of $$('[data-img-frasco]')) i.src = `img/frasco-${perfume.chave}.webp`
  $('[data-memoria]').src = perfume.memoria.foto
  $$('[data-tempo]').forEach((li, i) => {
    const n = perfume.notas[i]
    if (n) { $('[data-frase]', li).textContent = n.frase; escrever($('h2', li), n.nome); $('img', li).src = n.foto }
    else $('[data-hora]', li).textContent = `${perfume.fixacao} horas`
  })
  for (const b of $$('.ficha [data-levar]')) b.hidden = !p.available
  $('[data-avise]').hidden = p.available
  $('[data-avise]').href = linkWhatsApp(`Olá! Me avisem quando o ${p.name} voltar para a loja.`)
  $('[data-camada=a]').value = camadas.a = perfume.chave
  if (camadas.b === perfume.chave && anterior !== perfume.chave) trocarSegundo(anterior)
  misturar()
  if (!palco) return
  palco.amb.fundo(perfume.fundo); palco.amb.vestir(0, perfume); palco.amb.gravar(1, perfumeDe(camadas.b).nome, perfume.tinta); vestirCena(palco.estado.cena)
  if (!rolagem) setTimeout(borrifar, 420)
  adiantar()
}

// As fotos das notas chegam antes da rolagem
const adiantar = () => setTimeout(() => perfume.notas.forEach((n) => palco?.amb.foto(n.foto)), 1800)

// 1. Borrife --------------------------------------------------------------
const abertura = $('#borrife'); let some
function borrifar(x, y) {
  palco?.borrifar(typeof x === 'number' ? x : undefined, y)
  abertura.classList.add('cheiro'); clearTimeout(some); some = setTimeout(() => abertura.classList.remove('cheiro'), 1500)
}
// sem névoa (movimento reduzido ou sem WebGL), o borrifador passa para o próximo perfume
$('[data-borrifar]').addEventListener('click', () => palco ? borrifar() : vestir(perfumes[(perfumes.indexOf(perfume) + 1) % perfumes.length].id))
abertura.addEventListener('click', (e) => { if (!e.target.closest('button, a')) borrifar(e.clientX, e.clientY) })
for (const b of $$('[data-perfume]')) b.addEventListener('click', () => { vestir(b.dataset.perfume); b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: quieto ? 'auto' : 'smooth' }) })

// 2. Na pele --------------------------------------------------------------
function escrever(h, texto) {
  if (h.dataset.texto === texto) return
  h.dataset.texto = texto; h.setAttribute('aria-label', texto); h.style.setProperty('--letras', Math.max(7, texto.length))
  h.replaceChildren(...[...texto].map((l, i) => { const s = document.createElement('i'); s.ariaHidden = 'true'; s.textContent = l === ' ' ? '\u00a0' : l; s.style.setProperty('--s', ((i * 7919) % 13) / 13); return s }))
}
const pele = $('#pele'), tempos = $$('[data-tempo]'), passado = $('[data-passado]')
function naPele() {
  const r = pele.getBoundingClientRect(), p = limita(-r.top / (r.height - innerHeight)), f = Math.min(3.999, p * 4), n = Math.floor(f), t = f - n
  passado.setAttribute('width', 1000 * p)
  if (n !== etapa) { etapa = n; tempos.forEach((li, i) => li.classList.toggle('ativo', i === n)); vestirCena(palco.estado.cena); palco.estado.aberta = 1 }
  const { ativo } = palco.estado
  palco.amb.nuvens[ativo].nivel *= n === 3 ? .42 - .4 * t : 1 - .3 * t * t
  if (n === 3) palco.amb.nuvens[ativo].some = .9 + 1.2 * t
  // o nome da nota perde peso e as letras sobem como vapor
  const h = $('h2', tempos[n]), entra = n || r.top < 0 ? limita(t / .12) : 1, sai = n === 3 ? 0 : limita((t - .74) / .26)
  h.style.fontWeight = Math.round(680 - 560 * limita((t - .05) / .8) - (n === 3 ? 100 : 0))
  for (const l of h.children) {
    const s = +l.style.getPropertyValue('--s'), e = limita(sai * 1.7 - s * .7), c = limita(entra * 1.6 - s * .6)
    l.style.transform = `translate(${(s - .4) * e * 26}px, ${(1 - c) * 26 - e * (50 + 60 * s)}px) rotate(${(s - .5) * e * 24}deg)`
    l.style.opacity = c * (1 - e); l.style.filter = e > .02 ? `blur(${e * 7}px)` : ''
  }
}

// 4. Camadas --------------------------------------------------------------
const mesa = $('#camadas')
function porSegundo() {
  const b = perfumeDe(camadas.b), k = 1 - palco.estado.ativo, c = palco.amb.canais[k]
  if (c.url !== b.memoria.foto) { c.url = b.memoria.foto; palco.amb.canal(k, lembranca(b)) }
}
function trocarSegundo(chave) {
  $('[data-camada=b]').value = camadas.b = chave
  const b = perfumeDe(chave); palco?.amb.vestir(1, b); palco?.amb.gravar(1, b.nome, perfume.tinta)
}
function misturar() {
  const par = parDe(camadas.a, camadas.b), a = perfumeDe(camadas.a), b = perfumeDe(camadas.b), d = proporcao(camadas.dose)
  $('[data-par]').textContent = par ? par[0] : 'Dose dupla'
  $('[data-par-frase]').textContent = par ? par[1] : 'O mesmo perfume duas vezes. Escolha outro para misturar.'
  $('[data-dose-texto]').textContent = `${a.curto} ${d.a}, ${b.curto} ${d.b}`
  $('[data-dose]').setAttribute('aria-valuetext', `${d.a} de ${a.nome}, ${d.b} de ${b.nome}`)
  mesa.style.setProperty('--cor-a', a.pigmento); mesa.style.setProperty('--cor-b', b.pigmento)
  for (const i of $$('[data-img-frasco2]')) i.src = `img/frasco-${b.chave}.webp`
}
function emCamadas(dt, estado) {
  const { nuvens } = palco.amb, A = nuvens[estado.ativo], B = nuvens[1 - estado.ativo], q = camadas.dose / 100, { x, w, y, h } = A
  const corte = x - w + 2 * w * (1 - q), base = A.nivel || estado.abertura
  Object.assign(A, { x: (x - w + corte) / 2, w: Math.max(2, (corte - x + w) / 2 * 1.12), nivel: q < 1 ? base : 0 })
  Object.assign(B, { x: (x + w + corte) / 2, w: Math.max(2, (x + w - corte) / 2 * 1.12), y, h, nivel: q > 0 ? base : 0, some: .34 })
}
for (const s of $$('[data-camada]')) s.addEventListener('change', () => {
  camadas[s.dataset.camada] = s.value
  if (s.dataset.camada === 'a') { vestir(perfumeDe(s.value).id, { rolagem: true }); palco?.borrifar() }
  else { trocarSegundo(s.value); misturar(); if (palco) { porSegundo(); palco.borrifar(undefined, undefined, 1) } }
})
$('[data-dose]').addEventListener('input', (e) => { camadas.dose = +e.target.value; misturar() })
$('[data-dose]').addEventListener('change', () => { palco?.borrifar(); setTimeout(() => palco?.borrifar(undefined, undefined, 1), 160) })

// 5. Gravação --------------------------------------------------------------
const campo = $('[data-gravacao]')
campo.addEventListener('input', () => {
  const limpo = limparGravacao(campo.value); if (limpo !== campo.value) campo.value = limpo
  nome = limpo; $('[data-letras]').textContent = [...nome].length
  palco?.amb.gravar(0, nome.trim() || 'seu nome', perfume.tinta, perfume.nome)
})
$('[data-levar-gravado]').addEventListener('click', () => {
  if (!nome.trim()) { campo.focus(); avisar('Escreva o nome que vai no vidro'); return }
  if (!produtoDe(perfume.id).available) { avisar(`${perfume.nome} está esgotado. Escolha outra fita.`); return }
  gravar(perfume.id, nome); levar(perfume.id, { quieta: true }); avisar(`${perfume.nome} com “${nome.trim()}” foi para a sacola`)
})

// Início -------------------------------------------------------------------
$$('[data-tempo] h2').forEach((h) => escrever(h, h.textContent.trim()))
misturar()
if (palco) {
  const b = perfumeDe(camadas.b)
  palco.amb.vestir(1, b, true); palco.mostrar(lembranca(perfume))
  Promise.allSettled([document.fonts.load('400 80px Kalnia', 'Âm'), document.fonts.load('400 80px "Bodoni Moda"', '7')]).then(() => { vestirCena(palco.estado.cena); palco.amb.gravar(1, b.nome, perfume.tinta) })
  // a primeira borrifada é da página, para quem só rola entender o que o frasco faz
  Promise.race([palco.amb.foto(perfume.memoria.foto).promessa, new Promise((r) => setTimeout(r, 2500))]).then(() => setTimeout(borrifar, 700))
  adiantar(); window.__loja = palco
}
