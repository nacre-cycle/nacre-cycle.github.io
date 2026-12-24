// Historias del día: tarjetas cortas elegidas según el momento del ciclo o la situación.
// Una tarjeta: [título, texto, artículo relacionado (opcional)]. Cada texto retoma un artículo con fuentes.
export default {
  body: {
    period: [
      ['Por qué se aprieta el vientre', `El útero se contrae para expulsar su mucosa. Unas sustancias naturales, las prostaglandinas, provocan esas contracciones: cuantas más hay, más aprieta.`, 'painrelief'],
      ['Un flujo que cambia cada día', `El flujo suele ser más fuerte los dos primeros días y luego disminuye. La sangre marrón u oscura es simplemente sangre que se ha quedado más tiempo dentro.`, 'heavy'],
      ['Las hormonas empiezan bajas', `Al empezar la regla, los estrógenos y la progesterona están en su nivel más bajo. En el ovario, nuevos folículos ya empiezan a crecer.`, 'phases'],
      ['El intestino también lo nota', `Las mismas sustancias que contraen el útero actúan también sobre el intestino. Las heces más blandas durante la regla son frecuentes. Sangre en las heces, o un dolor fuerte al ir al baño, requiere una consulta médica.`, 'pain'],
    ],
    follicular: [
      ['Un folículo toma la delantera', `Varios folículos crecen y luego uno solo se adelanta. Es el que liberará el óvulo.`, 'phases'],
      ['La mucosa se reconstruye', `Por efecto de los estrógenos, la pared del útero vuelve a engrosarse después de la regla.`, 'phases'],
      ['Un flujo que evoluciona', `Después de la regla, el flujo vaginal suele ser escaso. Poco a poco se vuelve más abundante y más resbaladizo al acercarse la ovulación.`, 'discharge'],
      ['Esta fase hace variar tu ciclo', `Cuando un ciclo es más largo o más corto, lo que cambia de duración es sobre todo esta primera parte. La parte posterior a la ovulación varía menos.`, 'late'],
    ],
    fertile: [
      ['Alrededor de la ovulación', `El óvulo vive aproximadamente un día y los espermatozoides hasta cinco. Por eso la ventana fértil dura unos seis días.`, 'phases'],
      ['Un flujo más elástico', `Cerca de la ovulación, el flujo puede parecerse a una clara de huevo: transparente, resbaladizo, se estira.`, 'discharge'],
      ['Un dolor en un solo lado', `Algunas personas notan la ovulación: una molestia en un lado de la parte baja del vientre, durante unas horas o hasta dos días. Un dolor fuerte o que dura merece una consulta médica.`, 'cysts'],
    ],
    luteal: [
      ['La progesterona toma el relevo', `Después de la ovulación, el folículo vacío fabrica progesterona. La temperatura del cuerpo sube ligeramente hasta la siguiente regla.`, 'bbt'],
      ['Pechos más sensibles', `En la segunda parte del ciclo, los pechos pueden hincharse y volverse sensibles, a menudo los dos. Suele pasar con la regla.`, 'breastpain'],
      ['Antes de la regla, el cuerpo habla', `Hinchazón, cansancio, irritabilidad: estas señales son frecuentes en los días previos a la regla y paran poco después de que empiece.`, 'pms'],
      ['La piel también cambia', `Muchas personas ven más granos justo antes o durante la regla.`, 'acne'],
    ],
    other: [
      ['¿Qué es un ciclo?', `Empieza el primer día de la regla y termina la víspera de la siguiente. En personas adultas dura casi siempre entre 21 y 35 días. Los primeros años varía más.`, 'phases'],
      ['Tu propio ritmo', `Un ciclo de 28 días es una media, no una norma. Muchas personas tienen ciclos más cortos o más largos.`, 'phases'],
    ],
    late: [
      ['Un retraso tiene muchas causas', `Embarazo, estrés, enfermedad, viaje, cambio de peso, o una ovulación más tardía. Una prueba de embarazo es fiable a partir del primer día de retraso. Si sale negativa y la regla no llega, repítela unos días después.`, 'late'],
      ['Cuándo hacer balance', `Si la regla no llega en tres meses, o antes si algo te preocupa, háblalo con un médico o una médica. Si es posible un embarazo y tienes dolor de vientre o sangras, ve al médico ese mismo día.`, 'amenorrhea'],
    ],
    hormonal: [
      ['El sangrado del descanso', `Con una píldora, un parche o un anillo, el sangrado durante el descanso se debe a la bajada de hormonas. No es una regla en sentido estricto.`, 'contraception'],
      ['Manchas al principio', `Los primeros meses de un anticonceptivo hormonal son frecuentes los pequeños sangrados imprevistos. Si duran, coméntalo.`, 'spotting'],
      ['¿Tener menos regla es un problema?', `Con algunos anticonceptivos hormonales, la regla disminuye o desaparece. La sangre no se acumula: la mucosa simplemente se queda fina. Tras un olvido, o si tienes dudas, hazte una prueba de embarazo.`, 'c_hiud'],
    ],
    pregnancy: [
      ['El cuerpo trabaja mucho', `Durante el embarazo, el corazón late más rápido y aumenta el volumen de sangre. El cansancio tiene una razón real.`, 'preghealth'],
      ['Ganas frecuentes de orinar', `Es habitual al principio y al final del embarazo. En cambio, una quemazón al orinar requiere una consulta médica rápida.`, 'cystitis'],
    ],
    postpartum: [
      ['El cuerpo se toma su tiempo', `El útero tarda varias semanas en recuperar su tamaño. Con lo demás no hay prisa. Fiebre, sangrado que aumenta o una pierna hinchada: llama ese mismo día.`, 'postbody'],
      ['La ovulación antes de la regla', `Un nuevo embarazo es posible desde tres semanas después del parto, incluso sin regla.`, 'postpartum'],
    ],
    perimenopause: [
      ['Ciclos que se desajustan', `En la perimenopausia, la ovulación se vuelve irregular. Los ciclos se acortan, se alargan y luego se espacian.`, 'peri'],
      ['De dónde vienen los sofocos', `La bajada de estrógenos desajusta el termostato del cuerpo: cree que tiene demasiado calor y reacciona.`, 'hotflashes'],
    ],
    hormone: [
      ['Sangrados que se espacian', `Con la testosterona, la regla suele desaparecer al cabo de unos meses. Un sangrado que vuelve tras una parada larga merece una consulta médica.`, 'hormone'],
      ['No es un anticonceptivo', `Incluso sin regla, la testosterona no siempre impide la ovulación. Un embarazo sigue siendo posible.`, 'hormone'],
    ],
  },
  tips: {
    period: [
      ['El calor', `Una bolsa de agua caliente en la parte baja del vientre o de la espalda alivia a mucha gente. Pon una tela entre la piel y la fuente de calor.`, 'painrelief'],
      ['Moverte un poco', `Caminar, estirarte, bailar en el salón: moverse durante la regla es posible y puede reducir los cólicos.`, 'sport'],
      ['Cambiar a tiempo', `Cambia el tampón como máximo cada 4 a 6 horas. Por la noche, es mejor una compresa o unas bragas menstruales.`, 'tampon'],
      ['No aguantes sin más', `Un dolor que te impide hacer tu día no es algo que haya que aguantar. Hay soluciones, coméntalo.`, 'pain'],
    ],
    follicular: [
      ['Un buen momento para hacer balance', `Mira tu último ciclo: qué ha vuelto a aparecer. Bastan dos minutos, en el historial.`, ''],
      ['Reponer existencias', `Compresas o tampones, el analgésico de siempre, unas bragas de recambio: prepara ahora lo que te faltó la última vez.`, 'protections'],
      ['Conocer tus pechos', `Unos días después de la regla, los pechos están menos sensibles. En la edad adulta, es el buen momento para observarlos. Un cambio que se mantiene se enseña a un médico o una médica.`, 'breast'],
    ],
    fertile: [
      ['Una estimación, no una certeza', `La ventana fértil de Nacre es un cálculo. No sustituye a un método anticonceptivo.`, 'c_natural'],
      ['Bebe cuando tengas sed', `No hace falta una cantidad mágica: una orina clara es una buena referencia.`, ''],
    ],
    luteal: [
      ['Un dormitorio fresco', `La temperatura del cuerpo es algo más alta al final del ciclo. Ventilar el dormitorio puede ayudarte a dormir mejor.`, 'sleep'],
      ['Aligerar la agenda', `Si conoces tus días difíciles, deja algo de hueco esa semana.`, 'pms'],
      ['Comer con regularidad', `Los antojos de dulce son frecuentes antes de la regla. Comer a horas regulares ayuda a evitar los bajones.`, 'food'],
      ['Prepara tu bolso', `Una compresa y una muda en el bolso: si la regla llega antes, tienes lo necesario.`, 'protections'],
    ],
    other: [
      ['Anotar poco, pero anotar', `El primer día de la regla es el dato más útil. Lo demás es un extra.`, ''],
      ['Un momento de calma', `Inspira cuatro segundos, espira seis. Tres minutos bastan para soltar un poco la tensión.`, 'stress'],
    ],
    late: [
      ['Respira un poco', `Un ciclo desplazado unos días es muy común. Si es posible un embarazo, una prueba responde rápido a la pregunta.`, 'late'],
    ],
    hormonal: [
      ['Siempre a la misma hora', `Si tomas una píldora, asóciala a un gesto diario, como lavarte los dientes. Los olvidos se vuelven menos frecuentes.`, 'missedpill'],
      ['¿Te molesta algún efecto?', `Anótalo unas semanas. Con fechas, es más fácil hablar de un cambio.`, 'c_effects'],
    ],
    pregnancy: [
      ['Repartir las comidas', `Cantidades pequeñas más a menudo: ayuda con las náuseas del principio y con la acidez del final.`, 'nausea'],
      ['Antes de cualquier medicamento', `Pide consejo antes de tomar cualquier cosa, incluso sin receta, incluso una planta. Y no dejes un tratamiento habitual sin consultarlo.`, 'earlypreg'],
    ],
    postpartum: [
      ['Pedir ayuda', `Una comida, un recado, una hora de sueño: acepta lo que te ofrezcan y pide lo que te falte.`, 'postpartum'],
      ['Primero el suelo pélvico', `Espera la opinión de quien te atiende antes de volver a un deporte con impactos.`, 'postbody'],
    ],
    perimenopause: [
      ['Capas fáciles de quitar', `Varias prendas finas en lugar de un jersey grueso: es más sencillo cuando llega un sofoco.`, 'hotflashes'],
      ['Moverte por los huesos', `Caminar, bailar o subir escaleras hace trabajar los huesos, que lo necesitan a partir de esta edad.`, 'bones'],
    ],
    hormone: [
      ['Anota incluso las manchas pequeñas', `Basta una fecha y una duración. Ayuda al equipo que te acompaña a ajustar el tratamiento.`, 'hormone'],
    ],
  },
  facts: [
    ['La sangre de la regla no es solo sangre', `También contiene trozos de la mucosa del útero y secreciones de la vagina.`, 'heavy'],
    ['Unas cucharadas', `Durante toda la regla se pierde, por lo general, el equivalente a entre una y cinco cucharadas soperas de sangre.`, 'heavy'],
    ['La vagina se limpia sola', `El flujo hace ese trabajo. Para el exterior basta agua, y por dentro no hace falta nada.`, 'hygiene'],
    ['Los ciclos cambian con la edad', `Son más variables los primeros años, más regulares después, y de nuevo variables antes de la menopausia.`, 'phases'],
    ['Se puede hacer deporte durante la regla', `Caminar, nadar, correr: puedes moverte si te apetece. Incluso puede aliviar los cólicos.`, 'sport'],
    ['Te puedes bañar', `Con un tampón, una copa o un bañador menstrual, la piscina y el mar siguen siendo posibles durante la regla.`, 'swim'],
    ['Las reglas no se sincronizan de verdad', `La idea está muy extendida, pero la mayoría de los estudios no la confirman: ciclos de distinta duración acaban simplemente por coincidir.`, 'phases'],
    ['La luna y la regla', `Un ciclo dura aproximadamente lo mismo que una lunación. Algunos estudios pequeños han visto un vínculo pasajero en ciertas personas, pero nada prueba que la luna provoque la regla.`, 'phases'],
    ['Tener dolor no es una prueba de valentía', `La endometriosis afecta a una de cada diez personas con regla, y todavía suelen hacer falta años para reconocerla. Un dolor que te frena merece una consulta.`, 'endometriosis'],
    ['No hay una edad exacta para la menopausia', `Llega, de media, hacia los 51 años, con grandes diferencias de una persona a otra.`, 'menopause'],
    ['Un solo lado cada vez', `Por lo general, un solo ovario libera un óvulo en cada ciclo. La alternancia no siempre es regular.`, 'phases'],
    ['La vacuna del VPH protege de verdad', `Protege contra los virus responsables de la mayoría de los cánceres de cuello uterino. El cribado sigue siendo útil después, a partir de los 25 años en España.`, 'hpv'],
  ],
  ask: {
    period: ['¿Cómo es tu flujo hoy?', '¿Te duele en algún sitio?'],
    follicular: ['¿Cómo está tu energía hoy?', '¿Has dormido bien?'],
    fertile: ['¿Notas algún cambio hoy?', '¿Cómo está tu ánimo?'],
    luteal: ['¿Cómo te sientes hoy?', '¿Notas señales antes de la regla?'],
    other: ['¿Cómo te sientes hoy?'],
  },
};
