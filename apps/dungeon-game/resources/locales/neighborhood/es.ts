/**
 * What the town says of itself with time, in Rioplatense Spanish: the inn as it grows, the feasts and what
 * each person brings to them, the things somebody collects, and how the character won a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	inn: {
		/** What the closed door says at each stage. */
		door: {
			closed: "La posada está cerrada con tablas. Adentro no hay nadie.",
			repairs: "Martillazos. Alguien está arreglando la posada.",
			open: "La posada está abierta. Vos ya tenés una cama en casa.",
			lit: "Se oyen risas y platos. Hoy no queda una cama libre.",
		},
		/** What Berta tells, the first time it is at each stage. */
		news: {
			repairs:
				"¿Viste la posada vieja? La estoy arreglando. Quien vuelve herido de allá abajo necesita una cama, y yo sé hacer camas.",
			open: "¡Abrí la posada! Cada persona que trajiste a casa durmió ahí esa noche. Sábanas limpias, sopa y ninguna pregunta.",
			lit: "Mirá esas ventanas. Todas con luz. Antes a esta hora contaba los que faltaban, y ahora cuento almohadas.",
		},
	},
	feast: {
		board: {
			title: "Fiesta en la plaza",
			soon: "Es el día {$day}, y dura ese día nada más. Hay mesa para todos.",
			today: "Es hoy. Hay mesa para todos.",
		},
		notice: "Hay fiesta en la plaza.",
		eaten: {
			potion: "Comés con todos. Alguien te deja una poción en el cinturón.",
			coins: "Comés con todos. Alguien te deja {$coins} monedas en el bolsillo.",
		},
		/** What each neighbor says when they brought nothing for the character's help. */
		own: {
			"neighbor-1": "Cuarenta años de fiestas. En la primera también se quemó el pan.",
			"neighbor-2": "Lo del borde quemado es a propósito. Decilo en voz alta, así te oyen todos.",
			"neighbor-3": "¡Ya comí tres veces! ¡Mi escudo también sirve de plato!",
			"neighbor-4": "Me gustan las fiestas. Hay tantas luces que casi no hace falta la mía.",
			"neighbor-5": "Sentate y comé algo. Con la panza llena se duerme mejor.",
			"neighbor-6":
				"Puse flores en las mesas. No son para comer. Ya tuve que explicarlo dos veces.",
			"neighbor-7":
				"Yo no bailo. Cuento quién baila. Falta una persona, y tengo enfrente a quien falta.",
			"neighbor-8": "El primer brindis siempre es muy apurado. Yo espero el tercero.",
		},
		/** What each person says they brought, because the character helped them. */
		brings: {
			"neighbor-1":
				"Traje pastel de membrillo. No lo hacía desde hace veinte años. Me diste un motivo.",
			"neighbor-2": "La torta grande es por vos. La chica también, pero esa la probé.",
			"neighbor-3": "¡Traje fruta! ¡La elegí por vos, una por una! ¡Una me la comí!",
			"neighbor-4": "Hice guiso. De noche, sin que nadie me acompañara. Es tu culpa, un poco.",
			"neighbor-5": "Este guiso es para vos, por lo que hiciste. Repetí, que hay más.",
			"neighbor-6": "Traje una torta con flores. Estas sí se comen. Te las debía.",
			"neighbor-7":
				"La torta la hice a medida. Una porción para cada uno, y la tuya es un dedo más ancha.",
			"neighbor-8":
				"Traje masitas muy chiquitas. Me llevaron toda la noche. Comelas despacio, son por tu ayuda.",
			"adventurer-1":
				"Traje un asado que cacé en el piso nueve. Bueno, lo compré. Pero es por vos.",
			"adventurer-2": "Marqué en el mapa tu lugar en la mesa. Está justo frente a la torta.",
			"adventurer-3": "Traje pan del bueno. Quien ayuda come primero. Es una regla mía.",
			"adventurer-4": "La fruta la mandan los míos. Cada uno puso una, y nadie faltó.",
			"adventurer-5": "¡La olla más grande que tengo! Lo que hiciste por mí pedía una olla grande.",
			"adventurer-6": "Aposté a que venías y gané un pescado. Mitad y mitad, ¿te parece?",
			"adventurer-7": "Uno trajo un pan, con mucho cuidado de no apretarlo. Es para vos. Disculpá.",
			"adventurer-8": "Traje fruta. Fría. Es para vos.",
			"adventurer-9": "¡Ayudé con la torta! ¡Batí hasta que me dijeron que parara! ¡Dos veces!",
			"adventurer-10": "El guiso lleva una nota al pie. Dice tu nombre y «gracias».",
			"adventurer-11":
				"Este pescado llegó con el viento. Bueno, lo trajo un carro. Pero había viento.",
			"adventurer-12":
				"Traje pan de papa, mi vida. El primer pedazo es para la tierra. El segundo, tuyo.",
			"adventurer-13":
				"Yo puse el asado y colgué los faroles. Quería que te vieras bien esta noche.",
			"adventurer-14": "La fruta es mía. Es fruta nada más. Hoy, nada más.",
			"adventurer-15": "Traje una torta. Mis vecinos no comen, así que hay más para vos.",
			"adventurer-16": "Hice el guiso en una olla que forjé yo. La olla también te da las gracias.",
			"adventurer-17": "Traje pescado. Lunes quería traer pasto. Lo conversamos.",
			"adventurer-18": "Le tallé tu nombre al pan. Creo que lleva hache. Ya no se puede borrar.",
			"adventurer-19": "¡Un asado digno del tercer acto! Vos entrás ahí, y todos aplauden.",
			"adventurer-20": "La fruta gira sola, mirá. No hacía falta. Pero quería hacerte algo.",
			"adventurer-21": "Una torta para quien me tiró un cabo. En un barco, eso no se olvida.",
		},
	},
	keepsakes: {
		menu: {
			accept: "Sí, las busco",
			decline: "Ahora no",
			note: "Son cuatro y están de a una. No ocupan lugar en la bolsa, y no hay apuro.",
		},
		journal: "{$from} colecciona",
		bells: {
			goal: "Encontrar una campanita en el piso {$floor}",
			found: "Una campanita. Tenés {$found} de {$count}. La próxima está en el piso {$floor}.",
			last: "La última campanita. {$from} las quiere a las cuatro juntas.",
			whole: "{$from} te paga {$coins} monedas. Las campanitas ya cuelgan de una casa.",
			ask: "Cuando era joven, el viento tocaba cuatro campanitas en esta calle. Se fueron para abajo, una por una. ¿Me ayudás a juntarlas?",
			accepted: "Gracias. Si oís una campanita ahí abajo, no es tu imaginación.",
			declined: "Está bien. Llevan años calladas. Pueden esperar un poco más.",
			waiting: "A veces me parece que oigo una. Después es una cuchara.",
			thanks:
				"Las cuatro. Las colgué en la casa del techo azul, allá abajo a la izquierda. Escuchá cuando hay viento.",
		},
		plates: {
			goal: "Encontrar un plato pintado en el piso {$floor}",
			found: "Un plato pintado. Tenés {$found} de {$count}. El próximo está en el piso {$floor}.",
			last: "El último plato. {$from} los quiere a los cuatro juntos.",
			whole: "{$from} te paga {$coins} monedas. Los platos ya están en la pared de una casa.",
			ask: "Mi abuela pintó cuatro platos, y alguien los usó para llevar comida al dungeon. ¿Quién lleva platos al dungeon? ¿Me los traés?",
			accepted: "¡Bien! Si están sucios no importa. Si están rotos, no me lo cuentes.",
			declined: "Bueno. Mientras tanto sirvo en tablas, como los piratas.",
			waiting: "¿Y mis platos? No te apuro. Pero la torta está en una tabla.",
			thanks:
				"¡Ni uno roto! No los pienso usar nunca más. Están en la pared de la casa de allá arriba a la izquierda, a salvo de la sopa.",
		},
		lamps: {
			goal: "Encontrar una lamparita en el piso {$floor}",
			found: "Una lamparita. Tenés {$found} de {$count}. La próxima está en el piso {$floor}.",
			last: "La última lamparita. {$from} las quiere a las cuatro juntas.",
			whole: "{$from} te paga {$coins} monedas. Las lamparitas ya cuelgan de los manzanos.",
			ask: "Los manzanos de noche son muy oscuros. Había cuatro lamparitas para ellos, pero quedaron abajo, y yo abajo no voy. ¿Irías vos?",
			accepted: "¿De verdad? Gracias. Llevá tu luz. Llevá dos.",
			declined: "Te entiendo. Yo tampoco iría. Por eso preguntaba.",
			waiting: "Anoche pasé por los manzanos. Corriendo, pero pasé.",
			thanks: "Ya están prendidas en los manzanos. Anoche caminé hasta ahí. Despacio. Fue lindo.",
		},
	},
	/** The places somebody opens after being helped below. */
	places: {
		kitchen: {
			owner: "Teo",
			planned:
				"Teo volvió con una idea: quiere cocinar. En unos días va a abrir algo en el pueblo.",
			opened: "Teo abrió una cocina, arriba a la izquierda del pueblo.",
			door: {
				"ready-soon": "Se oyen ollas y un «ay». Todavía no abrió.",
				away: "Un papel en la puerta: «Vuelvo en un rato. Creo. Teo».",
			},
			note: "Cura una herida. Un plato por día.",
			eat: "Comer ({$price} monedas)",
			leave: "Ahora no",
			eaten: "Comiste bien. Una herida menos.",
			refusals: {
				whole: "No tenés ninguna herida. Teo te guarda el plato para cuando te haga falta.",
				eaten: "Ya comiste hoy. Mañana hay otro plato.",
				"no-coins": "Cuesta {$price} monedas y no te alcanza. Hoy no tenés que apurarte.",
			},
			dishes: {
				"1": {
					name: "Guiso perdido",
					says: "Lo inventé abajo, dando vueltas. Lleva todo lo que tenía en la mochila, menos la mochila.",
				},
				"2": {
					name: "Sopa de cebolla",
					says: "Fui aprendiz de verdulero dos semanas. Lloré las dos. Pero la sopa me quedó.",
				},
				"3": {
					name: "Pastel de papas",
					says: "La costra es dura porque también fui albañil. Entrale por el costado.",
				},
				"4": {
					name: "Pescado a la sal",
					says: "Fui pescador un día. Este es el pescado. Es broma. Es de hoy.",
				},
				"5": {
					name: "Tortilla a la espada",
					says: "Bruno me echó de la herrería por hacer esto en la fragua. Después pidió otra.",
				},
				"6": {
					name: "Lentejas de escalera",
					says: "Se cocinan lo que se tarda en subir cinco pisos. Lo medí. Sin querer.",
				},
				"7": {
					name: "Fideos con nudo",
					says: "Cuando fui marinero solo aprendí un nudo. Es este.",
				},
				"8": {
					name: "Arroz con lo que hay",
					says: "Hoy hay zapallo. Ayer también. La persona de los zapallos me tiene cariño.",
				},
			},
		},
		barber: {
			planned:
				"Ulises se mira las manos: ya no le tiemblan. Dice que con esas manos puede hacer algo. En unos días va a abrir algo en el pueblo.",
			opened: "Ulises abrió una barbería, abajo a la izquierda del pueblo.",
			door: {
				"ready-soon": "Se oyen unas tijeras que practican en el aire. Todavía no abrió.",
				away: "La barbería está cerrada. Ulises salió, y dejó una luz prendida.",
			},
			title: "La barbería de Ulises",
			note: "No te cobra. Tampoco le tiembla la mano.",
			keep: "Me gusta así",
			leave: "Dejarlo como estaba",
		},
	},
	/** What each neighbor says of how a fight was won, once each. */
	remarks: {
		"neighbor-1": {
			barely:
				"Te vi volver del piso {$floor}. Una herida más y te traían. En cuarenta años aprendí a no mirar la escalera, y la miré.",
			unhurt:
				"Ni un rasguño en el piso {$floor}. Conocí a una sola persona que hacía eso. Presumía mucho más.",
			together:
				"Pelearon en grupo en el piso {$floor}. Bien. Nadie saca agua del pozo con una sola mano.",
			quick: "Lo del piso {$floor} duró menos que llenar un balde. Y yo el balde lo lleno rápido.",
		},
		"neighbor-2": {
			barely:
				"¡Casi te quedás en el piso {$floor}! Así salió mi primer pan: al borde del desastre, pero salió.",
			unhurt:
				"Dicen que en el piso {$floor} no te tocaron. Yo no puedo ni sacar una bandeja sin quemarme.",
			together:
				"En el piso {$floor} se repartieron el trabajo. Igual que en la panadería: uno amasa y otro mira el horno.",
			quick: "¿Tan rápido en el piso {$floor}? A mí en ese tiempo no me levanta ni la masa.",
		},
		"neighbor-3": {
			barely: "¡En el piso {$floor} casi perdés! ¡Y ganaste igual! ¡Es la mejor manera de ganar!",
			unhurt:
				"¡No te pegaron ni una vez en el piso {$floor}! ¡Yo practico con la tapa de la olla y me pego yo!",
			together: "¡En el piso {$floor} pelearon en equipo! ¡Mi escudo y yo también somos un equipo!",
			quick:
				"¡Pum y listo, en el piso {$floor}! ¡Parpadeé cuando me lo contaron y ya habías ganado!",
		},
		"neighbor-4": {
			barely:
				"Me contaron lo del piso {$floor}. No me cuentes cuán cerca estuvo. Ya me lo contaron. No dormí.",
			unhurt:
				"¿Ni una herida, en el piso {$floor}? Entonces se puede. Es bueno saber que se puede.",
			together:
				"En el piso {$floor} no peleaste sin nadie al lado. Eso me deja más tranquilo el corazón.",
			quick:
				"Qué suerte que lo del piso {$floor} fue rápido. Lo que da miedo tendría que ser siempre corto.",
		},
		"neighbor-5": {
			barely:
				"Del piso {$floor} volviste con lo justo. Hoy te acostás temprano. No es una pregunta.",
			unhurt:
				"Del piso {$floor} volviste sin nada que vendar. Guardé las vendas. Me encantó guardarlas.",
			together: "En el piso {$floor} se cuidaron entre ustedes. Así yo también duermo bien.",
			quick: "Terminaste enseguida en el piso {$floor}. Mejor. La sopa todavía estaba caliente.",
		},
		"neighbor-6": {
			barely:
				"En el piso {$floor} quedaste como una flor después del granizo. Doblada, pero de pie.",
			unhurt: "Pasaste por el piso {$floor} como una mariposa entre espinas. Ni un pétalo menos.",
			together:
				"Hay flores que solo crecen al lado de otras. Me acordé de ustedes, en el piso {$floor}.",
			quick: "Lo del piso {$floor} fue un relámpago. Yo estaba regando, y todavía me quedaba agua.",
		},
		"neighbor-7": {
			barely: "Volviste del piso {$floor} por un dedo. Yo sé de dedos. Ese era finito.",
			unhurt: "Ni un rasguño, en el piso {$floor}. Te busqué uno. Busqué dos veces.",
			together: "En el piso {$floor} eran varios, y no sobraba nadie. Eso es difícil de cortar.",
			quick: "El piso {$floor}, de un solo tijeretazo. La tela también se corta así.",
		},
		"neighbor-8": {
			barely:
				"En el piso {$floor} colgabas de un hilo muy fino. Hay hilos finos muy buenos. Pero no te apoyes.",
			unhurt: "El piso {$floor}, sin una sola marca. A ver, a la luz. Sí. Ni una.",
			together: "Una piedra brilla más al lado de otra. Ustedes también, en el piso {$floor}.",
			quick:
				"¿El piso {$floor}, tan rápido? Yo todavía me estaría poniendo los anteojos. Buen trabajo, igual.",
		},
	},
	/** What some people say after the character fell: advice that holds in the game, or something of their own. */
	falls: {
		"ulises-spikes":
			"Los pinchos asoman la punta antes de salir. Yo veo una punta y freno. Freno mucho, en general.",
		"ingrid-spikes":
			"Los pinchos los marco en el mapa. No hay escudo que los pare, porque vienen de abajo. Pasales por encima rodando, y no frenes en el medio.",
		"tome-arrows":
			"Esas paredes solo tiran mientras queda algo vivo en la sala. Ocupate primero de eso y después cruzás silbando.",
		"mirta-arrows":
			"Las flechas de las paredes salen siempre del mismo agujero, y tardan siempre lo mismo. Contá entre dos. Después cruzá.",
		"flora-trap":
			"Ni siquiera fue un monstruo, ¿no? Esas cosas también lastiman a los monstruos, ¿sabés? A veces alcanza con dejarlos pasar primero.",
		"casilda-trap":
			"Capítulo siete: el piso. Tengo once páginas sobre lo que el piso le puede hacer a alguien. Vos serías la nota cuatro. Una nota con honores.",
		"fermin-boss":
			"Contra uno de esos, no intentes ganar la primera vez. Elegí uno de sus golpes y aprendételo. Mañana, otro.",
		"berta-boss":
			"Ese grandote llenó más camas que el invierno. Y acá estás, de pie. Tomate una sopa antes de decirme que vas a volver.",
		"ragnar-boss":
			"A mí también me ganó uno de esos grandes. Cuando lo cuento, eran seis. Era uno. Sos la única persona que lo sabe.",
		"casilda-boss":
			"Cada grandote tiene algo que le duele más que lo demás. En el bestiario hay lugar para anotarlo. El mío está lleno de signos de pregunta.",
		"tome-boss":
			"Vi gente volver de ahí en camilla, y a la semana volver caminando. La escalera era la misma.",
		"lia-rival":
			"¡El que te ganó ahora tiene nombre! Ya me lo contaron. Se queda cerca de tu bolsa y no tiene apuro, así que vos tampoco lo tengas.",
		"ramona-rival":
			"Así que se quedó con algo tuyo. Lo que se lleva lo guarda entero: si le ganás, te lo devuelve. Ojalá mi primo fuera así.",
		"ulises-rival":
			"Me dijeron que desde que te ganó pega más fuerte. Yo me tomaría mi tiempo. Me tomaría años. Vos te podrías tomar unos días.",
		"nilo-bowmen":
			"La flecha va derecho, y una columna no se mueve. Poné una entre vos y el arco. El aire hace el resto, que es nada.",
		"marina-bowmen":
			"Cuando el del arco se queda quieto, viene la flecha. Ahí te corrés al costado, como con una ola. Antes no.",
		"olwen-wolves":
			"Los lobos te buscan la espalda. Apoyala en una pared y no les queda nada que buscar. Y no corras. Les encanta que corras.",
		"sunna-wolves": "Lobos. Odian el fuego. A mí tampoco me gusta mucho.",
		"berta-wolves":
			"Un invierno entero se me sentó un lobo en la puerta. Me dio miedo hasta que vi que tenía frío. Los tuyos no tenían frío, ¿no? No. Comé algo.",
		"zoilo-skeletons":
			"Para los huesos, un martillo, o los puños. La punta les pasa por el medio. Antes pediles perdón: eso no es técnica, es educación.",
		"tome-skeletons":
			"Te ganó alguien que ya estaba muerto. No te lo tomes a mal. Practica desde hace mucho más que vos.",
		"einar-callers":
			"Nunca dejes un goblin para el final. Cuando se queda sin nadie llama, y vienen más. Lo tallé en un mojón, pero escribí mal goblin.",
		"lope-goblins":
			"Una vez hice de goblin. Tercera fila, sin letra. Se aprende mucho de ellos: nadie mira nunca la tercera fila, y de ahí sale el que te pega.",
		"dayo-heavy":
			"Esos tardan una vida en darse vuelta. Así que no te quedes donde miran. Da la vuelta, pegales en la espalda, y que cuando te encuentren ya no estés.",
		"ramona-slimes":
			"Es como mi masa: la cortás en dos, la dejás un rato y tenés dos enteras. Así que no la dejes.",
		"amaru-slimes":
			"¡Le pegaste y después eran dos! ¡A mí también me pasó! ¡Los chiquitos caen de un golpe, pero hay que apurarse o crecen!",
		"haru-undead":
			"Los que se volvieron a levantar fueron personas. Les dejo una lámpara prendida en el primer escalón. No es mucho. Es una lámpara.",
		"saturnina-ghosts":
			"No son malos, mi vida. Nadie les avisó que ya terminó. A uno le avisé yo, una vez, y se quedó a tomar unos mates.",
		"bosco-orcs":
			"Una vez un orco se tomó tres platos de mi sopa y se fue sin pegarme. La olla se la llevó. Yo a eso lo sigo contando como una amistad.",
		"casilda-dragons":
			"Cada color de dragón odia una cosa distinta. Mirá el color antes de elegir qué llevar. Lo aprendí corriendo, así que está muy investigado.",
		"tome-dragons":
			"¡Un dragón! En mi época, si veíamos una lagartija grande, nos volvíamos a casa. Y contábamos que era un dragón.",
		"melina-elementals":
			"Estaba hecho de una sola cosa, ¿no? Una máquina de una sola pieza falla de una sola manera. Averiguá cuál, y llevá eso.",
		"ragnar-first":
			"¿El piso {$floor}? Yo también me caí ahí. Digo que estaba descansando. Podés usarlo. Te lo presto.",
		"ingrid-map":
			"Lo que caminaste sigue en tu mapa, te caigas o no. Así que del piso {$floor} no volviste sin nada.",
		"fermin-any": "Yo me caí en el piso doce. No hablo de eso. Esto fue hablar de eso.",
		"mirta-any":
			"Yo cuento a los que vuelven, vuelvan como vuelvan. Anoche te conté a vos. Fue un buen número.",
		"bosco-any":
			"Te mandé sopa mientras dormías. Me dijeron que así no se podía comer. Les dije que te la dejaran cerca de la nariz.",
		"lia-any":
			"Todos tienen un cuento de una piedra de retorno que usaron tarde. Nadie tiene uno de haberla usado temprano. ¡Pensalo!",
		"tadeo-any":
			"Uno se cayó catorce veces el mismo día. Y cada vez le pidió disculpas al piso. Lo tuyo va muy bien.",
		"saturnina-any":
			"Tu bolsa sigue ahí abajo, mi vida. Pierde un poco por día, no todo junto. Andá con calma, o no vayas. Las papas tampoco se apuran.",
		"maeve-any":
			"La última poción no la guardes para después. Al después lo conozco. Llega cuando tenés las manos ocupadas.",
		"zoilo-any":
			"Vi que te traían en camilla y fui a buscar la pala. La costumbre. Qué placer fue volver a guardarla.",
		"lope-any":
			"Me caí en escena doscientas veces. El secreto es el mismo todas las noches: levantarse antes de que terminen los aplausos. Y te levantaste.",
		"tome-any":
			"Miro esa escalera desde hace cuarenta años. Los que llegan lejos son los que vi subir en camilla más de una vez. Anotalo.",
		"tome-deep": "¿El piso {$floor}? En mi época nadie se caía en el piso {$floor}. Nadie llegaba.",
		"ramona-any":
			"Mis primeros cien panes fueron ladrillos. Uno me traba la puerta. Lo miro cuando tengo un mal día. ¿Lo querés?",
		"ramona-potion":
			"Tomar una poción lleva un rato, y ahí abajo nadie te espera. Primero ponete atrás de algo. Yo como torta igual.",
		"ulises-any":
			"No dormí hasta que me dijeron que te habías despertado. Después dormí hasta el mediodía. Gracias por despertarte.",
		"ulises-deep":
			"El piso {$floor}. Estuviste en el piso {$floor}. A mí me da mareo una silla. Que te traigan en brazos de ahí me parece de lo más razonable.",
		"berta-any":
			"Vi que te llevaban y puse la sopa. Yo me preocupo con una olla. Cada uno se preocupa con lo que tiene.",
		"berta-sleep":
			"Te levantaste sin un rasguño, se te nota. Pero la armadura está como anoche. Bruno ya abrió. Pasá antes de bajar.",
		"flora-any":
			"Te dejé una flor al lado, en la iglesia. Estaba un poco aplastada y se volvió a levantar. No la elegí por casualidad.",
		"flora-roots":
			"Lo que ya habías escrito rezando sigue siendo tuyo. Eso no se cae con vos. Es como las raíces: nadie las ve, y ahí están.",
	},
};
