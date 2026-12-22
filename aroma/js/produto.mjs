// Página de produto: o mesmo palco com um perfume só. Cosméticos usam foto e não carregam o palco.
import { $, gravar, produtoDe } from './base.mjs'
import { limparGravacao } from './carrinho.mjs'
import { perfumes } from './perfumes.mjs'

const id = document.body.dataset.produto, perfume = perfumes.find((p) => p.id === id)
const campo = $('[data-gravacao]')
if (perfume) {
  const { criarPalco } = await import('./palco.mjs')
  const palco = criarPalco(perfume, { roteiro: { produto: { nivel: 1 } } })
  const escrever = () => { const t = campo?.value.trim(); palco?.amb.gravar(0, t || perfume.nome, perfume.tinta, t ? perfume.nome : '') }
  campo?.addEventListener('input', () => { const t = limparGravacao(campo.value); if (t !== campo.value) campo.value = t; gravar(id, t); escrever() })
  $('[data-borrifar]')?.addEventListener('click', () => palco?.borrifar())
  if (palco) {
    palco.mostrar({ ...perfume.memoria, pigmento: perfume.pigmento })
    Promise.allSettled([document.fonts.load('400 80px Kalnia', 'Âm'), document.fonts.load('400 80px "Bodoni Moda"', '7')]).then(escrever)
    Promise.race([palco.amb.foto(perfume.memoria.foto).promessa, new Promise((r) => setTimeout(r, 2500))]).then(() => setTimeout(() => palco.borrifar(), 600))
    window.__loja = palco
  }
} else if (!produtoDe(id)) console.warn('Produto não encontrado', id)
