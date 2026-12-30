/**
 * What each person of the town asks for in Rioplatense Spanish, in the order of the rules: the words that ask,
 * what is said by whoever is met below because of it, and the thanks, with what they answer to a yes and a no.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	"neighbor-1": {
		accepted: "Así me gusta. En mis tiempos también había gente así. Dos o tres.",
		declined: "No pasa nada. Llevo cuarenta años esperando. Una tarde más ni se nota.",
		waiting: "Tranquilo todo. Acá estoy, al lado del pozo, como siempre. El pozo también.",
		first: {
			ask: "Hace cuarenta años {$name} me corrió una escalera entera. Llegué arriba primero, pero nunca más la pude bajar silbando. ¿Te ocuparías?",
			thanks: "¿De verdad? Voy a subir la escalera de casa dos veces, nomás para festejar.",
		},
		second: {
			ask: "Apoyé mi bastón en una pared de ahí abajo, para atarme la bota. Fue hace once años. Debe seguir apoyado.",
			thanks: "¡Mi bastón! Está más derecho que yo. Siempre fue un poco creído.",
		},
		third: {
			ask: "Le debo una carta a Elvira, que vive allá abajo. La empecé cuando las escaleras eran nuevas. Ya está terminada, creo.",
			met: "¿De Tomé? A ver. «Querida Elvira: hoy hace frío.» Y nada más. Cuarenta años para eso. La voy a guardar.",
			thanks: "¿Se rio? Entonces valió la pena apurarse.",
		},
	},
	"neighbor-2": {
		accepted: "¡Bien! Te guardo un pan. Si tardás, te guardo el recuerdo de un pan.",
		declined: "Está bien. La masa también sabe esperar. Mejor que yo, incluso.",
		waiting: "Con calma. Lo que se saca antes de tiempo queda crudo por dentro.",
		first: {
			ask: "Necesito huesos para un caldo. No me preguntes de quién eran. Al caldo tampoco le importa.",
			thanks: "Qué buenos huesos. Tienen carácter. Mañana va a oler bien toda la cuadra.",
		},
		second: {
			ask: "Elvira vive ahí abajo y hace un año que come galleta. Llevale este pan antes de que se ponga igual.",
			met: "¿Pan de Ramona? ¿Todavía blando? No mires. Me lo voy a comer entero y me da un poco de vergüenza.",
			thanks: "¿Se lo comió de pie? Así se come el pan cuando es bueno.",
		},
		third: {
			ask: "{$name} me dejó sin la mitad de los clientes. No se los comió: los asustó. Para vender pan es lo mismo. ¿Me das una mano?",
			thanks:
				"Hoy vendí todo antes del mediodía. Qué bien le hace al negocio el silencio de {$name}.",
		},
	},
	"neighbor-3": {
		accepted: "¡Sí! ¡Es una misión! ¡Una misión de verdad! ¿Le puedo contar a todo el mundo?",
		declined: "Uf. Bueno. Le voy a preguntar al gato, pero el gato siempre dice que no.",
		waiting: "¿Ya? ¿Ya está? ¿Y ahora? ¿Y ahora?",
		first: {
			ask: "¡Se me cayó el caballero de madera por la reja! Se llama Don Valiente. Le tiene miedo a la oscuridad, así que apurate.",
			thanks: "¡Don Valiente! Dice que no lloró. Yo le creo, pero poquito.",
		},
		second: {
			ask: "Voy a volar desde el banco. El banco ya lo tengo. Me faltan las alas. ¡No le digas a mi mamá!",
			thanks:
				"¡Alas! ¡Qué olor horrible! ¡Son perfectas! Ahora las tengo que atar. ¿Sabés hacer nudos?",
		},
		third: {
			ask: "Abajo de mi cama vive {$name}. Mi mamá dice que no, que vive en el dungeon. ¡Eso es peor! ¿Le ganás por mí? Te presto la tapa.",
			thanks: "¡Miré abajo de la cama y no había nada! Bueno, un zapato. ¡Le ganaste!",
		},
	},
	"neighbor-4": {
		accepted: "¿En serio? ¿Ahí abajo? ¿Hoy? Yo de solo escucharte ya me senté.",
		declined: "Es la respuesta más sensata que escuché en todo el año.",
		waiting: "No me cuentes nada todavía. Contame cuando haya terminado, y de día.",
		first: {
			ask: "De noche, al lado de la laguna, se escucha un nombre: {$name}. No sé quién lo dice. No quiero saberlo. Quiero que pare.",
			thanks: "Anoche no se escuchó nada. No dormí igual, por el silencio. Pero gracias.",
		},
		second: {
			ask: "Bajé tres escalones con mi lámpara buena, se movió una sombra y la solté. La sombra era mía. La lámpara siguió bajando.",
			thanks: "¡Mi lámpara! Con esta ya son tres para ir al sótano. Un día capaz que voy.",
		},
		third: {
			ask: "Teo me apostó que bajaba y volvía antes de la cena. Era la cena de ayer. No es que me preocupe. Bueno, sí. Es eso.",
			met: "¿Ya cenaron? ¿Qué había? Decile a Ulises que gané: nunca dijimos qué cena. Igual, ¿para dónde era la salida?",
			thanks: "¿Volvió? ¿Y quiere que le pague? ¡Qué alivio! No le voy a pagar.",
		},
	},
	"neighbor-5": {
		accepted:
			"Gracias, corazón. Pero primero dormís, después comés, y después bajás. En ese orden.",
		declined: "Está muy bien decir que no. Mejor que decir que sí con esa cara de sueño.",
		waiting: "No hay apuro. ¿Dormiste? Eso sí me apura.",
		first: {
			ask: "Rufo vende de piso en piso con las botas rotas. ¡Rotas! Estas están secas y remendadas. Fijate que se las ponga.",
			met: "¿Berta te pidió que mires cómo me las pongo? Bueno. Mirá. Izquierda. Derecha. Decile que también me lavé los pies.",
			thanks: "¿Se las puso? ¿Las dos? Entonces hoy duermo yo también.",
		},
		second: {
			ask: "Teo me alquila el cuarto del fondo. Anoche no durmió en su cama, y esa cama la tendí yo. Alguien lo tendría que buscar.",
			met: "¿Berta me busca? ¿Con qué cara? ¿La de la sopa o la de los platos sin lavar? ...Vuelvo ya mismo.",
			thanks: "Ya está durmiendo. Con las botas puestas, pero durmiendo. Una cosa por vez.",
		},
		third: {
			ask: "Le presté una olla a alguien que bajaba. La persona volvió, y la olla no. Me parece un orden muy raro.",
			thanks: "¡Mi olla! Un poco abollada. Como todo lo que vuelve de ahí.",
		},
	},
	"neighbor-6": {
		accepted: "Gracias. Voy a dejar una flor para que te vaya bien. Una fresca.",
		declined: "Claro que sí. Hay cosas que florecen otro día.",
		waiting: "Las cosas buenas tardan. Pero vos no te olvides, que se marchitan.",
		first: {
			ask: "Dicen que abajo crece una flor que nadie plantó. Traela con un poco de su tierra, por favor. Las flores también extrañan.",
			thanks: "Mirá qué pálida. Le voy a presentar el sol de a poco, para que no se asuste.",
		},
		second: {
			ask: "Hace años que Elvira no ve un jardín. Llevale esta. Le dejé la raíz larga, para que la plante donde quiera.",
			met: "Huele a mojado. A lluvia. Me había olvidado de que la lluvia huele. Gracias a vos, y a Flora el doble.",
			thanks: "¿La puso al lado de la lámpara? Entonces va a andar bien. Elvira también.",
		},
		third: {
			ask: "Viene la helada, y mis macetas tienen frío. Con unas pieles las abrigo. No hace falta que sean lindas. Las macetas no miran.",
			thanks: "Quedaron como osos chiquitos. Ahora sí, que venga el frío.",
		},
	},
	"neighbor-7": {
		accepted: "Bien. Anoto el día en que saliste. Yo anoto todo.",
		declined: "Que no también es una respuesta. Corta. Me gustan las cortas.",
		waiting: "No tengo apuro. Estoy contando. No es lo mismo.",
		first: {
			ask: "Me falta un botón. Uno. Los conté cuarenta veces. Se cayó ahí abajo, y desde ahí me mira.",
			thanks: "Es ese. Dos agujeros, un poco creído. Ahora sí, me da la cuenta.",
		},
		second: {
			ask: "Me estoy cortando un abrigo, el último que hago. Necesito pieles que hayan visto peores inviernos que yo.",
			thanks: "Gruesas, tercas, sin lado bueno. Nos vamos a entender.",
		},
		third: {
			ask: "Rufo vende con las manos peladas. Se las medí desde acá, a ojo. Estos guantes le van. Decile que no discuta.",
			met: "¡Me quedan! ¿Cómo hizo Celina...? ¿A ojo? ¿Desde allá arriba? Ahora tengo miedo, pero no frío.",
			thanks: "Claro que le quedan. Igual me alegro. No lo andes contando.",
		},
	},
	"neighbor-8": {
		accepted: "Gracias. Despacio, por favor. Lo que se hace despacio sale entero.",
		declined: "Está bien. Un buen no vale más que un sí apurado.",
		waiting: "Espero. Me sale bien. Una vez esperé un año por una perla.",
		first: {
			ask: "{$name} me sacó la lupa una vez. No la quiero de vuelta, debe estar llena de dientes. Quiero que deje de mirar tan de cerca.",
			thanks: "¿Ya no está? Voy a mirar un rato el cielo. Para eso no hace falta lupa.",
		},
		second: {
			ask: "Se me cayó una piedrita ahí abajo. No vale nada. La llevé cincuenta años en el bolsillo, y ahora el bolsillo tiene frío.",
			thanks: "Mirala. Es fea, ¿no? Ahora respirá. Cincuenta años, y todavía me sorprende.",
		},
		third: {
			ask: "Estoy haciendo una última lámpara, muy chiquita. Para el vidrio necesito alas, de las que dejan pasar la luz. Nadie hace un vidrio tan fino.",
			thanks: "Miralas a la luz. ¿Ves? Volaron toda la vida para esto.",
		},
	},
	"adventurer-1": {
		accepted: "¡Perfecto! Yo iría, pero alguien se tiene que quedar a contarlo.",
		declined: "Sabia decisión. Yo una vez también dije que no. Una sola. De nueve.",
		waiting: "No hay apuro. Ya empecé a contar cómo termina, así que hacelo parecido.",
		first: {
			ask: "A {$name} ya le gané nueve veces. Lo que pasa es que no se enteró. ¿Me harías el favor de avisarle?",
			thanks: "¿Cayó? ¡Diez veces, entonces! La décima es tuya, pero la sumo con las mías.",
		},
		second: {
			ask: "Perdí las botas allá abajo. Peleando. Bueno, corriendo. Hacia la pelea. Si las ves apuntando para la salida, no saques conclusiones.",
			thanks: "¡Mis botas! ¿Viste para dónde apuntaban? ¿Sí? Ah. Qué linda tarde, ¿no?",
		},
		third: {
			ask: "Conté por ahí que {$name} me tiene miedo. Ahora quieren pruebas. Hagamos esto: vos te ocupás de las pruebas y yo de la historia.",
			thanks: "Ya lo conté. En mi versión fuimos juntos. Me pareció lo más justo.",
		},
	},
	"adventurer-2": {
		accepted: "Anotado. Llevá los pies por donde están los ojos. Es el mejor atajo que conozco.",
		declined: "Entendido. Lo borro. Dibujo con lápiz justamente por eso.",
		waiting: "Sigue en el mismo piso. Los pisos no se mueven. Lo revisé.",
		first: {
			ask: "Se me voló un mapa. Bajo tierra, sí. Quise buscar de dónde venía el viento, pero para eso necesito el mapa.",
			thanks: "Está todo. Hasta la mancha de café, que marca el norte.",
		},
		second: {
			ask: "Contraté a Teo para medir pasillos. Mide muy bien. Volver le sale peor. Debe estar en una esquina, y la va a tener medida.",
			met: "Esta sala mide diecinueve pasos. O veintiuno, si estás triste. Decile a Ingrid que ya encontré la salida. Ahora que viniste.",
			thanks: "Trajo las medidas. Hay una columna que dice «triste». No la voy a borrar.",
		},
		third: {
			ask: "Rufo vende mis mapas abajo. El último tiene un error: una escalera que no existe. Llevale este antes de que alguien la suba.",
			met: "¿Una escalera que no existe? Ah. Por eso ese señor volvió tan enojado. Dame, que yo los cambio.",
			thanks: "Un error menos en el mundo. Me quedan tres. Los tengo ubicados.",
		},
	},
	"adventurer-3": {
		accepted: "Gracias. Bajá despacio y volvé de día. Si no puede ser de día, volvé igual.",
		declined: "Está bien. Decir que no a tiempo también es cuidar una puerta.",
		waiting: "Sin apuro. Yo aprendí tarde, pero aprendí: nadie corre por gusto ahí abajo.",
		first: {
			ask: "{$name} anda cerca del camino que hace Amaru. Yo puedo ir, pero voy lento, y Amaru no. ¿Irías vos?",
			thanks: "Gracias. No le digas a Amaru que te lo pedí. Ya lo sabe, pero no le digas.",
		},
		second: {
			ask: "Amaru creció, y su capa no. Con unas pieles se la alargo. Coser me sale mejor que cocinar. No es decir mucho.",
			thanks: "Son buenas pieles. Va a quedar torcida, pero abrigada. Con eso alcanza.",
		},
		third: {
			ask: "Una vez Elvira me sostuvo la lámpara cuando yo no podía. Esta es para ella. No hace falta que le expliques.",
			met: "Fermín no me debía nada. Decile que la voy a dejar prendida, del lado de la escalera. Va a entender.",
			thanks: "Del lado de la escalera. Sí. Claro que sí.",
		},
	},
	"adventurer-4": {
		accepted: "Muy bien. Primero mirá dónde está la salida. Después, todo lo demás.",
		declined: "Respuesta correcta. Saber cuándo no ir es media materia.",
		waiting: "Todavía estás a tiempo. No corras. Bueno, corré si hace falta. Ya lo vimos en clase.",
		first: {
			ask: "Me falta un estudiante: Teo. Mandé a la clase a contar pisos y volvieron cinco de seis. Hasta seis cuento muy bien.",
			met: "¡Presente! Es lo que hay que decir, ¿no? Estaba contando los pisos. Voy por tres. ¿Este cuál es?",
			thanks:
				"Seis de seis. Le puse un nueve. El punto que falta es por no mirar dónde estaba la puerta.",
		},
		second: {
			ask: "El cuaderno con la lista quedó abajo. Están todos los nombres, también los que ya no contestan. No lo quiero perder.",
			thanks: "Están todos. Gracias. Mañana los leo de nuevo, en voz alta.",
		},
		third: {
			ask: "Mañana doy una clase sobre {$name}. Es teórica, y quisiera que siga siendo teórica. ¿Te ocupás de la parte práctica?",
			thanks:
				"Excelente. Me van a preguntar si corriste. Voy a decir que sí, y en el momento justo.",
		},
	},
	"adventurer-5": {
		accepted: "¡Eso! Pero no te vas con la panza vacía. Abrí la boca. Listo, ahora sí.",
		declined: "Sin problema. ¿Comiste? Entonces ya hiciste lo importante del día.",
		waiting: "Está todo a fuego lento. Vos también. Volvé cuando esté.",
		first: {
			ask: "Dejé una olla en el fuego, ahí abajo. Hace una semana. La sopa ya no me importa. La olla, sí.",
			thanks: "¡Mi olla! No te digo lo que había adentro. Ya le puse nombre.",
		},
		second: {
			ask: "Quiero hacer la sopa de huesos de mi abuela. Ella los compraba en la feria. Yo te tengo a vos, que es mejor que la feria.",
			thanks: "¡Qué huesos! Esto hierve hasta mañana. Te guardo un plato. Y otro, por las dudas.",
		},
		third: {
			ask: "Esta olla es para Elvira. No la inclines, no la sacudas, y no la abras. Si la abrís, dejale algo.",
			met: "¿Bosco te hizo bajar todo esto con la olla derecha? Y está tibia. ¿Cómo hace? Probá. Una cucharada. Dos.",
			thanks: "¿Repitió? ¡Repitió! Hoy lavo los platos cantando.",
		},
	},
	"adventurer-6": {
		accepted: "¡Ja! Aposté a que decías que sí. Ahora aposté a que volvés. No me falles.",
		declined: "Y yo que había apostado a que sí. Bueno. Había apostado poco.",
		waiting: "¿Cómo viene eso? Pregunto por las apuestas. No, pregunto por vos. Por las dos cosas.",
		first: {
			ask: "Una carta urgente para Rufo. Hace un mes que es urgente. Hoy corro para el otro lado, así que apuesto por vos.",
			met: "¿Urgente? A ver. «Rufo: no vayas a la feria del martes.» Ah. Fui. Ahora entiendo lo de la cabra.",
			thanks: "¿Te contó lo de la cabra? ¡Yo estaba ahí! Perdí un montón de plata con esa cabra.",
		},
		second: {
			ask: "Se me cayó una encomienda mientras corría. Yo nunca pierdo nada. Nunca. Así que esto no pasó, y vos no la estás buscando.",
			thanks: "¿Qué encomienda? Yo no perdí nada. Gracias por no traérmela.",
		},
		third: {
			ask: "Probé a Teo en el correo. Le di una carta y salió corriendo. Rapidísimo. Para cualquier lado. Apuesto a que sigue.",
			met: "¿La carta? La entregué. No sé a quién, pero se puso contento. ¿Me echaron? ¿Y arriba para dónde queda?",
			thanks: "¿La entregó y todo? Me debo plata a mí misma. Igual, no le doy otra.",
		},
	},
	"adventurer-7": {
		accepted: "Uno te lo agradece mucho. Demasiado, quizás. Disculpá.",
		declined: "Por favor, faltaba más. Uno no debería haber preguntado. Disculpá.",
		waiting: "Uno no quiere apurarte. Uno solamente pasaba. Varias veces.",
		first: {
			ask: "Uno desafió a {$name} con la mayor cortesía. No contestó: atacó. ¿Te molestaría insistir de parte de uno?",
			thanks:
				"Uno espera que haya sido una pelea correcta. ¿No? Bueno. Uno igual agradece el resultado.",
		},
		second: {
			ask: "Uno se sacó los guantes para dar la mano. Era la mano de un esqueleto. Los guantes quedaron ahí, por la impresión.",
			thanks:
				"¡Los guantes! Uno los extrañaba. Disculpá que no te dé la mano: me los estoy poniendo.",
		},
		third: {
			ask: "La bolsa de golpear se rompió. Uno le pidió perdón. Con unas pieles se podría arreglar, si no es demasiada molestia.",
			thanks: "Son perfectas. Uno le va a pegar con todo el respeto.",
		},
	},
	"adventurer-8": {
		accepted: "Bien.",
		declined: "Bien también.",
		waiting: "Hace calor para esperar. Espero igual.",
		first: {
			ask: "{$name}. Pelea bien. Yo bajo a otro lado. No me gusta dejar cosas a medias.",
			thanks: "Bien. Yo hubiera tardado menos. No mucho menos.",
		},
		second: {
			ask: "Dejé una piedra con tres rayas. Marca un camino que ya nadie busca. La quiero acá.",
			thanks: "Es esta. Todavía está fría. Gracias.",
		},
		third: {
			ask: "Tres personas subieron con la misma herida. {$name}. Vos tenés buenas manos. Andá.",
			thanks: "Nadie más va a subir con esa herida. Tomá. Hablé un montón.",
		},
	},
	"adventurer-9": {
		accepted: "¡Sí! ¡Sabía! ¡Bueno, no sabía! ¡Pero tenía muchas ganas!",
		declined: "¡No importa! ¡Le pregunto a otra persona! ¡O a vos, en un rato!",
		waiting: "¡Me estoy portando con mucha paciencia! ¡Fermín dice que se nota poco!",
		first: {
			ask: "¡Encontré a {$name}! ¡Y me escondí! ¡Fue un escondite buenísimo! Fermín dice que todavía no. ¿Vas vos y después me contás?",
			thanks:
				"¡Contame todo! ¿Hizo ruido? ¿Vos hiciste ruido? ¡Yo hubiera hecho un ruido tremendo!",
		},
		second: {
			ask: "¡Perdí la lámpara del Gremio! Fermín cree que está en mi bolso. Técnicamente, ¡en mi bolso hay lugar para una lámpara!",
			thanks: "¡Gracias, gracias, gracias! Ahora está en mi bolso. ¡Nunca mentí!",
		},
		third: {
			ask: "¡Casilda dice que las alas atraen los rayos! Dijo que tal vez. ¡Yo escuché que sí! ¿Me traés? Es un experimento chiquito.",
			thanks: "¡Alas! Si escuchás un trueno, soy yo. Si escuchás dos, ¡buscá a Fermín!",
		},
	},
	"adventurer-10": {
		accepted:
			"Voy a poner tu nombre en los agradecimientos. Son cuatro páginas. Va por orden de miedo.",
		declined: "Anotado. «No, gracias.» Es el testimonio más claro que tengo hasta ahora.",
		waiting: "No te apures por el libro. El libro no se apura por nadie.",
		first: {
			ask: "Perdí el capítulo tres. Iba leyendo mientras caminaba, y se me terminó el piso antes que el párrafo.",
			thanks:
				"¡El capítulo tres! Alguien escribió en los márgenes. Con garras. Tiene bastante razón.",
		},
		second: {
			ask: "Nota al pie: las alas brillan cerca de los cristales. O yo miré demasiado tiempo. Necesito más alas, o dormir. Alas.",
			thanks: "Estas brillan, seguro. O es el sueño. Lo aclaro en una nota al pie.",
		},
		third: {
			ask: "Estoy escribiendo sobre {$name}. El último párrafo tiene que contar cómo termina, y los finales me salen muy mal.",
			thanks: "«Y entonces perdió.» No, muy seco. ¿Te puedo nombrar? Ya te nombré.",
		},
	},
	"adventurer-11": {
		accepted: "¡Qué lindo! Se levantó viento justo cuando dijiste que sí. ¿Lo sentiste?",
		declined: "Está bien. No todo levanta vuelo al primer intento. Preguntale a mi barrilete.",
		waiting: "Yo espero mirando para arriba. Es lo que mejor me sale.",
		first: {
			ask: "Solté el barrilete ahí abajo, un segundo. Un segundo es mucho. Debe estar enganchado en algo, mirando el techo.",
			thanks: "¡Está enterito! Un poco serio, nomás. Es que ahí abajo no tenía con quién reírse.",
		},
		second: {
			ask: "Quiero hacer un barrilete que aguante las goteras. De piel. Va a ser pesado y feo, y lo voy a querer igual.",
			thanks: "Con esto alcanza. Si un día ves pasar una piel volando, saludala.",
		},
		third: {
			ask: "Rufo dice que vende de todo, menos barriletes. Me dio pena. Llevale este. Que lo cuelgue, aunque no lo venda.",
			met: "¿Un barrilete? ¿Acá? No lo va a comprar nadie. ...¿Viste que se mueve solo? Lo dejo colgado. No está en venta.",
			thanks: "¿No lo quiere vender? Entonces le gustó. ¡Qué alegría!",
		},
	},
	"adventurer-12": {
		accepted: "Gracias, mi vida. Llevate un sorbo de agua, y el primero, ya sabés, para la tierra.",
		declined: "No te preocupes, mi vida. Lo que no crece hoy, crece mañana.",
		waiting: "Yo tengo paciencia de papa, mi vida. Andá a tu paso, que acá estoy.",
		first: {
			ask: "Son papas para Elvira, mi vida. Decile que la primera es para la tierra, y que no haga trampa con la más chiquita.",
			met: "¿Papas de Saturnina? ¿Y que no haga trampa? ...Siempre sabe cuál voy a elegir. Está bien. La grande.",
			thanks: "¿Enterró la grande? Muy bien, mi vida. La tierra se da cuenta.",
		},
		second: {
			ask: "{$name} me pisó el surco de abajo tres noches seguidas. Yo tengo paciencia, mi vida, y las papas también. Pero ya cansa.",
			thanks:
				"Ya está tranquilo el surco. Cuando coseche, la segunda papa es tuya. La primera ya sabés de quién es.",
		},
		third: {
			ask: "Dejé la pala clavada al lado de una papa, para acordarme de la papa. De la papa me acuerdo. Lo que falta es la pala.",
			thanks: "¡La pala! ¿Y la papa? ¿Seguía ahí? Qué obediente.",
		},
	},
	"adventurer-13": {
		accepted: "¡Gracias! Te dejo una lámpara prendida en la puerta, para la vuelta.",
		declined: "Ningún problema. ¡Buen día igual! Los «no» también se dicen con luz.",
		waiting: "La lámpara de la puerta sigue prendida. Le pongo aceite todas las noches.",
		first: {
			ask: "Dejé una lámpara prendida y ya no la veo desde la escalera. Se habrá quedado sin aceite. O se habrá sentido sola.",
			thanks: "¡Hola! Perdón, le hablaba a la lámpara. ¡Y hola a vos! ¡Buen día!",
		},
		second: {
			ask: "Rufo atiende a oscuras para ahorrar aceite. La semana pasada vendió un queso en vez de un escudo. Llevale esta, por favor.",
			met: "¡Cuánta luz! A ver... ¿Esto es un queso? ¿Y entonces qué le vendí al señor del casco? Gracias. Creo.",
			thanks: "¿Ya ve lo que vende? Pobre. Pero es mejor así. Casi siempre es mejor así.",
		},
		third: {
			ask: "{$name} apaga mis lámparas. De a una, con mucho cuidado. Me da un poco de pena, pero no tengo otras.",
			thanks: "Anoche quedaron todas prendidas. Puse una más ahí, donde estaba. Para quien pase.",
		},
	},
	"adventurer-14": {
		accepted: "Bien. El cuervo va a mirar cómo te va. No le des comida. Ya comió.",
		declined: "Bien. Prefiero un no a tiempo. El cuervo también.",
		waiting: "No lo olvidé. El cuervo menos. Pero hay tiempo.",
		first: {
			ask: "Colmillos, con la punta entera. Lo que preparo con eso cura a mucha gente. Más de la que me cae bien.",
			thanks: "Buena punta. De acá salen doce remedios y una sola venganza.",
		},
		second: {
			ask: "Al cuervo se le cayó un botón ahí abajo. Se pasa el día mirando el lugar donde no está. No lo aguanto más.",
			thanks: "Lo agarró y se fue sin saludar. Está contento. Yo también, y tampoco se me nota.",
		},
		third: {
			ask: "El cuervo dice «{$name}» antes del desayuno. Cuando dice un nombre, termina mal para alguien. Que sea para {$name}.",
			thanks: "Hoy el cuervo dijo otra cosa. Dijo «pan». Fue una mañana hermosa.",
		},
	},
	"adventurer-15": {
		accepted: "Muy amable. Les voy a contar a mis vecinos. Van a quedarse callados de la emoción.",
		declined: "Faltaba más. Si algo se aprende en mi trabajo es a no apurar a nadie.",
		waiting: "Tranquilidad. Donde trabajo yo, nadie llega tarde.",
		first: {
			ask: "Un vecino mío se está desarmando. Le faltan unos huesos. No tienen que ser los suyos, no es quisquilloso.",
			thanks: "Le quedan un poco grandes. Está encantado. Dice que por fin es alto.",
		},
		second: {
			ask: "Presté la pala ahí abajo. No devuelven las cosas, pero no es de malos: se distraen. ¿Me la traerías?",
			thanks: "Mi pala. Y limpia, ¿viste? Ya te decía yo que no son malos.",
		},
		third: {
			ask: "{$name} no deja descansar a nadie. Entra, hace ruido, patea las lápidas. A mis vecinos les cuesta volver a dormirse.",
			thanks: "Silencio total. Todos te lo agradecen, a su manera: nadie dijo nada.",
		},
	},
	"adventurer-16": {
		accepted: "Bien. Si encontrás una puerta trabada, empujá del lado de la bisagra. Ella ayuda.",
		declined: "Está bien. Un camino cerrado hoy se abre mañana. Así es el oficio.",
		waiting: "Seguí tu camino con calma. Yo mientras barro este.",
		first: {
			ask: "Yo abro un paso y {$name} me lo cierra. Lo abro, y me lo cierra. Con las piedras puedo. Con las dos cosas a la vez, no.",
			thanks: "Camino abierto. Cuando pases por ahí no vas a notar nada. De eso se trata.",
		},
		second: {
			ask: "Me quedó un martillo de mi abuela ahí abajo. El hierro se acuerda, así que me espera. Pero no me gusta hacerlo esperar.",
			thanks: "Acá está. Dale los buenos días. ...Eso. Ahora ya te conoce.",
		},
		third: {
			ask: "Teo me sostenía una puerta mientras yo le ponía la bisagra. Me fui a buscar un clavo. Para mí que la sigue sosteniendo.",
			met: "¿Ya la puedo soltar? ¿Seguro? Es que Dayo dijo «un minuto». ...No era una puerta importante, ¿no?",
			thanks: "¿La seguía sosteniendo? Tiene madera de bisagra. Le voy a pagar el minuto entero.",
		},
	},
	"adventurer-17": {
		accepted: "Gracias. Lunes también te lo agradece. Eso que te hace en la manga es gracias.",
		declined: "No pasa nada. Lunes tampoco quiso ir. Y eso que se lo pregunté bien.",
		waiting: "Yo mientras cuento. Uno, dos, Lunes, cuatro...",
		first: {
			ask: "Conté el rebaño dos veces y me da uno menos. Falta Martes. Es chiquito, y sigue a cualquiera que parezca saber adónde va.",
			thanks:
				"¡Martes! ¿Te siguió todo el camino? Entonces parecés saber adónde vas. Ahora sí me da.",
		},
		second: {
			ask: "{$name} anda rondando al rebaño. El lobo ya gruñó, que es su manera de pedirte un favor. Yo te lo pido con palabras.",
			thanks: "El lobo dejó de gruñir. Te miró y se acostó. No sabés lo que vale eso.",
		},
		third: {
			ask: "Es lana para Rufo. Dice que la vende, pero yo lo vi: se la mete adentro de la camisa. Hace frío ahí abajo.",
			met: "Lana, sí, para vender. Muy buena mercadería. ...¿Olwen me vio? Bueno. Es que hace frío.",
			thanks: "¿Te lo confesó? La próxima le mando un chaleco y no decimos nada.",
		},
	},
	"adventurer-18": {
		accepted: "¡Gracias! Te tallaría un «buen viaje», pero no sé si va con be larga.",
		declined: "Está bien. No hay nada tallado en piedra. Bueno, conmigo casi todo. Pero esto no.",
		waiting:
			"Hay tiempo. Mientras tanto corrijo una piedra. Es más grande que la última vez que miré.",
		first: {
			ask: "Perdí el martillo al lado de una piedra que dice «no olbidar el martillo». La tallé yo. Se nota.",
			thanks: "¡El martillo! ¿Y la piedra seguía ahí? Qué bien. Es una de mis mejores.",
		},
		second: {
			ask: "Es una piedra para la puerta de Elvira. Dice «Elvira», nada más. Revisé la ortografía cuatro veces.",
			met: "«Elbira». Con be larga. ...No le digas nada. Es la puerta más linda de todo el piso.",
			thanks: "¿Le gustó? ¿Dijo algo de la ortografía? ¿No? ¡Cuatro veces la revisé!",
		},
		third: {
			ask: "Tallé un mojón que dice «cuidado con {$name}». Ya le rompió una esquina. Preferiría cambiar el texto.",
			thanks: "Ahora dice «acá no hay nadie». Es el primer mojón alegre que hago.",
		},
	},
	"adventurer-19": {
		accepted: "¡Magnífico! Lloraría, pero las lágrimas las tengo guardadas para el segundo acto.",
		declined: "¡Qué dolor! No, mentira. ¿Me salió bien? El dolor es lo que más practico.",
		waiting: "El público espera. El público soy yo. Tomate tu tiempo: soy muy buen público.",
		first: {
			ask: "Perdí la máscara de villano. Sin ella soy encantador, y la obra dura cuatro minutos. Es de terciopelo. No. De madera.",
			thanks: "¡Ja, ja, ja! Así se ríe el villano. ¿Te dio frío? ¿No? Voy a ensayar.",
		},
		second: {
			ask: "{$name} entró en escena sin aviso, y el público huyó. Fue mi mejor final, pero no lo puedo repetir todas las noches.",
			thanks:
				"Cayó el telón para {$name}. ¿Hiciste la reverencia? Decime que hiciste la reverencia.",
		},
		third: {
			ask: "Teo hace de árbol en mi obra. Le dije: «buscá tu lugar en el bosque». Se lo tomó muy en serio.",
			met: "Soy un árbol. ...¿Ya terminó la función? Pensé que el silencio era parte. ¿Estuve bien? ¿Me viste las ramas?",
			thanks: "¿Seguía de árbol? Eso no se enseña. El martes lo asciendo a arbusto con texto.",
		},
	},
	"adventurer-20": {
		accepted: "Genial. Perdón, no te estaba mirando, pero sí te escuché. ¿Me pasás esa llave?",
		declined: "Ajá. Sin problema. Esperá, ¿dijiste que no? Ajá. Sin problema igual.",
		waiting: "¿Eh? Ah, eso. Cuando puedas. Tengo once tornillos para entretenerme.",
		first: {
			ask: "Se me escapó un pájaro. De bronce, no de los otros. Hace tic, tic, tac. Si hace tac, tac, tic, contá hasta diez antes de tocarlo.",
			thanks:
				"Tic, tic, tac. Perfecto. Le agregaron una tuerca. No sé quién. Es una tuerca muy buena.",
		},
		second: {
			ask: "Estoy copiando un ala. Con dibujos no sale: los dibujos no se doblan. Necesito alas de verdad, de las que ya nadie usa.",
			thanks: "Mirá cómo dobla acá. ¡Acá! Perdón. Te estoy gritando un ala.",
		},
		third: {
			ask: "Este pájaro canta cuando amanece, y Elvira vive donde no amanece. Le puse la hora de arriba, para que sepa.",
			met: "¿Canta cuando amanece arriba? ...Hace años que trato de adivinarlo. Siempre le erro por poco. Ponelo ahí, cerca.",
			thanks: "¿Cantó y ella sonrió? Entonces funciona. Y el pájaro también.",
		},
	},
	"adventurer-21": {
		accepted: "¡Buen viento! En un barco eso es gracias. También es chau. También es hola.",
		declined: "Está bien. La marea baja, la marea sube. Te pregunto otro día.",
		waiting: "Sin apuro. Estoy hablando con mi pescado. Escucha muy bien.",
		first: {
			ask: "Perdí las botas. En un barco se anda sin zapatos, y me olvido de que las tengo puestas. O de que no.",
			thanks: "¡Mis botas! Y en una vive un cangrejo. Que se quede. Yo uso la otra.",
		},
		second: {
			ask: "Es una carta para Rufo. Él camina todos los pisos. Le pregunto si vio un río por ahí abajo.",
			met: "¿Un río? Una vez vendí un balde de agua. Fresquísima. ...Ahora que lo pienso, nunca pregunté de dónde salía.",
			thanks:
				"¿Vendió un balde de agua? ¿De allá abajo? ¡Entonces hay un río! O una gotera. ¡Pero yo digo que es un río!",
		},
		third: {
			ask: "{$name} duerme justo donde se escucha el agua, y ronca. No me deja oír el río. ¿Venís conmigo a pedir silencio?",
			thanks: "¡Qué silencio! Escuchá. No, escuchá bien. Ahí. ¿Oíste? ¡Eso fue una gota!",
		},
	},
};
