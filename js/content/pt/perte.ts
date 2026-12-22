// Depois do fim de uma gravidez (aborto espontâneo, gravidez interrompida, aborto induzido), passo a passo, e frases prontas para enviar.
// Fontes em ../src/perte.ts e ../src/x_pt.ts. from / to: dias desde o fim da gravidez, limites incluídos, sem falhas; a última etapa não tem fim (9999).
// Nenhuma reação é suposta. No Brasil a lei é restritiva: nenhuma mensagem pronta diz que houve um aborto induzido.
export default {
  steps: [
    {
      from: 0, to: 6, t: `Os primeiros dias`,
      body: `Sangramento como o de uma menstruação forte no começo, depois mais leve, e cólicas durante alguns dias: isso é esperado. Use absorventes externos, nada de absorvente interno nem coletor. Depois de cerca de 16 semanas de gravidez, os seios podem inchar e o leite pode descer, muitas vezes entre o 2º e o 5º dia.`,
      mood: `Tristeza, alívio, vazio, raiva, ou nada definido: todas as reações existem, e elas podem mudar ao longo do dia. Um aborto espontâneo não é culpa sua. Se interromper a gravidez foi uma escolha, você não precisa se justificar. Se pensar em morrer, não espere: ligue para o CVV no 188, de graça, dia e noite.`,
      do: `Pergunte logo qual analgésico serve para você e se o seu tipo de sangue (Rh) pede uma injeção. Se o leite descer, frio e um sutiã firme aliviam; também existe um remédio. Você pode pedir um atestado. Depois de um aborto espontâneo, quem trabalha com carteira assinada tem direito a duas semanas de repouso pago, com atestado médico oficial. Antes de entregar um documento no trabalho, pergunte o que ele revela.`,
      watch: `Um absorvente encharcado em menos de uma hora, uma dor forte na barriga, uma dor na ponta do ombro ou no peito, falta de ar, desmaio, febre ou corrimento com mau cheiro: ligue para o 192 (SAMU). Não deixe de buscar ajuda por medo: você tem direito a atendimento, em qualquer situação. Diga o que sente e desde quando; o que mais contar é você quem decide. Para uma perna inchada e dolorida, ou qualquer outra preocupação, procure no mesmo dia o serviço que atendeu você ou uma unidade de saúde. Se você recebeu orientações por escrito depois de um aborto induzido, siga-as também.`,
    },
    {
      from: 7, to: 13, t: `A segunda semana`,
      body: `O sangramento diminui e muitas vezes fica marrom. Depois de um aborto espontâneo, ele dura em geral de uma a duas semanas; depois de um aborto induzido, de alguns dias a três semanas. Os enjoos e a sensibilidade nos seios vão embora aos poucos. Um teste de gravidez pode continuar positivo: o hormônio leva um tempo para sair.`,
      mood: `O ânimo pode cair agora, quando as consultas acabam e as outras pessoas seguem em frente. Ele também pode estar bom, e isso não diminui em nada o que você viveu. A pessoa que está com você pode viver isso de outro jeito, ou em outro momento. Se pensar em morrer, não espere: ligue para o CVV no 188, de graça, dia e noite.`,
      do: `Espere antes de uma relação com penetração: cerca de duas semanas e o fim do sangramento depois de um aborto espontâneo. Depois de um aborto induzido, o prazo muda de um serviço para outro: pergunte. Uma gravidez é possível muito rápido, antes mesmo da menstruação. Se você não quer engravidar, pergunte qual contraceptivo começar desde já.`,
      watch: `Se você ainda tem sinais de gravidez uma semana depois, se a dor ou o sangramento não diminuem, ou se uma perna está inchada e dolorida, procure no mesmo dia o serviço que atendeu você ou uma unidade de saúde. Absorvente encharcado em menos de uma hora, dor forte, dor na ponta do ombro ou no peito, falta de ar, desmaio, febre ou corrimento com mau cheiro: ligue para o 192 (SAMU). Você tem direito a atendimento, em qualquer situação.`,
    },
    {
      from: 14, to: 27, t: `Por volta da terceira semana`,
      body: `O sangramento costuma parar nesse período. O cansaço pode durar, principalmente se você perdeu muito sangue ou dorme mal. Depois de uma gravidez mais avançada, o leite pode levar várias semanas para secar. A não ser que você escolha tirar o leite, evite esvaziar os seios: isso estimula a produção. Se eles estiverem tensos demais, peça orientação.`,
      mood: `Não há prazo para ficar bem. Cruzar com uma gravidez ou um carrinho de bebê pode doer sem aviso. Se o ânimo continua baixo há mais de duas semanas, ou se você não dorme mais, fale com um profissional de saúde. Se pensar em morrer, não espere: ligue para o CVV no 188, de graça, dia e noite.`,
      do: `Vá à consulta de controle, se ela foi marcada: a data muda de um serviço para outro. Três semanas depois, muitas vezes se pede um teste de gravidez: faça se a equipe recomendou. As relações podem voltar quando o sangramento tiver parado e você tiver vontade. Não há pressa, e você pode mudar de ideia.`,
      watch: `Teste ainda positivo depois de três semanas, sangramento que não para, seio vermelho e dolorido, ou perna inchada e dolorida: procure no mesmo dia o serviço que atendeu você ou uma unidade de saúde. Absorvente encharcado em menos de uma hora, dor forte, dor na ponta do ombro ou no peito, falta de ar, desmaio, febre ou corrimento com mau cheiro: ligue para o 192 (SAMU).`,
    },
    {
      from: 28, to: 41, t: `A menstruação está para voltar`,
      body: `A menstruação volta em geral 4 a 6 semanas depois, às vezes 8. Com um contraceptivo hormonal, ela pode vir diferente, ou não vir. Quando ela voltar, você pode usar de novo absorvente interno ou coletor, a não ser que a equipe tenha dito o contrário.`,
      mood: `Ver sangue de novo pode trazer lembranças, ou tranquilizar, ou as duas coisas. Em um casal, uma pessoa pode querer falar disso e a outra não. Vocês podem escolher um momento curto, sem tentar chegar a um acordo. Se pensar em morrer, não espere: ligue para o CVV no 188, de graça, dia e noite.`,
      do: `Anote o primeiro dia da menstruação no Nacre: seus ciclos recomeçam dali. Se o trabalho está pesando, peça uma adaptação, ou uma nova avaliação médica se você não tem forças para ir. Nada obriga você a contar o motivo aos colegas.`,
      watch: `Um teste de gravidez ainda positivo precisa ser verificado: procure no mesmo dia o serviço que atendeu você ou uma unidade de saúde. Uma perna inchada e dolorida também. Absorvente encharcado em menos de uma hora, dor forte na barriga, dor na ponta do ombro ou no peito, falta de ar, desmaio, febre ou corrimento com mau cheiro: ligue para o 192 (SAMU), mesmo que você ache que é a menstruação.`,
    },
    {
      from: 42, to: 83, t: `Reencontrar um ritmo`,
      body: `Às vezes leva alguns meses para os ciclos voltarem a ser como antes. Se uma gravidez é possível e a menstruação demora, um teste ajuda a saber. Relações que doem não são para aguentar em silêncio: isso tem tratamento, então fale sobre o assunto.`,
      mood: `Em volta, podem achar que “já passou”. Você pode avançar um dia e recuar no outro. Um grupo de apoio, uma associação ou um acompanhamento psicológico pode ajudar, tanto você quanto a pessoa que está com você. Se pensar em morrer, não espere: ligue para o CVV no 188, de graça, dia e noite.`,
      do: `Outra gravidez, mais tarde ou nunca: as três respostas têm o mesmo valor. Depois de um aborto espontâneo, você pode tentar quando tiver vontade e os sinais tiverem desaparecido. Depois de uma gravidez ectópica (fora do útero), pergunte antes quanto tempo esperar: depende do tratamento recebido.`,
      watch: `Nada de menstruação depois de 8 semanas, sem um contraceptivo que explique: marque uma consulta com um profissional de saúde. Absorvente encharcado em menos de uma hora, dor forte na barriga, dor na ponta do ombro, desmaio, febre ou corrimento com mau cheiro: ligue para o 192 (SAMU).`,
    },
    {
      from: 84, to: 9999, t: `Os meses seguintes`,
      body: `Na maioria das vezes, o corpo já se recuperou. A maior parte das pessoas que passam por um aborto espontâneo tem depois uma gravidez que corre bem, se quiser engravidar. Um aborto feito em boas condições não causa esterilidade. Depois de dois ou três abortos espontâneos, você pode pedir uma investigação.`,
      mood: `A data prevista para o parto, o dia da perda, o anúncio de uma gravidez: algumas datas podem trazer muita coisa de volta, mesmo muito tempo depois. Você pode marcá-las do seu jeito, com uma vela ou uma carta, ou deixar passar.`,
      do: `Veja quais datas são importantes e planeje algo que faça bem, ou alguém para quem ligar. Conte à pessoa que está com você o que esse dia representa: é comum uma pessoa pensar nele e a outra esquecer, sem que isso seja indiferença.`,
      watch: `Tristeza ou angústia que dura: fale com um profissional de saúde, mesmo meses depois. Se pensar em morrer, ligue para o CVV no 188, de graça, dia e noite. Perigo imediato, absorvente encharcado em menos de uma hora, dor forte na barriga, dor na ponta do ombro ou desmaio: ligue para o 192 (SAMU).`,
    },
  ],
  say: [
    { to: `A alguém próximo`, m: `Perdi uma gravidez. Não preciso de conselhos, só de saber que você está aí. Eu aviso quando tiver vontade de falar sobre isso.` },
    { to: `A alguém próximo, sem dar detalhes`, m: `Estou passando por um momento delicado e prefiro não entrar em detalhes nem debater. Se quiser me ajudar, passe um tempo comigo, a gente fala de outra coisa.` },
    { to: `No trabalho`, m: `Olá, estou de atestado por motivo de saúde até [data]. Prefiro não dar mais detalhes. Entro em contato antes de voltar para organizar o retorno.` },
    { to: `A quem pede notícias`, m: `Que bom que você pensa em mim. Tem dias bons e dias ruins. Nem sempre tenho energia para responder, mas suas mensagens me fazem bem.` },
    { to: `Para recusar uma visita`, m: `Que gentileza querer vir. No momento, preciso de calma e não estou recebendo ninguém. Eu aviso assim que tiver vontade.` },
    { to: `À pessoa que está comigo`, m: `A gente não vive necessariamente a mesma coisa, e tudo bem. Eu queria que a gente conversasse dez minutos hoje à noite, sem procurar solução. E você, como está?` },
  ],
};
