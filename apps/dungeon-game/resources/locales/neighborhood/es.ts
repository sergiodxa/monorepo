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
	},
};
