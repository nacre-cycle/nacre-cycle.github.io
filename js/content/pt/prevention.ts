export default [
  {
    id: `cervix`, t: `Rastreamento do colo do útero (teste de DNA-HPV)`, who: `Pessoas de 25 a 64 anos que têm colo do útero; o rastreamento termina depois de um teste negativo após os 60 anos`,
    every: `A cada 5 anos se o teste for negativo; o papanicolau continua sendo oferecido onde o novo teste ainda não chegou`,
    why: `O teste procura os vírus HPV de alto risco, antes de qualquer lesão.`, from: 25, to: 64, months: 60,
  },
  {
    id: `mammo40`, t: `Mamografia de 40 a 49 anos, se você quiser`, who: `Mulheres de 40 a 49 anos, mesmo sem sintoma`,
    every: `Sem ritmo fixo: a decidir com um profissional de saúde`,
    why: `O SUS dá acesso desde 2025; converse antes sobre as vantagens e as desvantagens do exame nessa idade.`, from: 40, to: 49, months: null,
  },
  {
    id: `mammo`, t: `Mamografia de rastreamento`, who: `Mulheres de 50 a 74 anos`,
    every: `A cada 2 anos`,
    why: `Ela pode encontrar um câncer de mama cedo, quando ele tem melhor tratamento.`, from: 50, to: 74, months: 24,
  },
  {
    id: `colon`, t: `Rastreamento do câncer colorretal (teste FIT)`, who: `Todas as pessoas de 50 a 75 anos, sem sintoma`,
    every: `A cada 2 anos; esse programa do SUS é de 2026 e está sendo implantado`,
    why: `O teste procura sangue invisível nas fezes, antes de qualquer sintoma.`, from: 50, to: 75, months: 24,
  },
  {
    id: `hiv`, t: `Teste de HIV`, who: `Toda pessoa que tem relações sexuais`,
    every: `Sem ritmo fixo: depois de uma situação de risco ou por pedido`,
    why: `Um tratamento tomado cedo protege a saúde e os parceiros; o teste rápido e o autoteste são gratuitos no SUS.`, from: 15, to: 99, months: null,
  },
  {
    id: `hpv`, t: `Vacina contra os papilomavírus (HPV)`, who: `Todas as crianças de 9 a 14 anos; quem tem 15 a 19 anos e não se vacinou podia recuperar a dose até 31 de dezembro de 2026: pergunte na unidade de saúde`,
    every: `Uma única dose`,
    why: `Protege contra os vírus responsáveis pela maioria dos cânceres do colo do útero e de outros cânceres.`, from: 9, to: 14, months: null,
  },
  {
    id: `dt`, t: `Reforço de tétano e difteria`, who: `Todos os adultos`,
    every: `A cada 10 anos (por exemplo aos 34 anos e depois aos 44 anos)`,
    why: `A proteção dessa vacina diminui com o tempo.`, from: 25, to: 99, months: 120,
  },
  {
    id: `pert`, t: `Vacina contra a coqueluche durante a gravidez`, who: `Pessoas grávidas`,
    every: `A cada gravidez, a partir de 20 semanas`,
    why: `Os anticorpos passam para o bebê e o protegem nos primeiros meses. Uma vacina contra a bronquiolite (VSR) também é oferecida a partir de 28 semanas.`, from: 15, to: 50, months: null,
  },
  {
    id: `bp`, t: `Medida da pressão arterial`, who: `Todos os adultos a partir de 18 anos`,
    every: `Todo ano`,
    why: `Uma pressão alta demais muitas vezes não se sente, mas prejudica o coração e os vasos.`, from: 18, to: 99, months: 12,
  },
];
