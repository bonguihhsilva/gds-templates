// Atendimentos fictícios. Tempo em minutos; de propósito, a página não divulga preço.
export const atendimentos = [
  { id: 'limpeza', nome: 'Check-up e limpeza', minutos: 40 },
  { id: 'primeira', nome: 'Primeira visita da criança', minutos: 30 },
  { id: 'crianca', nome: 'Consulta infantil', minutos: 30 },
  { id: 'encaixe', nome: 'Encaixe no mesmo dia', minutos: 30 },
  { id: 'restauracao', nome: 'Restauração', minutos: 50 },
  { id: 'coroa', nome: 'Avaliação para coroa', minutos: 40 },
  { id: 'implante', nome: 'Avaliação para implante', minutos: 40 },
  { id: 'alinhadores', nome: 'Avaliação para alinhadores', minutos: 30 },
  { id: 'clareamento', nome: 'Avaliação para clareamento', minutos: 30 },
  { id: 'siso', nome: 'Avaliação do siso', minutos: 30 },
]

// O que a pessoa sente, o que pode ser e o que marcar. `marca` é o desenho que aparece no dente.
export const queixas = {
  adulto: [
    { id: 'gelado', rotulo: 'Dói com gelado', marca: 'frio', atendimento: 'restauracao', texto: 'Pode ser cárie no começo ou raiz à mostra. Se for cárie, tiramos e fechamos com resina no tom do seu dente.' },
    { id: 'quebrou', rotulo: 'Quebrou', marca: 'trinca', atendimento: 'coroa', texto: 'Guarde o pedaço, se tiver. Quando sobra pouco dente, uma coroa de porcelana devolve a mordida.' },
    { id: 'falta', rotulo: 'Está faltando', marca: 'falta', atendimento: 'implante', texto: 'Uma raiz de titânio pode ocupar o lugar. Tudo começa por uma radiografia.' },
    { id: 'torto', rotulo: 'Está torto', marca: 'torto', atendimento: 'alinhadores', fora: [8], texto: 'Alinhador ou aparelho, depende do quanto ele precisa andar. Na avaliação você vê o caminho inteiro na tela.' },
    { id: 'manchou', rotulo: 'Manchou', marca: 'mancha', atendimento: 'clareamento', fora: [8], texto: 'Mancha de café sai na limpeza. Se for a cor do próprio dente, conversamos sobre clareamento.' },
    { id: 'nascendo', rotulo: 'Está nascendo', marca: 'nasce', atendimento: 'siso', so: [8], texto: 'Siso nem sempre precisa sair. A radiografia mostra se ele tem espaço para ficar.' },
    { id: 'nada', rotulo: 'Nada, só revisar', marca: 'brilho', atendimento: 'limpeza', texto: 'A melhor hora de ir é essa. Check-up e limpeza na mesma visita.' },
  ],
  crianca: [
    { id: 'mole', rotulo: 'Está mole', marca: 'torto', atendimento: 'crianca', texto: 'Costuma ser a troca natural, que começa perto dos 6 anos. Olhamos se o próximo já vem vindo.' },
    { id: 'doi', rotulo: 'Está doendo', marca: 'frio', atendimento: 'crianca', texto: 'Dente de leite também tem cárie, e cuidar dele guarda o lugar do permanente.' },
    { id: 'bateu', rotulo: 'Bateu', marca: 'trinca', atendimento: 'encaixe', texto: 'Batida pede consulta no mesmo dia, mesmo sem dor. Mande mensagem que a gente encaixa.' },
    { id: 'primeira', rotulo: 'Nunca foi ao dentista', marca: 'brilho', atendimento: 'primeira', texto: 'A primeira visita é curta, no colo de quem trouxe. A meta do dia é querer voltar.' },
  ],
}

// Passos da limpeza vistos da cadeira: posição na rolagem (0 a 1), minutos de cada um e o que o paciente percebe.
export const passos = [
  { at: 0.10, minutos: 5, titulo: 'Olhar primeiro', texto: 'Só um espelhinho e luz. Nada liga antes de você saber o que é.', ouve: 'conversa', sente: 'nada' },
  { at: 0.26, minutos: 15, titulo: 'Ultrassom e água', texto: 'A vibração solta o tártaro e a água leva embora. Dá para pausar quando quiser.', ouve: 'um zumbido fino', sente: 'cócega e água fria' },
  { at: 0.42, minutos: 8, titulo: 'Pasta e polimento', texto: 'Uma borrachinha macia gira com pasta de menta e tira a mancha do café.', ouve: 'um ronronar', sente: 'gosto de menta' },
  { at: 0.58, minutos: 6, titulo: 'Fio dental', texto: 'Entre um dente e outro, onde a escova não chega. Mostramos o jeito certo.', ouve: 'quase nada', sente: 'um aperto rápido' },
  { at: 0.74, minutos: 6, titulo: 'Flúor', texto: 'Uma camada fina de gel que reforça o esmalte. É só esperar.', ouve: 'a música da sala', sente: 'gel frio' },
  { at: 0.90, minutos: 0, titulo: 'Pode olhar', texto: 'Passe a língua. Lisinho. Você sai com a próxima data marcada e sem bronca.', ouve: '“terminou”', sente: 'alívio' },
]

// Régua do medo: a primeira faixa cujo `ate` alcança o número é a resposta.
export const faixasDeMedo = [
  { ate: 2, titulo: 'Tranquilo. Então é só escolher o horário.', texto: 'Você entra, a gente cuida, e em 40 minutos está na rua.' },
  { ate: 5, titulo: 'Um friozinho na barriga é normal.', texto: 'Contamos cada passo antes de fazer. Sem surpresa e sem pressa.' },
  { ate: 8, titulo: 'Combinado: levantou a mão, a gente para.', texto: 'Marcamos no horário mais calmo, com um tempo só para conversar antes de sentar na cadeira.' },
  { ate: 10, titulo: 'Na primeira vez, ninguém encosta em você.', texto: 'Você conhece a sala, a equipe e vai embora. O tratamento começa quando você disser que sim.' },
]
