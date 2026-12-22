// Primera regla, para una persona de 9 a 15 años: lo que es normal, lo que hay que contar, las palabras, mensajes, gestos.
// Fuentes en ../src/perte.ts y ../src/x_es.ts (clave premieres). Ni fertilidad ni sexualidad de entrada: esos temas tienen sus propios artículos.
export default {
  ok: [
    [`Que te venga antes o después que a los demás`, `La primera regla suele llegar hacia los 12 años, a veces desde los 8, a veces hacia los 15. Tu cuerpo tiene su propio calendario, y no es una carrera.`],
    [`Una regla que no viene cada mes`, `Al principio, puede saltarse un mes o volver enseguida. Suele tardar unos años en coger un ritmo.`],
    [`Sangre roja, rosa o marrón`, `El color cambia según los días. El marrón es frecuente, sobre todo al principio y al final.`],
    [`Muy poca sangre`, `Las primeras veces, a veces son solo unas manchas durante dos o tres días. Y aunque parezca mucha, suelen ser unas cucharadas soperas en total.`],
    [`Trocitos en la sangre`, `Son coágulos: sangre que se ha espesado. Si son pequeños, es habitual. Si son grandes, más anchos que una moneda de 2 euros, o si hay muchos, cuéntaselo a alguien.`],
    [`La tripa que molesta`, `Unos cólicos leves en la tripa o en la espalda son habituales, sobre todo los primeros días. Una bolsa de agua templada, una ducha caliente o andar un poco pueden ayudar. Pregunta a una persona adulta antes de tomar un medicamento, y nada de aspirina antes de los 16 años sin consejo médico.`],
    [`Un flujo claro o blanco`, `Puede aparecer un líquido en tus bragas meses antes de la primera regla. Si pica, si escuece o si el olor se vuelve fuerte, díselo a una persona adulta.`],
    [`Una mancha en la ropa`, `Le pasa a casi todo el mundo alguna vez. Una sudadera atada a la cintura, y ya tienes tiempo para cambiarte.`],
  ],
  talk: [
    [`Tu protección se empapa en 1 o 2 horas`, `Puede que estés perdiendo demasiada sangre, y eso tiene tratamiento. Si empapas una protección cada hora durante dos horas seguidas, o si te mareas, llama al 112, con una persona adulta si puedes.`, `Ese mismo día`],
    [`El dolor no te deja ir a clase`, `Tener mucho dolor no es algo por lo que haya que pasar. Díselo a una persona adulta: hay soluciones, y un médico o una médica puede buscar la causa. Si llega de golpe un dolor muy fuerte, o con un mareo fuerte o un desmayo, llama al 112.`, `Desde esta misma vez`],
    [`La regla te dura más de 7 días`, `Anota el primer y el último día. Un médico o una médica puede comprobar que todo va bien y que no te falta hierro.`, `Esta semana`],
    [`Nada desde hace 3 meses`, `Que la regla se salte un mes es habitual al principio. Si pasan tres meses sin regla, hay que contarlo, sobre todo si comes poco, si haces mucho deporte o si estás pasando una época difícil.`, `A los 3 meses`],
    [`Todavía sin regla a los 15 años`, `Casi siempre no es grave, pero un médico o una médica puede comprobarlo. Si no ha empezado a cambiar nada en tu cuerpo, se puede consultar desde los 13 años. Lo mismo si los pechos te empezaron a crecer hace más de 3 años.`, `A los 15 años, o desde los 13 si no hay ninguna señal`],
    [`Fiebre con un tampón o una copa`, `Quítate la protección enseguida, avisa a una persona adulta y pide consejo médico ese mismo día. Con fiebre alta, granos, vómitos, un mareo fuerte o un desmayo, llama al 112, y di que llevabas un tampón o una copa. Es raro, pero grave.`, `Enseguida`],
    [`Alguien te toca sin tu permiso`, `Tu cuerpo es tuyo, y nunca es culpa tuya. Habla con una persona adulta de confianza; si no te escucha, busca a otra. En España, el 116 111, de la Fundación ANAR, responde día y noche, gratis. En peligro ahora, llama al 112.`, `En cuanto puedas, aunque haya pasado mucho tiempo`],
  ],
  words: [
    [`Regla`, `Sangre que sale por la vagina durante unos días, por lo general de 2 a 7. No es una herida.`],
    [`Ciclo`, `El tiempo entre el primer día de una regla y el primer día de la siguiente. Al principio, cambia mucho de una vez a otra.`],
    [`Útero`, `Un órgano hueco en la parte baja de la tripa. Su pared se hace más gruesa y luego se va con un poco de sangre: es la regla.`],
    [`Vagina`, `El conducto que une el útero con el exterior del cuerpo. Se limpia sola: por dentro no se lava.`],
    [`Vulva`, `La parte de fuera, la que puedes ver con un espejo. Las hay de todas las formas.`],
    [`Flujo`, `Un líquido claro, blanco o un poco amarillo que sale de la vagina. Forma parte del funcionamiento del cuerpo.`],
    [`Sangrado`, `La sangre que sale, y en qué cantidad. En los paquetes, «flujo ligero» o «flujo abundante» ayuda a elegir la protección adecuada.`],
    [`Hormonas`, `Unos mensajeros que fabrica el cuerpo. En la pubertad, son las que ponen en marcha los cambios, incluida la regla.`],
  ],
  say: [
    { to: `A tu madre o a tu padre`, m: `Hoy me ha venido la regla. Estoy bien. ¿Puedes comprar compresas? Prefiero que lo hablemos solo entre tú y yo.` },
    { to: `A tu madre o a tu padre, cuando algo no va bien`, m: `Me duele demasiado la tripa por la regla y no puedo seguir las clases. ¿Podemos pedir cita con un médico o una médica?` },
    { to: `En el cole o el instituto`, m: `Hola, tengo la regla y no llevo ninguna compresa. ¿Me podéis dar una y dejarme un rato en un sitio tranquilo?` },
    { to: `A un amigo o una amiga`, m: `¿Tienes una compresa? Me ha venido la regla y no llevo nada. ¿Me acompañas al baño?` },
    { to: `A una persona adulta de confianza`, m: `Tengo que contarte algo importante, y no es fácil de decir. ¿Podemos vernos hoy, sin los demás?` },
  ],
  how: [
    [`Ponerte una compresa`, `- Lávate las manos.
- Quita el papel que cubre el pegamento.
- Pega la compresa en el centro de las bragas, con la parte suave hacia ti.
- Si tiene alas, dóblalas por debajo de las bragas.
- Cámbiala cada 4 a 6 horas, antes si está mojada o llena.`],
    [`Cambiarte en el instituto`, `- Lleva una protección nueva cuando vayas al baño, en el bolsillo o en el estuche.
- Despega la usada y enróllala en papel o en el envoltorio de la nueva.
- Tírala a la papelera, nunca al váter.
- Ponte la nueva y lávate las manos.
- ¿No llevas nada? Pide una en conserjería, a una persona adulta o a alguien de tu clase. En España, la ley prevé que las haya gratis en los centros educativos.`],
    [`Lavar una mancha`, `- Aclara con agua fría en cuanto puedas, no con agua caliente.
- Deja la prenda en remojo en agua fría, toda la noche si hace falta.
- Después, échala a lavar como siempre.
- Si no estás en casa, átate una sudadera a la cintura hasta que puedas cambiarte.`],
    [`Un día de piscina`, `- Elige un bañador menstrual: no hay que introducir nada. Un tampón o una copa también sirven, si te apetece.
- Deja la compresa normal en el vestuario: se llena de agua.
- Con tampón, ponte uno limpio justo antes y cámbialo después.
- Al salir del agua, quítate pronto el bañador mojado y ponte una protección seca.
- ¿Te da apuro? Puedes no bañarte ese día. Díselo a tu profe o a otra persona adulta del centro.`],
    [`Preparar tu neceser`, `- Busca un neceser pequeño que cierre y que te guste.
- Mete dos compresas y unas bragas limpias.
- Añade una bolsita para guardar la ropa manchada, y pañuelos.
- Llévalo en la mochila, aunque no esperes nada: al principio, la regla casi nunca avisa.
- Repón lo que uses esa misma noche.`],
  ],
};
