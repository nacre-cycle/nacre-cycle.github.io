// Histórias do dia (0.99) : cartões curtos escolhidos conforme o momento do ciclo ou a situação.
// Um cartão : [título, texto, artigo ligado (facultativo)]. Cada texto retoma um artigo já com fontes.
export default {
  body: {
    period: [
      ['Por que a barriga aperta', `O útero se contrai para eliminar sua mucosa. São substâncias naturais, as prostaglandinas, que provocam essas contrações: quanto mais há, mais aperta.`, 'painrelief'],
      ['Um fluxo que muda a cada dia', `O fluxo costuma ser mais forte nos dois primeiros dias e depois diminui. Um sangue marrom ou mais escuro simplesmente ficou mais tempo lá dentro.`, 'heavy'],
      ['Os hormônios recomeçam lá embaixo', `No início da menstruação, estrogênio e progesterona estão no nível mais baixo. No ovário, novos folículos já começam a crescer.`, 'phases'],
      ['O intestino também sente', `As mesmas substâncias que fazem o útero se contrair agem também no intestino. Fezes mais moles durante a menstruação são frequentes. Sangue nas fezes, ou uma dor forte para evacuar, pede avaliação médica.`, 'pain'],
    ],
    follicular: [
      ['Um folículo assume a frente', `Vários folículos crescem e depois um só ganha vantagem. É ele que vai liberar o óvulo.`, 'phases'],
      ['A mucosa se reconstrói', `Sob o efeito dos estrogênios, a parede do útero engrossa de novo depois da menstruação.`, 'phases'],
      ['Um corrimento que evolui', `Depois da menstruação, o corrimento costuma ser escasso. Ele fica aos poucos mais abundante e mais escorregadio perto da ovulação.`, 'discharge'],
      ['Essa fase faz seu ciclo variar', `Quando um ciclo é mais longo ou mais curto, é sobretudo essa primeira parte que muda de duração. A parte depois da ovulação varia menos.`, 'late'],
    ],
    fertile: [
      ['Em torno da ovulação', `O óvulo vive cerca de um dia, os espermatozoides até cinco dias. É por isso que a janela fértil dura cerca de seis dias.`, 'phases'],
      ['Um corrimento mais elástico', `Perto da ovulação, o corrimento pode lembrar clara de ovo: claro, escorregadio, ele estica.`, 'discharge'],
      ['Uma dor de um lado só', `Algumas pessoas sentem a ovulação: um incômodo de um lado da parte baixa da barriga, por algumas horas a dois dias. Uma dor forte ou que dura merece avaliação médica.`, 'cysts'],
    ],
    luteal: [
      ['A progesterona assume', `Depois da ovulação, o folículo vazio produz progesterona. A temperatura do corpo sobe levemente até a próxima menstruação.`, 'bbt'],
      ['Seios mais sensíveis', `Na segunda parte do ciclo, os seios podem inchar e ficar sensíveis, muitas vezes dos dois lados. Em geral passa com a menstruação.`, 'breastpain'],
      ['Antes da menstruação, o corpo fala', `Barriga estufada, cansaço, irritabilidade: esses sinais são frequentes nos dias antes da menstruação e param pouco depois do começo dela.`, 'pms'],
      ['A pele também muda', `Muitas pessoas veem mais espinhas logo antes ou durante a menstruação.`, 'acne'],
    ],
    other: [
      ['O que é um ciclo?', `Ele começa no primeiro dia da menstruação e termina na véspera da seguinte. Em adultos, dura na maioria das vezes entre 21 e 35 dias. Nos primeiros anos, varia mais.`, 'phases'],
      ['O seu ritmo', `Um ciclo de 28 dias é uma média, não uma regra. Muitas pessoas têm ciclos mais curtos ou mais longos.`, 'phases'],
    ],
    late: [
      ['Um atraso tem muitas causas', `Gravidez, estresse, doença, viagem, mudança de peso, ou uma ovulação mais tardia. Um teste de gravidez é confiável a partir do primeiro dia de atraso. Se for negativo e nada vier, repita alguns dias depois.`, 'late'],
      ['Quando fazer um balanço', `Se sua menstruação não vier por três meses, ou antes se algo preocupar você, converse com um profissional de saúde. Se uma gravidez for possível e você tiver dor na barriga ou sangramento, procure atendimento no mesmo dia.`, 'amenorrhea'],
    ],
    hormonal: [
      ['O sangramento da pausa', `Com uma pílula, um adesivo ou um anel, o sangramento durante a pausa vem da queda dos hormônios. Não é menstruação no sentido estrito.`, 'contraception'],
      ['Manchas no início', `Nos primeiros meses de um contraceptivo hormonal, pequenos sangramentos imprevistos são frequentes. Se durarem, converse.`, 'spotting'],
      ['Menos menstruação, é um problema?', `Com alguns contraceptivos hormonais, a menstruação diminui ou desaparece. O sangue não se acumula: a mucosa simplesmente continua fina. Depois de um esquecimento, ou em caso de dúvida, faça um teste de gravidez.`, 'c_hiud'],
    ],
    pregnancy: [
      ['O corpo trabalha muito', `Durante a gravidez, o coração bate mais rápido e o volume de sangue aumenta. O cansaço tem uma razão de verdade.`, 'preghealth'],
      ['Vontade frequente de urinar', `É comum no começo e no fim da gravidez. Uma ardência ao urinar, em compensação, pede avaliação médica rápida.`, 'cystitis'],
    ],
    postpartum: [
      ['O corpo leva o tempo dele', `O útero leva várias semanas para voltar ao tamanho. Nada de pressa para o resto. Febre, sangramentos que aumentam ou perna inchada: ligue no mesmo dia.`, 'postbody'],
      ['A ovulação antes da menstruação', `Uma nova gravidez é possível a partir de três semanas depois do parto, mesmo sem menstruação.`, 'postpartum'],
    ],
    perimenopause: [
      ['Ciclos que se deslocam', `Na perimenopausa, a ovulação fica irregular. Os ciclos encurtam, alongam e depois se espaçam.`, 'peri'],
      ['De onde vêm as ondas de calor', `A queda dos estrogênios desregula o termostato do corpo: ele acha que está quente demais e reage.`, 'hotflashes'],
    ],
    hormone: [
      ['Sangramentos que se espaçam', `Com a testosterona, a menstruação costuma parar depois de alguns meses. Um sangramento que volta depois de uma longa parada merece avaliação médica.`, 'hormone'],
      ['Não é um contraceptivo', `Mesmo sem menstruação, a testosterona nem sempre impede a ovulação. Uma gravidez continua possível.`, 'hormone'],
    ],
  },
  tips: {
    period: [
      ['O calor', `Uma bolsa de água quente na parte baixa da barriga ou das costas alivia muita gente. Mantenha um pano entre a pele e a fonte de calor.`, 'painrelief'],
      ['Se mexer um pouco', `Caminhar, se alongar, dançar na sala: se mexer durante a menstruação é possível e pode reduzir as cólicas.`, 'sport'],
      ['Trocar a tempo', `Troque o absorvente interno a cada 4 a 6 horas no máximo. À noite, prefira um absorvente externo ou uma calcinha menstrual.`, 'tampon'],
      ['Não aguente em silêncio', `Uma dor que impede você de viver seu dia não é algo que você tenha que aceitar. Existem soluções, converse.`, 'pain'],
    ],
    follicular: [
      ['Um bom momento para fazer um balanço', `Olhe seu último ciclo: o que voltou? Dois minutos bastam, no histórico.`, ''],
      ['Refaça seu estoque', `Absorventes, analgésico habitual, calcinha de reserva: prepare agora o que faltou da última vez.`, 'protections'],
      ['Aprender a conhecer seus seios', `Alguns dias depois da menstruação, os seios estão menos sensíveis. Na vida adulta, é o bom momento para observá-los. Uma mudança que persiste deve ser mostrada a um profissional de saúde.`, 'breast'],
    ],
    fertile: [
      ['Uma estimativa, não uma certeza', `A janela fértil do Nacre é calculada. Ela não substitui um contraceptivo.`, 'c_natural'],
      ['Beba quando tiver sede', `Não precisa de uma quantidade mágica: uma urina clara é uma boa referência.`, ''],
    ],
    luteal: [
      ['Um quarto fresco', `A temperatura do corpo fica um pouco mais alta no fim do ciclo. Arejar o quarto pode ajudar a dormir melhor.`, 'sleep'],
      ['Aliviar a agenda', `Se você conhece seus dias difíceis, guarde um pouco de espaço nessa semana.`, 'pms'],
      ['Comer com regularidade', `A vontade de doce é frequente antes da menstruação. Refeições regulares ajudam a evitar a fome repentina.`, 'food'],
      ['Prepare sua bolsa', `Um absorvente e uma troca na bolsa: se a menstruação chegar mais cedo, você tem o que precisa.`, 'protections'],
    ],
    other: [
      ['Anotar pouco, mas anotar', `O primeiro dia da menstruação é a informação mais útil. O resto é bônus.`, ''],
      ['Um pequeno momento de calma', `Inspire por quatro segundos, expire por seis. Três minutos bastam para soltar um pouco a tensão.`, 'stress'],
    ],
    late: [
      ['Respire um pouco', `Um ciclo deslocado em alguns dias é muito comum. Se uma gravidez for possível, um teste responde rápido à pergunta.`, 'late'],
    ],
    hormonal: [
      ['Sempre na mesma hora', `Se você toma uma pílula, associe-a a um gesto diário, como escovar os dentes. Os esquecimentos ficam mais raros.`, 'missedpill'],
      ['Um efeito incomoda você?', `Anote por algumas semanas. Com datas, fica mais fácil conversar sobre uma mudança.`, 'c_effects'],
    ],
    pregnancy: [
      ['Dividir as refeições', `Pequenas quantidades com mais frequência: ajuda tanto nos enjoos do começo quanto na azia do fim.`, 'nausea'],
      ['Antes de qualquer remédio', `Peça orientação antes de tomar qualquer coisa, mesmo sem receita, mesmo uma planta. E não pare um tratamento habitual sem orientação.`, 'earlypreg'],
    ],
    postpartum: [
      ['Pedir ajuda', `Uma refeição, uma compra, uma hora de sono: aceite o que oferecem a você e peça o que faltar.`, 'postpartum'],
      ['Primeiro, o assoalho pélvico', `Espere a orientação de quem acompanha você antes de retomar um esporte com impacto.`, 'postbody'],
    ],
    perimenopause: [
      ['Camadas fáceis de tirar', `Várias roupas finas em vez de um casaco grosso: mais simples quando uma onda de calor chega.`, 'hotflashes'],
      ['Se mexer pelos ossos', `Caminhada, dança ou escadas fazem os ossos trabalharem, e eles precisam disso a partir dessa idade.`, 'bones'],
    ],
    hormone: [
      ['Anote até as pequenas manchas', `Uma data e uma duração bastam. Isso ajuda a equipe que acompanha você a adaptar o tratamento.`, 'hormone'],
    ],
  },
  facts: [
    ['O sangue da menstruação não é só sangue', `Ele contém também pedaços da mucosa do útero e secreções da vagina.`, 'heavy'],
    ['Algumas colheres de sopa', `Durante toda a menstruação, perde-se em geral o equivalente a uma a cinco colheres de sopa de sangue.`, 'heavy'],
    ['A vagina se limpa sozinha', `O corrimento faz esse trabalho. A água basta por fora, e nada é necessário por dentro.`, 'hygiene'],
    ['Os ciclos mudam com a idade', `Eles são mais variáveis nos primeiros anos, mais regulares depois, e de novo variáveis antes da menopausa.`, 'phases'],
    ['O esporte continua possível durante a menstruação', `Caminhar, nadar, correr: você pode se mexer se tiver vontade. Isso pode até aliviar as cólicas.`, 'sport'],
    ['Dá para entrar na água', `Com um absorvente interno, um coletor ou uma roupa de banho menstrual, a piscina e o mar continuam possíveis durante a menstruação.`, 'swim'],
    ['A menstruação não se sincroniza de verdade', `A ideia é muito difundida, mas a maioria dos estudos não a confirma: ciclos de durações diferentes simplesmente acabam se cruzando.`, 'phases'],
    ['A lua e a menstruação', `Um ciclo dura mais ou menos o mesmo que uma lunação. Pequenos estudos viram uma relação passageira em algumas pessoas, mas nada prova que a lua desencadeie a menstruação.`, 'phases'],
    ['Sentir dor não é prova de coragem', `A endometriose atinge cerca de uma em cada dez pessoas que menstruam, e muitas vezes ainda leva anos para ser reconhecida. Uma dor que impede você de fazer suas coisas merece avaliação.`, 'endometriosis'],
    ['Não há idade exata para a menopausa', `Ela chega em média por volta dos 51 anos, com grandes diferenças de uma pessoa para outra.`, 'menopause'],
    ['Um lado de cada vez', `Em geral, um único ovário libera um óvulo a cada ciclo. A alternância nem sempre é regular.`, 'phases'],
    ['A vacina contra o HPV protege de verdade', `Ela protege contra os vírus responsáveis pela maioria dos cânceres do colo do útero. O rastreamento continua útil depois, a partir dos 25 anos no Brasil.`, 'hpv'],
  ],
  ask: {
    period: ['Como está seu fluxo hoje?', 'Você sente dor em algum lugar?'],
    follicular: ['Como está sua energia hoje?', 'Você dormiu bem?'],
    fertile: ['Você sente alguma mudança hoje?', 'Como está seu humor?'],
    luteal: ['Como você se sente hoje?', 'Algum sinal antes da menstruação?'],
    other: ['Como você se sente hoje?'],
  },
};
