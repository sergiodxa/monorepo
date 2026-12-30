/**
 * What the adventurers of the Guild leave below, say when they are met there and remember later in town, in
 * Rioplatense Spanish. What goes over a head fits in a bubble on an upright phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	notices: {
		fight: "En este piso hay una pelea, y alguien la está dando.",
		hurt: "Alguien llama, sin mucha fuerza. Está en este piso.",
		met: "{$name} está en plena pelea.",
		walking: "{$name} va con vos. Lleguen a la ciudad, por el camino que quieras.",
		home: "{$name} está en casa. El Gremio te pagó {$coins} monedas.",
		carried: "El Gremio encontró a {$name} y ya está en casa. Se va a recuperar.",
		fell: "El Gremio también trajo a {$name}. Se va a recuperar.",
	},
	trace: {
		fire: "Un fuego que alguien apagó con cuidado. Las piedras de alrededor están frías.",
		whose: "Las piedras están puestas como las pone {$name}. {$name} durmió acá, y siguió.",
		bundle: "Un atado, bien anudado. Alguien piensa volver a buscarlo. Mejor dejarlo.",
		note: "Una nota",
		coldFire: "Un fuego apagado",
		left: "Algo que dejaron",
		leave: "Lo dejás donde estaba.",
	},
	hurt: {
		pays: "El Gremio te paga {$coins} monedas si llegan a la ciudad. {$name} no puede pelear.",
		busy: "Ya estás acompañando a alguien. Volvé por {$name} después.",
		stay: "Ahora no",
		take: "Ir juntos",
	},
	/** What the Guild gave for the walk home. */
	paid: "El Gremio te paga {$coins} monedas.",
	/** What each one leaves, says and remembers. */
	people: {
		"adventurer-1": {
			note: "Acá estuvo Ragnar. Tres gigantes, de un soplido. Bueno: dos murciélagos. Pero grandes.",
			bundle:
				"Un cuerno para beber envuelto en un paño rojo. Tiene tallado el nombre de Ragnar, bastante más grande de lo necesario.",
			call: "¡Ja! ¡Por fin llega el público!",
			thanks: "¡Ganamos! En mi historia también estás.",
			rescued: "Despacio. Como si fuera idea mía.",
			"foe-near": "Ese es para vos. Soy así, generoso.",
			hurt: "¡Ay! ¡Eso no va en la historia!",
			ask: "Se me rompió un escalón. Un escalón cobarde, por la espalda. La rodilla no quiere saber nada con las escaleras. ¿Me acompañás a casa? Lo cuento de manera que quedes bien.",
			home: "¡En casa! Por mi cuenta también llegaba. En una semana o dos. No, escuchá: gracias. Esta va en serio.",
			later: {
				note: "¿Leíste mi nota? Entonces sabés lo de los murciélagos. En la ciudad son gigantes. Dejémoslo así.",
				fight:
					"¿La pelea de allá abajo? La cuento todas las noches. Ya mide una cabeza más, tu personaje.",
				home: "La rodilla anda bien. A todos les digo que te traje yo a vos. Ingrid se rió una hora. Ella sabe.",
			},
		},
		"adventurer-2": {
			note: "De la escalera hasta acá, cuarenta y un pasos. La pared de la izquierda miente. No le creas. Ingrid.",
			bundle:
				"Un rollo de mapas atado con hilo verde. Las puntas están dobladas como las dobla Ingrid.",
			call: "A tu izquierda. No, a la mía.",
			thanks: "Buen ángulo. Lo anoto.",
			rescued: "Doce salas. Con doce puedo.",
			"foe-near": "Hay uno adelante. No lo dibujo.",
			hurt: "Cuidado. Ese es el brazo de dibujar.",
			ask: "Medí mal la caída. El tobillo lo confirma. Tengo dibujada la salida, pero alguien la tiene que caminar conmigo. ¿Venís?",
			home: "En casa, y por la ruta que tenía marcada. El Gremio te paga por piso. Les revisé la cuenta. Está bien.",
			later: {
				note: "Leíste mi nota sobre la pared. Volví y la medí otra vez. Sigue mintiendo.",
				fight: "Dibujé la sala donde peleamos. Vos sos la cruz chiquita del medio. No se movió.",
				home: "El tobillo vuelve a trazar derecho. Marqué dónde me encontraste. Con una estrellita.",
			},
		},
		"adventurer-3": {
			note: "Agua a la derecha, seca. Fuego a la izquierda, tibio hasta el mediodía. Descansá acá si hace falta. Fermín.",
			bundle: "Dos tazas envueltas en una bufanda vieja. Una nunca se usó. Son de Fermín.",
			call: "Quedate cerca de la pared. Estoy bien.",
			thanks: "Buenas manos. Hoy volvé temprano.",
			rescued: "Despacio está bien. Despacio se llega.",
			"foe-near": "Dejá que venga. No corras.",
			hurt: "No es nada. Seguí caminando.",
			ask: "La rodilla dijo basta. Algunos inviernos hace eso. Podría esperar acá a que se le pase, pero dejé la sopa al fuego. ¿Me acompañás?",
			home: "En casa. Subí a mucha gente por esa escalera. Es raro que esta vez me suban a mí. Gracias.",
			later: {
				note: "Así que encontraste donde descansé. ¿Descansaste? No. Nadie descansa. Lo voy a escribir más grande.",
				fight:
					"Te quedaste, allá abajo. Casi todos pasan corriendo. Lo hubiera entendido. Pero te quedaste.",
				home: "La rodilla anda bien. Anoche puse un tercer plato en la mesa. Vení un día. La sopa es mala.",
			},
		},
		"adventurer-4": {
			note: "Lección para quien venga después: contá las puertas antes que los enemigos. Firma, Mirta.",
			bundle: "Una tiza y una pizarra chica con seis nombres y seis tildes. La letra es de Mirta.",
			call: "¡Mirá mis pies! ¡Esa es la lección!",
			thanks: "Un diez. Y gracias.",
			rescued: "Regla uno: volvemos las dos partes.",
			"foe-near": "¿Quién lo ve? Levante la mano. Bien.",
			hurt: "Una maestra también se cae. Sigamos.",
			ask: "Les dije a mis alumnos que nunca bajaran sin compañía, y bajé sin compañía. El tobillo me está dando la lección. ¿Me llevás a casa? Te lo cuento como tarea.",
			home: "Subieron dos, volvieron dos. Esa cuenta me gusta. Hoy las tildes son tuyas.",
			later: {
				note: "¿Leíste mi lección? A ver, entonces. ¿Qué contamos primero? Las puertas. Muy bien.",
				fight:
					"Conté en clase cómo peleaste conmigo. Me preguntaron si hacés la tarea. Dije que por supuesto.",
				home: "El tobillo está bien. La clase te escribió una carta. Tiene tres errores de ortografía. Los dejé.",
			},
		},
		"adventurer-5": {
			note: "Hay pan abajo de la piedra chata. Si está verde, ya no es pan. Comé bien. Bosco.",
			bundle:
				"Una sartén envuelta en un trapo que todavía huele a ajo. Por acá baja una sola persona que cocina: Bosco.",
			call: "¡Ojo con la sartén! ¡Y con el grande!",
			thanks: "Vení a comer. Es una orden.",
			rescued: "Apoyate en mí. No, pará. Al revés.",
			"foe-near": "¡En la mesa no! ¡Sacalo de acá!",
			hurt: "Ay. Un horno me trató peor.",
			ask: "Me resbalé con mi propia sopa. No se lo cuentes a nadie. Tengo el pie como un pan de campo. ¿Me subís? Hay una olla esperando, y no se revuelve sola.",
			home: "¡En casa, y la olla no se quemó! Sentate. ¿No? Entonces llevátelo. Te ganaste un plato caliente.",
			later: {
				note: "¿Encontraste el pan? ¿Y estaba verde? Bien. Me tenía preocupado ese pan.",
				fight: "Después de esa pelea hice un guiso y le puse tu nombre. Es fuerte. Le falta sal.",
				home: "El pie volvió a su tamaño. Todos los días te aparto un plato. Me lo termino comiendo yo, pero lo aparto.",
			},
		},
		"adventurer-6": {
			note: "Te apuesto diez monedas a que no parás a leer esto. ¡Ja! Me debés diez monedas. Lía",
			bundle:
				"Un morral con una sola carta adentro. Atrás dice: si lo encontraste, corré. Es de Lía.",
			call: "¡Te apuesto a que bajo más que vos!",
			thanks: "¡Te debo una! ¡Contáselo a todos!",
			rescued: "¡Rápido! Bueno. Lo rápido que pueda.",
			"foe-near": "¡Izquierda! ¡Está a la izquierda!",
			hurt: "¡Ay! ¡Esa no cuenta!",
			ask: "Corrí por la escalera en una sala oscura. Gané la carrera. Después perdí contra la pared. ¿Me llevás a casa? Tengo cartas para entregar, y una es de amor.",
			home: "¡Llegamos! Un récord, con tres piernas buenas entre dos. La carta de amor llega hoy, gracias a vos.",
			later: {
				note: "¡Así que paraste a leerla! Me debés diez monedas. Bueno, cinco. Bueno, nada. Pero gané.",
				fight:
					"¡Le conté esa pelea a todo el mundo! La noticia llegó antes que vos. En algunas calles tenías alas.",
				home: "La pierna anda bien, esta mañana le corrí una carrera a un gato. Perdí. En la carta de amor dijeron que sí.",
			},
		},
		"adventurer-7": {
			note: "Uno pide disculpas por el estado de la sala. Uno andaba con apuro. Con respeto, Tadeo.",
			bundle:
				"Un par de vendas lavadas y dobladas en un cuadrado perfecto. Nadie más que Tadeo las dobla así.",
			call: "¡Buen día! Uno está algo ocupado.",
			thanks: "Un placer. De verdad. Uno agradece.",
			rescued: "Después de usted. Uno insiste.",
			"foe-near": "Disculpe. Hay alguien ahí atrás.",
			hurt: "Perdón. Uno estaba en el medio.",
			ask: "Sepa disculpar que uno no se levante. Uno dio una piña excelente a lo que resultó ser una pared. La muñeca es una cosa, el pie es otra. ¿Podría uno pedirle el brazo hasta la ciudad?",
			home: "Uno está en casa, y es gracias a usted. Uno le daría la mano, pero le queda la izquierda. Ahí está. Un honor.",
			later: {
				note: "Leyó la nota de uno. Uno espera que la letra se entendiera. Tenía los guantes puestos.",
				fight:
					"Uno piensa seguido en esa pelea. Unos modales hermosos. Los suyos, claro, no los de ellos.",
				home: "La mano está bien, gracias. Uno saludó a una pared esta mañana, de lejos. Hicimos las paces.",
			},
		},
		"adventurer-8": {
			note: "Frío. Bien. Seguí. S.",
			bundle: "Una piedra envuelta en lana blanca, fría todavía. Es de Sunna.",
			call: "Son cuatro. Tengo dos.",
			thanks: "Rapidez. Bien. Gracias.",
			rescued: "Yo camino. Vos mirá.",
			"foe-near": "Ahí. Abajo.",
			hurt: "El frío ayuda. Seguí.",
			ask: "Se rompió el hielo. Mi hielo. Duele la pierna. La casa queda lejos. ¿Venís conmigo?",
			home: "En casa. No hablaste en el camino. Eso estuvo bien. Gracias.",
			later: {
				note: "La leíste. Era corta. Sigue siendo verdad.",
				fight: "Esa pelea. Diste calor. No lo digo mucho.",
				home: "La pierna, bien. Te dejé hielo en la puerta. Se derritió. Era un regalo.",
			},
		},
		"adventurer-9": {
			note: "¡ACÁ ESTUVE YO! ¡AMARU! ¡Llegué hasta acá! ¡Si ves a Fermín decile que fue menos!",
			bundle:
				"Una lámpara con un dibujito de dos personas abajo de un sol. Amaru lo dibuja en todas partes.",
			call: "¡Mirá! ¡Mirá! ¡Me está saliendo!",
			thanks: "¿Viste? ¡Lo hicimos! ¡Entre los dos!",
			rescued: "¡Puedo caminar! ¡Mirá! Ay. ¡Puedo!",
			"foe-near": "¡Ahí hay uno! ¡Yo lo vi antes!",
			hurt: "¡Ay! ¡No dolió! ¡Dolió un poquito!",
			ask: "¡Viniste! Me caí de una piedra. Me había subido para ver más lejos. ¡Y vi más lejos! Pero se me trabó el pie. ¿Me llevás a casa? ¡Por favor no le digas a Fermín que fue una piedra!",
			home: "¡Llegamos! Le conté a Fermín lo de la piedra. ¡No me aguanté! Hizo sopa. ¡Es horrible! ¿Querés?",
			later: {
				note: "¡Viste mi nota! ¡La viste de verdad! ¿Le dijiste a Fermín que fue menos? ¿Qué piso le dijiste?",
				fight:
					"¡Le conté a Fermín toda nuestra pelea! ¡Dos veces! Se quedó callado un rato y después dijo: bien.",
				home: "¡El pie ya está! No me subo más a las piedras. A las chiquitas. A las chiquitas sí.",
			},
		},
		"adventurer-10": {
			note: "La tercera inscripción es falsa. (1) No citar. Casilda. (1) La hice yo, para practicar.",
			bundle:
				"Un libro con once señaladores. En la primera hoja dice: propiedad de Casilda, devolver antes del jueves.",
			call: "¡Atrás tuyo! ¡Ver página cuarenta!",
			thanks: "Notable. Te voy a citar con nombre.",
			rescued: "Leí que caminar cura. Veremos.",
			"foe-near": "Una fuente viva. ¡Alejala de mí!",
			hurt: "Esto va a necesitar una nota al pie.",
			ask: "Iba leyendo y caminando. Las fuentes coinciden en que conviene hacer una sola cosa. Creo que me torcí el tobillo. (1) ¿Me acompañás a casa? (1) Lo consulté.",
			home: "En casa, con los once señaladores. Lo voy a dejar escrito: la autora le debe la vuelta a una persona muy amable.",
			later: {
				note: "¡Leíste mi nota, con nota al pie y todo! Nadie lee las notas al pie. Me emociona.",
				fight: "Ya redacté nuestra pelea. Aparecés en casi todas las páginas. Tiene índice.",
				home: "El tobillo sanó, como anticipaba la página doce. Estás en los agradecimientos. En primer lugar.",
			},
		},
		"adventurer-11": {
			note: "La corriente viene de la izquierda. Seguila y salís antes de la cena. Nilo",
			bundle:
				"Un barrilete doblado hasta caber en un bolsillo. El hilo tiene esos nudos que solamente hace Nilo.",
			call: "¡Tengo viento a favor! ¡Entrá!",
			thanks: "Ya sopló todo. Muchas gracias.",
			rescued: "Ya peso menos. Vamos flotando.",
			"foe-near": "Algo mueve el aire por allá.",
			hurt: "Una ráfaga. Nada más que eso.",
			ask: "Salté, y el viento tenía otros planes. Suele pasar. Caí con la cadera, y el barrilete me cayó encima. ¿Me soplás hasta casa?",
			home: "¡Aire fresco! Lo olía desde tres pisos más abajo. Llevás bien a la gente. Mejor que el viento.",
			later: {
				note: "¿Seguiste la corriente? Es de las buenas. La dejé andando.",
				fight:
					"Remonté el barrilete al día siguiente de la pelea. Subió más que nunca. Creo que estaba escuchando.",
				home: "La cadera está bien, cruje nada más cuando va a llover. Hoy llevá paraguas.",
			},
		},
		"adventurer-12": {
			note: "Planté una papa junto a la pared, mi vida. Si ya salió, no la pises. Saturnina",
			bundle:
				"Una bolsita de papas para sembrar, cada una con una carita dibujada. De Saturnina, seguro.",
			call: "¡Ojo con las raíces, mi vida!",
			thanks: "Gracias, mi vida. Sos buena tierra.",
			rescued: "Prestame ese brazo, mi vida.",
			"foe-near": "Ahí viene un yuyo, mi vida.",
			hurt: "Ay, mis huesos. Vos seguí, mi vida.",
			ask: "Mi vida, qué lindo ver una cara. Me senté a sacar una raíz, y al final la raíz me sacaba a mí. La espalda no quiere escaleras. ¿Acompañás a casa a esta jardinera vieja?",
			home: "En casa, mi vida, y con las botas puestas. Tengo una papa para vos. No, llevate dos. Hay que comer.",
			later: {
				note: "¿Viste mi papa, mi vida? ¿Ya salió? Ah, bueno. Se toman su tiempo. Yo también.",
				fight: "Les conté esa pelea a las papas, mi vida. Crecieron. Les gusta una buena historia.",
				home: "La espalda está derecha como una zanahoria, mi vida. Más que mis zanahorias, la verdad.",
			},
		},
		"adventurer-13": {
			note: "¡Buen día! ¡Si es de noche, buen día igual! Dejé la lámpara llena. Haru",
			bundle:
				"Una caja de mechas atada con una cinta amarilla. Dice: para quien necesite luz. Es de Haru.",
			call: "¡Buen día! ¡Perdón! ¡Estoy en algo!",
			thanks: "¡Qué maravilla! ¡Qué día brillante!",
			rescued: "La lámpara adelante. ¡Vamos! ¡Buen día!",
			"foe-near": "Ahí está oscuro, y se mueve.",
			hurt: "¡No pasa nada! ¡Vi estrellas!",
			ask: "¡Buen día! Fui a prender una lámpara allá arriba, en la cornisa. ¡La prendí! Después bajé más rápido de lo que subí. Me duelen el brazo y la pierna. ¿Subimos? ¡Vos llevás la lámpara!",
			home: "¡Buen día, ciudad! Mirá cuántas luces. Una ahora es tuya. La voy a prender todas las tardes.",
			later: {
				note: "¿Viste la lámpara que dejé llena? ¿Seguía prendida? ¡Ah, y buen día!",
				fight: "¡Nuestra pelea fue lo más brillante de mi semana! ¡Y mi semana es puro lámparas!",
				home: "¡Ya estoy bien! Hoy subí a la escalera. Con alguien que la sostenía. Eso lo aprendí de vos.",
			},
		},
		"adventurer-14": {
			note: "No tomes del charco azul. Yo tomé. Fue interesante. Maeve",
			bundle:
				"Una fila de botellitas sin etiqueta y una pluma negra. Maeve diría que con eso ya está etiquetado.",
			call: "El cuervo dijo que venías.",
			thanks: "Le caés bien. Nadie le cae bien.",
			rescued: "Ojo con la botella. Está despierta.",
			"foe-near": "El cuervo ve a alguien. Yo también.",
			hurt: "Ah. Ese veneno lo preparé yo.",
			ask: "Probé una mezcla nueva. Se me durmieron las piernas, y siguen durmiendo. El cuervo fue a buscar ayuda y volvió con un botón. Así que: ¿me ayudás a llegar a casa?",
			home: "En casa. El pie izquierdo se despertó, y de mal humor. El cuervo tiene algo para vos. Es el botón.",
			later: {
				note: "Leíste lo del charco. ¿Y tomaste? ¿No? Lástima. Quería una segunda opinión.",
				fight: "El cuervo te imita en esa pelea. Le sale muy bien. Es casi todo gritos.",
				home: "Las piernas ya se despertaron. A esa botella le puse etiqueta. Dice: no. El botón te lo podés quedar.",
			},
		},
		"adventurer-15": {
			note: "Medí este rincón. Buen rincón. No hay apuro. Zoilo. Pascual manda saludos.",
			bundle:
				"Una pala corta con un hueso atado al mango. El hueso es para Pascual. La pala es de Zoilo.",
			call: "Pascual, sentado. Bien. Ahora, no.",
			thanks: "Pascual mueve la cola. Yo también.",
			rescued: "Hoy no era, parece. Bien.",
			"foe-near": "Pascual oyó algo. Yo también.",
			hurt: "Ya sé cómo termina esto. Hoy no.",
			ask: "Me caí en un pozo. Sí. Ya sé. Ni siquiera era de los míos. Tengo mal el tobillo, y Pascual no puede cargarme, es casi todo costillas. ¿Vos podés?",
			home: "En casa. Ya había elegido el lugar y todo. Puede esperar. Pascual te enterró algo. Es un halago.",
			later: {
				note: "Leíste mi nota. Sigue siendo un buen rincón. No hay apuro, como dije.",
				fight:
					"Desde esa pelea te taché de la lista. No hay ninguna lista. Pascual quería que te lo dijera.",
				home: "Ya camino bien. Tapé ese pozo. Me llevó una tarde. Buen trabajo, si me permitís.",
			},
		},
		"adventurer-16": {
			note: "La tercera bisagra desde la escalera es mía. Cuarenta años, y no chilla. Dayo",
			bundle:
				"Un martillo chico de mango gastado y una bolsa de clavos ordenados por tamaño. Así los lleva Dayo.",
			call: "¡Está caliente! ¡Agarrá de una punta!",
			thanks: "Eso quedó bien forjado.",
			rescued: "Pierna torcida. Se endereza.",
			"foe-near": "Ese tiene una grieta. Ahí.",
			hurt: "Una abolladura. Nada más que eso.",
			ask: "Estaba arreglando una puerta. Ganó la puerta. Me cayó en el pie con todo el hierro. Buen hierro, eso sí. ¿Me ayudás con el camino? Caminé peores, pero con las dos piernas.",
			home: "En casa. Ese sí es un camino bien hecho. Sos de buen metal. Traeme lo que chille, que lo arreglo.",
			later: {
				note: "¿Viste mi bisagra? ¿Y chillaba? Claro que no. Gracias por avisarme.",
				fight:
					"Me acuerdo de esa pelea cuando martillo. Buen ritmo. Ya terminé dos portones con ella.",
				home: "El pie quedó derecho. Volví y colgué esa puerta otra vez. Nos va a durar más que nosotros.",
			},
		},
		"adventurer-17": {
			note: "Entraron once, salieron diez. Si ves una oveja, es Lunes. Olwen",
			bundle: "Un cencerro relleno de lana para que no suene. Olwen hace eso cuando trabaja.",
			call: "Uno, dos, tres... ¡Ayudame a contar!",
			thanks: "No falta nadie. A vos te conté dos veces.",
			rescued: "Cerquita. El rebaño somos nosotros.",
			"foe-near": "Uno suelto. Y no es oveja.",
			hurt: "Tranqui, tranqui. Me lo digo a mí.",
			ask: "Bajé a buscar a Lunes. Está en casa. Estuvo en casa todo el tiempo. Me di cuenta desde un pozo. Tengo mal la pierna. ¿Me arreás de vuelta?",
			home: "Uno, dos. En casa. Lunes salió a la tranquera a mirarte. Para ser Lunes, es muchísimo.",
			later: {
				note: "¿Leíste mi nota sobre Lunes? Estaba atrás del galpón. Siempre está atrás del galpón.",
				fight: "Desde esa pelea, de noche te cuento con las mías. Me duermo justo después de vos.",
				home: "La pierna anda bien. Lunes me sigue a todas partes. Creo que me está contando.",
			},
		},
		"adventurer-18": {
			note: "Cuydado. El pizo aca es mas vajo de lo que parese. Lo prove. Einar",
			bundle:
				'Una piedra chata con una palabra tallada. Tendría que decir "suerte". Dice "suegra". Es de Einar.',
			call: "¡Ojo con la runa! ¡Está fresca!",
			thanks: "¡Vuen travajo! Eso lo tallo.",
			rescued: "Despacio. Mi pierna tiene una errata.",
			"foe-near": "¡Ahí hay uno! ¡Con hache! ¡O sin!",
			hurt: "Ay. Eso va con i griega.",
			ask: "Tallé una runa para saltar lejos. Decía otra cosa. No sé bien qué. Lejos, fui. Al tobillo no le gustó. ¿Me llevás a casa? Te tallo un gracias. Uno corto.",
			home: '¡En casa! Te tallé esto. Dice "amistá". Lo revisé tres veces.',
			later: {
				note: "¡Leíste mi nota! ¡Y la entendiste! Ya somos dos.",
				fight: "Tallé nuestra pelea en una piedra. No entró el final. Igual vos te acordás.",
				home: 'La pierna está bien. Borré esa runa. Ahora dice "sopa". No sé cómo.',
			},
		},
		"adventurer-19": {
			note: "Sale de escena, perseguido por un limo. El autor vuelve en el segundo acto. Lope",
			bundle:
				"Una máscara con un lado que ríe y otro que ya no da más. Adentro dice: Lope, camarín uno.",
			call: "¡Ah! ¡Entra en escena! ¡Justo a tiempo!",
			thanks: "¡Aplausos! Para vos, por esta vez.",
			rescued: "Mutis, con ayuda. Despacio.",
			"foe-near": "¡Desde bambalinas! ¡El villano!",
			hurt: "¡Ah! No, esa fue de verdad.",
			ask: "Ensayaba mi gran caída. Nunca me salió mejor. El tobillo, por desgracia, me creyó. ¿Harías el papel de quien me trae a casa? Es el mejor de la obra. No tiene letra.",
			home: "¡Y llegan a casa! ¡Telón! No erraste un solo paso. Yo, varios. Saludá, que es tuyo.",
			later: {
				note: "¿Leíste mi salida? En general me ven nada más cuando entro. ¿Qué te pareció el limo?",
				fight: "Llevé nuestra pelea al teatro. Yo hago de vos. Le saqué unos años. A mí.",
				home: "¡El tobillo vuelve a la gira! En la obra llego a casa por mis propios medios. Perdón. Es el teatro.",
			},
		},
		"adventurer-20": {
			note: "Tic. Hasta acá, todo en orden. Tac. De acá en más, no sé. Melina",
			bundle:
				"Una lata llena de engranajes chiquitos, cada uno envuelto en papel. Un resorte todavía canta. Es de Melina.",
			call: "¡Tic, tac! ¡Van a destiempo!",
			thanks: "¡A tiempo! ¡Fuimos a tiempo!",
			rescued: "Clic. Aguanta. Caminemos.",
			"foe-near": "Algo rechina. Ese de ahí.",
			hurt: "Un tornillo flojo. No es nada. Tac.",
			ask: "Se le trabó un ala a mi pájaro y me estiré para alcanzarlo. La cornisa no estaba atornillada. Ahora la rodilla hace tic y no hace tac. ¿Me acompañás a casa? Si le das cuerda, el pájaro canta.",
			home: "En casa, y en punto. Escuchá al pájaro: se aprendió tus pasos. Le salen muy bien.",
			later: {
				note: "¿Leíste mi nota? ¿Después de ahí también estaba todo en orden? Bien. Voy a aceitar esa frase.",
				fight:
					"Le tomé el tiempo a nuestra pelea varias veces. Nunca llegaste tarde. Ni una. ¿Tenés un resorte?",
				home: "La rodilla hace tic y hace tac. El pájaro sigue haciendo tus pasos de noche. Ya me acostumbré.",
			},
		},
		"adventurer-21": {
			note: "Marea baja al mediodía. Ojo con las piedras, resbalan como anguilas. Marina",
			bundle:
				"Una red remendada con hilo azul, con un pescado seco en el medio. Marina a eso le dice vianda.",
			call: "¡Todos a cubierta! ¡O sea, vos!",
			thanks: "Buenos vientos. Y gracias.",
			rescued: "Soltá amarras. Despacio, hago agua.",
			"foe-near": "¡Aletas a proa! ¡O dientes!",
			hurt: "¡Una vía de agua! ¡Chica! ¡A remar!",
			ask: "Encallé, eso me pasó. Me resbalé en piedra mojada, y eso que nací en una cubierta mojada. La pierna no me hace timón. ¿Me remolcás a puerto?",
			home: "¡Tierra! Remolcás bien. Tengo un pescado para vos. Es un buen pescado. Esta mañana era mejor.",
			later: {
				note: "¿Leíste mi nota de la marea? Ya sé que abajo no hay mar. Marea hay igual.",
				fight: "Qué pelea, ¿eh? Pasé tormentas con peor tripulación. Un día vení a pescar.",
				home: "¡La pierna ya hace timón! Le puse tu nombre al balde del bote. Es lo más útil que hay a bordo.",
			},
		},
	},
};
