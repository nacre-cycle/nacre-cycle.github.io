// Exámenes de prevención y vacunas oficiales de España (reglas leídas en diciembre de 2026).
export default [
    {
      id: `cervix25`, t: `Cribado de cuello uterino (citología)`, who: `Personas de 25 a 29 años que tienen cuello uterino; si has recibido la vacuna del VPH, tu comunidad puede empezar a los 30 años`,
      every: `Cada 3 años`,
      why: `La citología detecta células anormales antes de que se conviertan en un cáncer.`, from: 25, to: 29, months: 36,
    },
    {
      id: `cervix30`, t: `Cribado de cuello uterino (prueba del VPH)`, who: `Personas de 30 a 65 años que tienen cuello uterino, con o sin vacuna del VPH`,
      every: `Cada 5 años si la prueba es negativa; no todas las comunidades han terminado de pasar a la prueba del VPH`,
      why: `La prueba busca los virus del papiloma humano de alto riesgo, causa de casi todos los cánceres de cuello uterino.`, from: 30, to: 65, months: 60,
    },
    {
      id: `mammo`, t: `Mamografía de cribado`, who: `Mujeres de 50 a 69 años; la ampliación de 45 a 74 años se aprobó en octubre de 2026 y se aplicará poco a poco según la comunidad`,
      every: `Cada 2 años`,
      why: `Puede detectar un cáncer de mama pronto, cuando se trata mejor.`, from: 50, to: 69, months: 24,
    },
    {
      id: `colon`, t: `Cribado de cáncer colorrectal`, who: `Todas las personas de 50 a 74 años; después de los 69 años, la invitación llega poco a poco según la comunidad`,
      every: `Cada 2 años`,
      why: `La prueba busca sangre invisible en las heces, antes de que haya ningún síntoma.`, from: 50, to: 74, months: 24,
    },
    {
      id: `hiv`, t: `Prueba del VIH`, who: `Toda persona que la pida, y las personas embarazadas o que quieren quedarse embarazadas`,
      every: `Sin ritmo fijo: después de una situación de riesgo o cuando lo pidas`,
      why: `Un tratamiento tomado a tiempo protege la salud y a las parejas sexuales; la prueba es gratuita y confidencial en el sistema público.`, from: 16, to: 99, months: null,
    },
    {
      id: `hpv`, t: `Vacuna contra el virus del papiloma humano (VPH)`, who: `Todos los niños y niñas a los 12 años; recuperación hasta los 18 años incluidos`,
      every: `Una sola dosis`,
      why: `Protege contra los virus responsables de la mayoría de los cánceres de cuello uterino y de otros cánceres.`, from: 12, to: 18, months: null,
    },
    {
      id: `dt`, t: `Recuerdo de tétanos y difteria`, who: `Personas que recibieron sus 5 dosis en la infancia y la adolescencia; las demás completan sus dosis a cualquier edad`,
      every: `Una dosis hacia los 65 años`,
      why: `Este recuerdo refuerza la protección, que baja con el tiempo.`, from: 65, to: 99, months: null,
    },
    {
      id: `pert`, t: `Vacuna contra la tos ferina durante el embarazo`, who: `Personas embarazadas`,
      every: `En cada embarazo, a partir de las 27 semanas, mejor a las 27 o 28`,
      why: `Los anticuerpos pasan al bebé y lo protegen durante sus primeros meses.`, from: 16, to: 50, months: null,
    },
    {
      id: `bp`, t: `Toma de la tensión arterial`, who: `Todas las personas adultas, en una consulta`,
      every: `Cada 4 o 5 años antes de los 40 años, cada 2 años después (referencia del País Vasco; más a menudo si está algo alta)`,
      why: `Una tensión demasiado alta muchas veces no se nota, pero daña el corazón y los vasos sanguíneos.`, from: 40, to: 99, months: 24,
    },
];
