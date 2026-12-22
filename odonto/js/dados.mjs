// Atendimentos fictícios. Tempo em minutos; de propósito, a página não divulga preço.
export const atendimentos = [
  { id: 'limpeza', nome: 'Check-up e limpeza', minutos: 40 },
  { id: 'alinhadores', nome: 'Avaliação para alinhadores', minutos: 30 },
  { id: 'clareamento', nome: 'Avaliação para clareamento', minutos: 30 },
  { id: 'primeira-escova', nome: 'Consulta de 0 a 5 anos', minutos: 30 },
  { id: 'segunda-escova', nome: 'Consulta de 6 a 12 anos', minutos: 30 },
  { id: 'escova-adulta', nome: 'Consulta de adulto', minutos: 40 },
  { id: 'restauracao', nome: 'Restauração', minutos: 50 },
  { id: 'implante', nome: 'Avaliação para implante', minutos: 40 },
  { id: 'coroa', nome: 'Avaliação para coroa ou prótese', minutos: 40 },
]

// Etapas do capítulo da limpeza: posição no scroll (0 a 1), número grande e texto.
export const etapas = [
  { at: 0.06, numero: '5min', titulo: 'Olhar primeiro', texto: 'Espelho, luz e conversa. Você vê na tela o que a gente vê, antes de qualquer aparelho ligar.' },
  { at: 0.24, numero: '15min', titulo: 'Ultrassom e água', texto: 'A vibração solta o tártaro e a água leva embora. Faz barulho, faz cócega, e dá para pausar.' },
  { at: 0.42, numero: '8min', titulo: 'Pasta e polimento', texto: 'Uma escovinha macia gira com pasta de menta e tira a mancha do café e do chá.' },
  { at: 0.60, numero: '6min', titulo: 'Fio dental', texto: 'Entre um dente e outro, onde a escova não chega. A gente mostra o jeito certo no espelho.' },
  { at: 0.77, numero: '6min', titulo: 'Flúor', texto: 'Uma camada fina de gel que reforça o esmalte. É só esperar.' },
  { at: 0.92, numero: 'Pronto', titulo: 'Passe a língua', texto: 'Lisinho. Você sai com a próxima data marcada e sem lição de moral.' },
]
