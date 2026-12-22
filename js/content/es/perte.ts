// Después del final de un embarazo (aborto espontáneo, embarazo detenido, aborto voluntario), paso a paso, y frases listas para enviar.
// Fuentes en ../src/perte.ts y ../src/x_es.ts. from / to: días desde el final del embarazo, incluidos ambos, sin huecos; la última etapa no tiene fin (9999).
// No se da por hecha ninguna reacción: ni la tristeza, ni el alivio, ni las ganas de otro embarazo.
export default {
  steps: [
    {
      from: 0, to: 6, t: `Los primeros días`,
      body: `Sangrados como los de una regla abundante al principio, luego más ligeros, y cólicos durante unos días: es lo esperado. Usa compresas, nada de tampón ni de copa. Después de unas 16 semanas de embarazo, los pechos pueden hincharse y puede salir leche, a menudo entre el 2.º y el 5.º día.`,
      mood: `Tristeza, alivio, vacío, rabia, o nada en concreto: todas las reacciones existen, y pueden cambiar a lo largo del día. Un aborto espontáneo no es culpa tuya. Si has elegido interrumpir este embarazo, no tienes que justificarte. Si piensas en morir, no esperes: en España, llama al 024, día y noche.`,
      do: `Pregunta pronto qué analgésico te conviene y si tu grupo Rh requiere una inyección. Si sale leche, alivian el frío y un sujetador que sujete bien; también existe un medicamento. Puedes pedir la baja. En España, si no puedes trabajar tras un aborto, espontáneo o voluntario, hay una baja especial: se cobra desde el primer día y no exige un mínimo cotizado.`,
      watch: `Una compresa empapada en menos de una hora, un dolor fuerte en el vientre, un dolor en la punta del hombro o en el pecho, dificultad para respirar, un mareo fuerte o un desmayo, fiebre o un flujo que huele mal: llama al 112. Por una pierna hinchada y dolorosa, o cualquier otra preocupación, llama ese mismo día al equipo que te atiende. Después de un aborto voluntario, sigue primero las instrucciones por escrito que te dieron.`,
    },
    {
      from: 7, to: 13, t: `La segunda semana`,
      body: `Los sangrados disminuyen y a menudo se vuelven marrones. Después de un aborto espontáneo, suelen durar una o dos semanas; después de un aborto voluntario, de unos días a tres semanas. Las náuseas y la sensibilidad en los pechos se van poco a poco. Una prueba de embarazo puede seguir dando positivo: la hormona tarda en irse.`,
      mood: `El ánimo puede bajar ahora, cuando se acaban las citas y los demás pasan a otra cosa. También puede ir bien, y eso no le quita nada a lo que has vivido. Tu pareja puede vivirlo de otra manera, o en otro momento. Si piensas en morir, no esperes: en España, llama al 024, día y noche.`,
      do: `Espera antes de una relación con penetración: unas dos semanas y el final del sangrado después de un aborto espontáneo; el final del sangrado y la visita de control después de un aborto voluntario. Un embarazo es posible muy pronto, incluso antes de la regla. Si no lo quieres, pregunta qué anticonceptivo empezar desde ya.`,
      watch: `Si sigues notando señales de embarazo una semana después, si el dolor o los sangrados no disminuyen, o si tienes una pierna hinchada y dolorosa, llama ese mismo día al equipo que te atiende. Compresa empapada en menos de una hora, dolor fuerte, dolor en la punta del hombro o en el pecho, dificultad para respirar, mareo fuerte o desmayo, fiebre o flujo que huele mal: llama al 112.`,
    },
    {
      from: 14, to: 27, t: `Hacia la tercera semana`,
      body: `Los sangrados suelen parar en este periodo. El cansancio puede durar, sobre todo si has perdido mucha sangre o si duermes mal. Después de un embarazo más avanzado, la leche puede tardar varias semanas en retirarse. Salvo que elijas sacarte leche, evita vaciar los pechos: eso reactiva la producción. Si están demasiado tensos, pide consejo.`,
      mood: `No hay un plazo para estar mejor. Cruzarte con un embarazo o con un carrito de bebé puede doler sin avisar. Si llevas más de dos semanas con el ánimo bajo, o si ya no duermes, habla con un médico o una médica. Si piensas en morir, no esperes: en España, llama al 024, día y noche.`,
      do: `Ve al control previsto: después de un aborto voluntario, en España suele ser entre 15 y 21 días después. A las tres semanas, a veces se pide una prueba de embarazo: hazla si el equipo te lo ha aconsejado. Las relaciones pueden volver cuando el sangrado haya parado, hayas pasado el control previsto y te apetezca. No hay prisa, y puedes cambiar de idea.`,
      watch: `Prueba todavía positiva después de tres semanas, sangrados que duran, pecho rojo y dolorido, o pierna hinchada y dolorosa: llama ese mismo día al equipo que te atiende. Compresa empapada en menos de una hora, dolor fuerte, dolor en la punta del hombro o en el pecho, dificultad para respirar, mareo fuerte o desmayo, fiebre o flujo que huele mal: llama al 112.`,
    },
    {
      from: 28, to: 41, t: `La vuelta de la regla se acerca`,
      body: `La regla suele volver entre 4 y 6 semanas después, a veces 8. Con un anticonceptivo hormonal, puede venir de otra forma, o no venir. Cuando vuelva, puedes usar otra vez tampón o copa, salvo que el equipo que te atiende te diga lo contrario.`,
      mood: `Volver a ver sangre puede despertar recuerdos, o tranquilizar, o las dos cosas. En una pareja, una persona puede querer hablarlo y la otra no. Podéis elegir un rato corto, sin intentar poneros de acuerdo. Si piensas en morir, no esperes: en España, llama al 024, día y noche.`,
      do: `Anota el primer día de la regla en Nacre: tus ciclos vuelven a contar desde ahí. Si el trabajo se te hace cuesta arriba, pide una adaptación, o vuelve al médico si no tienes fuerzas para ir. Nada te obliga a contar el motivo a tus compañeros y compañeras.`,
      watch: `Una prueba de embarazo que sigue dando positivo hay que revisarla: llama ese mismo día al equipo que te atiende. Por una pierna hinchada y dolorosa, también. Compresa empapada en menos de una hora, dolor fuerte en el vientre, dolor en la punta del hombro o en el pecho, dificultad para respirar, mareo fuerte o desmayo, fiebre o flujo que huele mal: llama al 112, aunque pienses que es la regla.`,
    },
    {
      from: 42, to: 83, t: `Recuperar un ritmo`,
      body: `A veces hacen falta unos meses para que los ciclos vuelvan a ser como antes. Si es posible un embarazo y la regla tarda, una prueba ayuda a saberlo. Si las relaciones te duelen, no tienes que aguantarlo en silencio: tiene tratamiento, así que háblalo.`,
      mood: `A tu alrededor, pueden pensar que «ya pasó». Tú puedes avanzar un día y retroceder al siguiente. Un grupo de apoyo, una asociación o la ayuda psicológica pueden servir, para ti y también para tu pareja. Si piensas en morir, no esperes: en España, llama al 024, día y noche.`,
      do: `Otro embarazo, más adelante o nunca: las tres respuestas valen lo mismo. Después de un aborto espontáneo, puedes intentarlo cuando te apetezca y las señales hayan desaparecido. Después de un embarazo ectópico, pregunta antes cuánto hay que esperar: depende del tratamiento que te hayan dado.`,
      watch: `Sin regla después de 8 semanas, y sin un anticonceptivo que lo explique: pide cita con una matrona o con un médico o una médica. Compresa empapada en menos de una hora, dolor fuerte en el vientre, dolor en la punta del hombro, mareo fuerte o desmayo, fiebre o flujo que huele mal: llama al 112.`,
    },
    {
      from: 84, to: 9999, t: `Los meses siguientes`,
      body: `Lo más habitual es que el cuerpo ya se haya recuperado. La mayoría de las personas que viven un aborto espontáneo tienen después un embarazo que va bien, si lo desean. Un aborto voluntario hecho en buenas condiciones no deja estéril. Después de dos o tres abortos espontáneos, puedes pedir un estudio.`,
      mood: `La fecha prevista del parto, el día de la pérdida, el anuncio de un embarazo: algunas fechas pueden remover muchas cosas, incluso mucho tiempo después. Puedes marcarlas a tu manera, con una vela o una carta, o dejarlas pasar.`,
      do: `Ten presentes las fechas que importan y prepara algo agradable, o alguien a quien llamar. Dile a tu pareja lo que significa ese día: es habitual que una persona lo recuerde y que la otra lo olvide, sin que sea indiferencia.`,
      watch: `Tristeza o angustia que dura: habla con un médico o una médica, aunque hayan pasado meses. Si piensas en morir, en España, llama al 024, día y noche. Peligro inmediato, compresa empapada en menos de una hora, dolor fuerte en el vientre, dolor en la punta del hombro, mareo fuerte o desmayo: llama al 112.`,
    },
  ],
  say: [
    { to: `A alguien cercano`, m: `He perdido un embarazo. No necesito consejos, solo saber que estás ahí. Te diré cuándo me apetece hablar de ello.` },
    { to: `A alguien cercano, tras un aborto voluntario`, m: `He interrumpido un embarazo. Ha sido mi decisión y no me apetece debatirla. Si quieres ayudarme, pasa un rato conmigo y hablamos de otra cosa.` },
    { to: `En el trabajo`, m: `Buenos días: estoy de baja por motivos de salud hasta el [fecha]. Prefiero no dar más detalles. Escribiré antes de volver para organizar la reincorporación.` },
    { to: `Al amigo o la amiga que pregunta cómo estás`, m: `Gracias por acordarte de mí. Hay días buenos y días malos. No siempre tengo energía para contestar, pero tus mensajes me hacen bien.` },
    { to: `Para decir que no a una visita`, m: `Gracias por ofrecerte a venir. Ahora mismo necesito calma y prefiero no recibir visitas. Te aviso en cuanto me apetezca.` },
    { to: `A mi pareja`, m: `No tenemos por qué vivirlo igual, y me parece bien. Me gustaría que lo habláramos diez minutos esta noche, sin buscar soluciones. Y tú, ¿cómo estás?` },
  ],
};
