// Mapa da boca: posição, número (notação FDI) e nome de cada dente. Medidas em milímetros.
const ADULTO = {
  nomes: ['Incisivo central', 'Incisivo lateral', 'Canino', 'Primeiro pré-molar', 'Segundo pré-molar', 'Primeiro molar', 'Segundo molar', 'Siso'],
  tipos: ['incisivo', 'incisivo', 'canino', 'premolar', 'premolar', 'molar', 'molar', 'molar'],
  superior: { larguras: [8.6, 6.8, 7.6, 7, 6.8, 10.2, 9.6, 8.6], fundos: [6.6, 6, 7.8, 9, 9, 11, 10.8, 9.6], meia: 27 },
  inferior: { larguras: [5.6, 6, 6.9, 7, 7.2, 11, 10.4, 9.6], fundos: [5.8, 6, 7.4, 7.8, 8.2, 10.4, 10, 9.4], meia: 25 },
  quadrantes: [1, 2, 3, 4],
}
const CRIANCA = {
  nomes: ['Incisivo central', 'Incisivo lateral', 'Canino', 'Primeiro molar', 'Segundo molar'],
  tipos: ['incisivo', 'incisivo', 'canino', 'molar', 'molar'],
  superior: { larguras: [6.8, 5.6, 6.8, 7.6, 9.2], fundos: [5.4, 5, 6.2, 8.4, 9.6], meia: 21 },
  inferior: { larguras: [4.8, 5, 6, 8.2, 9.8], fundos: [4.6, 4.8, 5.8, 7.6, 9], meia: 19.5 },
  quadrantes: [5, 6, 7, 8],
}

// Ponto e ângulo a uma distância `s` do centro, andando sobre um quarto de elipse.
function noArco(meia, altura, s) {
  let andou = 0, x = 0, y = 0
  for (let t = 0; t <= Math.PI / 2; t += 0.002) {
    const nx = meia * Math.sin(t), ny = altura * (1 - Math.cos(t))
    andou += Math.hypot(nx - x, ny - y); x = nx; y = ny
    if (andou >= s) return { x, y, a: Math.atan2(altura * Math.sin(t), meia * Math.cos(t)) }
  }
  return { x, y: y + s - andou, a: Math.PI / 2 }
}

export function dentes(idade) {
  const b = idade === 'crianca' ? CRIANCA : ADULTO
  const altura = idade === 'crianca' ? 26 : 40, folga = idade === 'crianca' ? 13 : 12
  const lista = []
  for (const arcada of ['superior', 'inferior']) {
    const { larguras, fundos, meia } = b[arcada], cima = arcada === 'superior'
    for (const lado of ['direito', 'esquerdo']) {
      // O lado direito da pessoa fica à esquerda de quem olha, como na ficha do dentista.
      const sinal = lado === 'direito' ? -1 : 1
      const q = b.quadrantes[cima ? (sinal < 0 ? 0 : 1) : (sinal < 0 ? 3 : 2)]
      let s = 0
      const comprimento = larguras.reduce((t, w) => t + w, 0)
      const fundo = noArco(meia, altura, comprimento).y
      larguras.forEach((w, i) => {
        const p = noArco(meia, altura, s + w / 2); s += w
        const y = fundo + folga - p.y
        lista.push({
          fdi: q * 10 + i + 1, posicao: i + 1, tipo: b.tipos[i], arcada, lado, w, d: fundos[i],
          nome: `${b.nomes[i]} ${arcada} ${lado}${idade === 'crianca' ? ', de leite' : ''}`,
          x: +(sinal * p.x).toFixed(2), y: +((cima ? -1 : 1) * y).toFixed(2),
          r: +((cima ? 1 : -1) * sinal * p.a * 180 / Math.PI).toFixed(1),
        })
      })
    }
  }
  return lista
}

// Contorno visto de cima, com a face da bochecha para o alto (y negativo).
export function contorno({ tipo, w, d }) {
  const a = w / 2 * .95, b = d / 2
  if (tipo === 'incisivo') return `M${-a} ${-b * .3}C${-a} ${-b} ${a} ${-b} ${a} ${-b * .3}C${a} ${b * .5} ${a * .5} ${b} 0 ${b}C${-a * .5} ${b} ${-a} ${b * .5} ${-a} ${-b * .3}Z`
  if (tipo === 'canino') return `M${-a} 0C${-a} ${-b * .7} ${-a * .4} ${-b} 0 ${-b}C${a * .4} ${-b} ${a} ${-b * .7} ${a} 0C${a} ${b * .6} ${a * .5} ${b} 0 ${b}C${-a * .5} ${b} ${-a} ${b * .6} ${-a} 0Z`
  if (tipo === 'premolar') return `M${-a} ${-b * .3}C${-a} ${-b * 1.05} ${a} ${-b * 1.05} ${a} ${-b * .3}C${a * .86} 0 ${a * .95} ${b * .3} ${a * .8} ${b * .6}C${a * .5} ${b * 1.1} ${-a * .5} ${b * 1.1} ${-a * .8} ${b * .6}C${-a * .95} ${b * .3} ${-a * .86} 0 ${-a} ${-b * .3}Z`
  return `M${-a} ${-b * .45}C${-a} ${-b * 1.05} ${-a * .2} ${-b * 1.08} 0 ${-b * .9}C${a * .2} ${-b * 1.08} ${a} ${-b * 1.05} ${a} ${-b * .45}C${a * .9} 0 ${a} ${b * .2} ${a * .94} ${b * .5}C${a * .85} ${b * 1.05} ${a * .2} ${b * 1.05} 0 ${b * .92}C${-a * .2} ${b * 1.05} ${-a * .85} ${b * 1.05} ${-a * .94} ${b * .5}C${-a} ${b * .2} ${-a * .9} 0 ${-a} ${-b * .45}Z`
}

export function sulcos({ tipo, w, d }) {
  const a = w / 2, b = d / 2
  if (tipo === 'incisivo') return `M${-a * .55} ${-b * .15}Q0 ${-b * .4} ${a * .55} ${-b * .15}`
  if (tipo === 'canino') return `M0 ${-b * .5}V${b * .4}`
  if (tipo === 'premolar') return `M${-a * .5} ${b * .05}Q0 ${b * .25} ${a * .5} ${b * .05}`
  return `M${-a * .6} ${b * .05}Q${-a * .2} ${b * .2} 0 0Q${a * .2} ${-b * .2} ${a * .6} 0M${-a * .1} ${-b * .55}Q${a * .08} ${-b * .2} 0 0Q${-a * .1} ${b * .3} ${a * .05} ${b * .6}`
}

export const queixasDoDente = (lista, dente) => lista.filter((q) => (!q.so || q.so.includes(dente.posicao)) && !q.fora?.includes(dente.posicao))
