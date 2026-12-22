// Destinos, quartos e passeios fictícios. Valores em centavos, por pessoa quando não disser outra coisa.
// maximas: temperatura máxima média de cada mês, aproximada. temporada: a = alta, m = média, b = baixa.
export const destinos = [
  {
    id: 'noronha', nome: 'Noronha', completo: 'Fernando de Noronha', pais: 'Brasil', sigla: 'FEN', voo: 289000,
    resumo: 'Mar que parece vidro, dois morros gêmeos e tartaruga passando do lado do pé.',
    maximas: [30, 30, 30, 30, 30, 29, 28, 28, 29, 29, 30, 30], temporada: 'aambbmammmma',
    chegada: 'Desembarque, pousada e o primeiro mergulho antes do sol descer.',
    volta: 'Café com vista, última olhada nos dois morros e voo para casa.',
    livre: 'Sem hora marcada. Praia, rede e peixe na brasa.',
    passeios: [
      { id: 'mergulho', nome: 'Mergulho com cilindro', horas: '3 h', preco: 62000, texto: 'Batismo com instrutor, até 12 metros, com água clara do começo ao fim.' },
      { id: 'barco', nome: 'Volta de barco na ilha', horas: '4 h', preco: 34000, texto: 'As praias vistas do mar, com parada para nadar e golfinho no caminho.' },
      { id: 'trilha', nome: 'Trilha ao amanhecer', horas: '2 h', preco: 18000, texto: 'Sobe no escuro, chega no mirante junto com o sol. Vale o despertador.' },
      { id: 'tartarugas', nome: 'Nado com tartarugas', horas: '2 h', preco: 21000, texto: 'Máscara, colete e um guia que sabe onde elas tomam café.' },
    ],
  },
  {
    id: 'bariloche', nome: 'Bariloche', completo: 'Bariloche', pais: 'Argentina', sigla: 'BRC', voo: 246000,
    resumo: 'Neve até a janela, lago azul-escuro e chocolate quente como item de primeira necessidade.',
    maximas: [22, 22, 18, 14, 9, 6, 5, 7, 10, 14, 17, 20], temporada: 'mmbbbaaambbm',
    chegada: 'Casaco na mão, traslado até o centro e o primeiro chocolate quente.',
    volta: 'Última foto do lago, malas no carro e voo para casa.',
    livre: 'Sem hora marcada. Lareira, vitrine de chocolate e neve pela janela.',
    passeios: [
      { id: 'esqui', nome: 'Primeira aula de esqui', horas: '4 h', preco: 78000, texto: 'Botas, esquis e professor paciente. Cair faz parte do pacote.' },
      { id: 'teleferico', nome: 'Teleférico até o topo', horas: '2 h', preco: 24000, texto: 'A cabine sobe devagar e o lago inteiro aparece lá embaixo.' },
      { id: 'chocolate', nome: 'Oficina de chocolate', horas: '2 h', preco: 19000, texto: 'Você tempera, recheia e leva a caixa. Se ela durar até o hotel.' },
      { id: 'lago', nome: 'Barco pelo lago', horas: '5 h', preco: 36000, texto: 'Bosque, ilha e montanha com neve dos dois lados.' },
    ],
  },
  {
    id: 'lisboa', nome: 'Lisboa', completo: 'Lisboa', pais: 'Portugal', sigla: 'LIS', voo: 468000,
    resumo: 'Ladeira, azulejo, bonde amarelo e um pastel de nata a cada esquina.',
    maximas: [15, 16, 19, 20, 23, 26, 28, 29, 27, 23, 18, 15], temporada: 'bbmmmaaaambm',
    chegada: 'Traslado, mala no quarto e o primeiro pastel de nata ainda morno.',
    volta: 'Um café curto, um último miradouro e voo para casa.',
    livre: 'Sem hora marcada. Perder-se na ladeira é o programa.',
    passeios: [
      { id: 'bonde', nome: 'Bonde pelas ladeiras', horas: '3 h', preco: 14000, texto: 'Sobe rangendo, vira onde não cabe e para nos melhores miradouros.' },
      { id: 'nata', nome: 'Aula de pastel de nata', horas: '2 h', preco: 32000, texto: 'Massa, creme, forno alto. Come-se tudo no final, com canela.' },
      { id: 'fado', nome: 'Noite de fado', horas: '3 h', preco: 41000, texto: 'Luz baixa, guitarra portuguesa e jantar. Silêncio, que se vai cantar.' },
      { id: 'palacio', nome: 'Palácio de Sintra', horas: 'Dia inteiro', preco: 47000, texto: 'Um castelo vermelho e amarelo no alto da serra, como desenho de criança.' },
    ],
  },
  {
    id: 'marrakech', nome: 'Marrakech', completo: 'Marrakech', pais: 'Marrocos', sigla: 'RAK', voo: 532000,
    resumo: 'Muralha cor de barro, pátio com fonte e o deserto logo depois da última esquina.',
    maximas: [18, 20, 23, 25, 29, 33, 37, 37, 32, 28, 23, 19], temporada: 'mmaaabbbmaam',
    chegada: 'Traslado até o portão da medina e chá de hortelã no pátio.',
    volta: 'Última volta no mercado, especiaria na mala e voo para casa.',
    livre: 'Sem hora marcada. Mercado, terraço e chá de hortelã.',
    passeios: [
      { id: 'camelo', nome: 'Deserto de camelo', horas: '5 h', preco: 39000, texto: 'Fim de tarde nas dunas, jantar em tenda e céu com estrela demais.' },
      { id: 'balao', nome: 'Voo de balão', horas: '4 h', preco: 118000, texto: 'Decola antes do sol. Lá de cima, o deserto e a serra com neve juntos.' },
      { id: 'tagine', nome: 'Cozinha no pátio', horas: '4 h', preco: 28000, texto: 'Compra no mercado, prepara o tagine e almoça o que fez.' },
      { id: 'hammam', nome: 'Banho hammam', horas: '2 h', preco: 26000, texto: 'Vapor, sabão preto e toalha quente. Você sai outra pessoa.' },
    ],
  },
]

// diaria: por quarto (até duas pessoas), antes do ajuste de cada destino e da temporada.
export const quartos = [
  { id: 'pousada', nome: 'Pousada', diaria: 42000, texto: 'Madeira, manta de algodão e café feito por quem mora ali. A janela abre inteira.' },
  { id: 'hotel', nome: 'Hotel de charme', diaria: 78000, texto: 'Cama grande, luz boa e recepção que resolve. Perto de tudo, longe do barulho.' },
  { id: 'suite', nome: 'Suíte com banheira', diaria: 146000, texto: 'A banheira fica na frente da janela. É por isso que ela custa mais.' },
]
