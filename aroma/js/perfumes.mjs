// O que cada perfume tem de próprio: cores, frasco, lembrança e notas. A página inteira muda com ele.
// Frasco em unidades do raymarching: caixa = metade das medidas do corpo; tipo = [canto, cilindro, disco, facetado].
export const perfumes = [
  {
    id: 'ex1', slug: 'noite-de-ambar', chave: 'ambar', nome: 'Noite de Âmbar', curto: 'Âmbar',
    fundo: '#2A1420', tinta: '#FFE3C2', pigmento: '#E8872B',
    memoria: { foto: 'img/memoria-ambar.webp', foco: [.5, .6], texto: 'Uma sacada acesa, depois do jantar.' },
    frasco: { caixa: [.6, .72, .33], tipo: [.17, 0, 0, 0], tampa: [.27, .24, .27], tampaTipo: [1, 0, .02], tampaCor: '#15090D', mat: [0, .05], liquido: '#F09A2E', cheio: .84 },
    familia: 'Oriental', quando: 'Noite, frio, casaco no encosto da cadeira.', fixacao: 8,
    frase: 'Começa cítrico e termina em resina quente.',
    notas: [
      { foto: 'img/nota-bergamota.webp', nome: 'Bergamota', frase: 'Casca verde, amarga e brilhante. Some antes de você sair de casa.' },
      { foto: 'img/nota-jasmim.webp', nome: 'Jasmim', frase: 'A flor abre quando a pele esquenta. É a parte que os outros elogiam.' },
      { foto: 'img/nota-ambar.webp', nome: 'Âmbar', frase: 'Resina doce, lenta. Fica no cachecol até o dia seguinte.' },
    ],
  },
  {
    id: 'ex2', slug: 'brisa-clara', chave: 'brisa', nome: 'Brisa Clara', curto: 'Brisa',
    fundo: '#E7F0CF', tinta: '#173A2C', pigmento: '#BFD42F',
    memoria: { foto: 'img/memoria-brisa.webp', foco: [.62, .5], texto: 'Um terraço de limoeiros, dez da manhã.' },
    frasco: { caixa: [.37, .86, .37], tipo: [.1, 1, 0, 0], tampa: [.3, .2, .3], tampaTipo: [0, 0, .03], tampaCor: '#C79F6C', mat: [0, .8], liquido: '#DDE86A', cheio: .88 },
    familia: 'Cítrica', quando: 'Manhã, calor, camisa branca.', fixacao: 4,
    frase: 'Limão espremido na hora, com sombra de árvore.',
    notas: [
      { foto: 'img/nota-limao.webp', nome: 'Limão', frase: 'Ácido e alegre, como abrir a janela. Dura o tempo do elevador.' },
      { foto: 'img/nota-cha.webp', nome: 'Chá verde', frase: 'A folha molhada segura o frescor pelo resto da manhã.' },
      { foto: 'img/nota-cedro.webp', nome: 'Cedro', frase: 'Madeira seca e limpa, bem perto da pele.' },
    ],
  },
  {
    id: 'ex3', slug: 'oud-do-deserto', chave: 'oud', nome: 'Oud do Deserto', curto: 'Oud',
    fundo: '#A83A1A', tinta: '#FFF0DF', pigmento: '#5A180F',
    memoria: { foto: 'img/memoria-oud.webp', foco: [.78, .6], texto: 'Uma tenda acesa, o sol acabou de ir.' },
    frasco: { caixa: [.56, .74, .4], tipo: [.05, 0, 0, 1], tampa: [.27, .24, .27], tampaTipo: [0, 2, .02], tampaCor: '#D9A648', mat: [1, .14], liquido: '#9A2B12', cheio: .82 },
    familia: 'Amadeirada', quando: 'Festa, noite longa, pouca gente perto.', fixacao: 12,
    frase: 'Madeira escura e fumaça, com uma rosa no meio.',
    notas: [
      { foto: 'img/nota-acafrao.webp', nome: 'Açafrão', frase: 'Metálico e quente. Avisa que o perfume chegou.' },
      { foto: 'img/nota-rosa.webp', nome: 'Rosa', frase: 'Aparece depois do especiado e tira a dureza da madeira.' },
      { foto: 'img/nota-oud.webp', nome: 'Oud', frase: 'Fumaça e madeira úmida. Atravessa a noite e o banho.' },
    ],
  },
  {
    id: 'ex4', slug: 'rosa-de-areia', chave: 'rosa', nome: 'Rosa de Areia', curto: 'Rosa',
    fundo: '#F1BFB6', tinta: '#571022', pigmento: '#C92F55',
    memoria: { foto: 'img/memoria-rosa.webp', foco: [.4, .5], texto: 'Uma roseira no muro quente, fim de tarde.' },
    frasco: { caixa: [.7, .7, .27], tipo: [.1, 0, 1, 0], tampa: [.2, .19, .2], tampaTipo: [0, 0, .05], tampaCor: '#F3D9CE', mat: [0, .3], liquido: '#F2708C', cheio: .8 },
    familia: 'Floral', quando: 'Tarde, primeiro encontro, vestido leve.', fixacao: 6,
    frase: 'Rosa de jardim, sem nada de talco.',
    notas: [
      { foto: 'img/nota-bergamota.webp', nome: 'Bergamota', frase: 'Uma luz verde no começo, só para apresentar a flor.' },
      { foto: 'img/nota-rosa.webp', nome: 'Rosa', frase: 'Pétala com orvalho. Toma conta de tudo por umas três horas.' },
      { foto: 'img/nota-baunilha.webp', nome: 'Baunilha', frase: 'Fava seca, sem açúcar. É o que resta no travesseiro.' },
    ],
  },
  {
    id: 'ex5', slug: 'atelier-numero-7', chave: 'sete', nome: 'Número 7', curto: 'Sete',
    fundo: '#C6D1D6', tinta: '#14212B', pigmento: '#4F6F8A',
    memoria: { foto: 'img/memoria-sete.webp', foco: [.42, .5], texto: 'Uma casa de concreto na beira do lago.' },
    frasco: { caixa: [.56, .56, .5], tipo: [.05, 0, 0, 0], tampa: [.34, .2, .32], tampaTipo: [0, 1, .012], tampaCor: '#8D9294', mat: [0, 1], liquido: '#7FA6C4', cheio: .8 },
    familia: 'Amadeirada', quando: 'Trabalho, chuva, silêncio.', fixacao: 9,
    frase: 'Frio na entrada, incenso na saída.',
    notas: [
      { foto: 'img/nota-pimenta.webp', nome: 'Pimenta-rosa', frase: 'Pica e esfria ao mesmo tempo. Dura um quarteirão.' },
      { foto: 'img/nota-iris.webp', nome: 'Íris', frase: 'Pó de raiz, elegante e distante. O centro do perfume.' },
      { foto: 'img/nota-incenso.webp', nome: 'Incenso', frase: 'Brasa quase apagada. Cheira a lugar alto e vazio.' },
    ],
  },
  {
    id: 'ex6', slug: 'couro-e-figo', chave: 'figo', nome: 'Couro e Figo', curto: 'Figo',
    fundo: '#1E382B', tinta: '#E9F0C9', pigmento: '#7A3B78',
    memoria: { foto: 'img/memoria-figo.webp', foco: [.42, .6], texto: 'Uma poltrona de couro debaixo da figueira.' },
    frasco: { caixa: [.68, .66, .42], tipo: [.41, 0, 0, 0], tampa: [.25, .2, .25], tampaTipo: [0, 0, .06], tampaCor: '#7A4424', mat: [0, .7], liquido: '#A86FA0', cheio: .84 },
    familia: 'Oriental', quando: 'Outono, livro, vinho aberto cedo demais.', fixacao: 9,
    frase: 'Fruta madura sobre couro gasto.',
    notas: [
      { foto: 'img/nota-figo.webp', nome: 'Figo', frase: 'Leite da folha e polpa doce. Verde por fora, vermelho por dentro.' },
      { foto: 'img/nota-jasmim.webp', nome: 'Jasmim', frase: 'Entra escondido, só para arredondar a fruta.' },
      { foto: 'img/nota-couro.webp', nome: 'Couro', frase: 'Sela usada, quente do sol. Vai ficando mais seu a cada hora.' },
    ],
  },
]
export const perfumeDe = (id) => perfumes.find((p) => p.id === id || p.chave === id) ?? perfumes[0]

// Quinze pares possíveis em camadas. A chave usa a ordem da lista acima.
export const pares = {
  'ambar+brisa': ['Fim de tarde na praia', 'O limão tira o peso do âmbar. Vira um oriental de verão.'],
  'ambar+oud': ['Duas resinas', 'Denso e escuro. Uma borrifada de cada já enche a sala.'],
  'ambar+rosa': ['Rosa caramelada', 'A flor ganha calda. O par mais fácil de gostar.'],
  'ambar+sete': ['Lareira com chuva', 'Quente de perto, frio de longe.'],
  'ambar+figo': ['Sobremesa de adulto', 'Fruta, couro e baunilha. Para depois das dez.'],
  'brisa+oud': ['Sombra no deserto', 'O cítrico abre espaço dentro da madeira.'],
  'brisa+rosa': ['Jardim regado', 'Verde, molhado e leve. Bom para o trabalho.'],
  'brisa+sete': ['Lençol no varal', 'Limpo sem cheirar a sabão.'],
  'brisa+figo': ['Pomar de manhã', 'Folha de figo e limão. Quase nada de couro.'],
  'oud+rosa': ['O clássico árabe', 'Rosa e oud andam juntos há séculos. Comece por este.'],
  'oud+sete': ['Templo de pedra', 'Só fumaça e silêncio. Para quem já tem perfume demais.'],
  'oud+figo': ['Baú de viagem', 'Couro, madeira e fruta seca.'],
  'rosa+sete': ['Batom antigo', 'Íris e rosa fazem maquiagem de penteadeira.'],
  'rosa+figo': ['Geleia de pétalas', 'Doce, vermelho e um pouco sujo.'],
  'sete+figo': ['Biblioteca', 'Couro, pó de íris e madeira encerada.'],
}
const ordem = perfumes.map((p) => p.chave)
export const parDe = (a, b) => {
  const [x, y] = [a, b].sort((m, n) => ordem.indexOf(m) - ordem.indexOf(n))
  return pares[`${x}+${y}`] ?? null
}
export const proporcao = (v) => {
  const b = Math.round(Math.min(100, Math.max(0, v)) / 20), a = 5 - b
  const n = (q) => `${q} ${q === 1 ? 'borrifada' : 'borrifadas'}`
  return { a, b, texto: !b ? `${n(a)}, sem mistura` : !a ? `${n(b)}, sem mistura` : `${n(a)} e ${n(b)}` }
}
