/**
 * The texts of magic in Rioplatense Spanish: the spells with the effect each one gains, the
 * menu that shows them and what a grimoire says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** The first time each thing matters, beside its button. */
	lessons: {
		cast: "Lanzar {$spell}",
		chant: "Recitá {$spell}: sale al terminar",
		send: {
			warrior: "Mandá a tu guerrero contra un enemigo",
			archer: "Mandá a tu arquero contra un enemigo",
			mage: "Mandá a tu mago contra un enemigo",
			golem: "Mandá a tu gólem contra un enemigo",
		},
		hold: "Mantené para apuntar, soltá para lanzar",
		drag: "Arrastrá desde el botón para apuntar",
		aim: "Apuntar mientras caminás",
		read: "Leé tu grimorio en el inventario",
	},
	controls: {
		spells: "Lanzar (mantené para apuntar)",
		aim: "Apuntar los hechizos",
		stick: "Stick derecho",
	},
	back: "Volver",
	title: "Hechizos",
	grimoire: "Grimorio",
	empty: "Libre",
	training: "Un hechizo sube de nivel a medida que les pega a tus enemigos.",
	/** What the keeper of the shop says of the grimoire of the next day. */
	tomorrow:
		"No le cuentes a nadie, pero mañana me llega un grimorio: {$spell}. Leí la tapa. ¡Solo la tapa!",
	/** Whether Healing can still treat a wound on the floor the character is on. */
	mends: {
		ready: "En este piso todavía puede tratar una herida.",
		used: "En este piso ya trató una herida.",
	},
	toRead: "Leelo para aprender el hechizo.",
	level: "Nivel {$level}",
	next: "En el nivel {$level}: {$effect}",
	complete: "Ya tiene todos sus efectos. Ahora solo crece su daño.",
	cost: "Maná {$mana}",
	cooldown: "Espera {$seconds} s",
	chant: "Tarda en recitarse. Rodar o una herida lo corta.",
	learn: "Aprender {$spell}",
	learned: "Aprendiste {$spell}.",
	known: "Ya sabés {$spell}.",
	full: "Podés tener tres hechizos. Olvidá uno para aprender {$spell}.",
	forget: "Olvidar {$spell}, nivel {$level}",
	forgetTitle: "¿Olvidar {$spell}?",
	forgetNote:
		"Vas a perder todo lo que entrenaste. Si lo aprendés de nuevo, empieza en el nivel 1.",
	forgetConfirm: "Olvidarlo y aprender {$spell}",
	improved: "{$spell} subió al nivel {$level}.",
	improvedEffect: "{$spell} subió al nivel {$level}. {$effect}",
	elements: {
		fire: "Fuego",
		ice: "Hielo",
		lightning: "Rayo",
		wind: "Viento",
		earth: "Tierra",
		light: "Luz",
		darkness: "Oscuridad",
		necromancy: "Nigromancia",
	},
	ranks: { basic: "Básico", advanced: "Avanzado", superior: "Superior" },
	spells: {
		fireball: {
			name: "Bola de fuego",
			about: "Una bola de fuego que le pega al primer enemigo que encuentra.",
			effects: { burn: "Quema.", explode: "Explota al pegar." },
		},
		"wall-of-flames": {
			name: "Muro de llamas",
			about: "Un muro de fuego que lastima a quien lo cruza.",
			effects: { burn: "Quema.", reach: "El muro es más largo.", push: "Empuja a quien lo toca." },
		},
		meteor: {
			name: "Meteoro",
			about: "Una roca que cae del cielo, con una gran explosión.",
			effects: {
				burn: "Quema.",
				stun: "Aturde.",
				area: "Deja fuego en el piso.",
				multiply: "Caen tres meteoros.",
			},
		},
		shard: {
			name: "Esquirla",
			about: "Una astilla de hielo, rápida y de largo alcance.",
			effects: { slow: "Hace más lentos a los enemigos.", pierce: "Atraviesa a los enemigos." },
		},
		blizzard: {
			name: "Ventisca",
			about: "Una tormenta de nieve que lastima a quien se queda adentro.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "Cubre más lugar.",
				chase: "Sigue al enemigo más cercano.",
			},
		},
		"ice-prison": {
			name: "Prisión de hielo",
			about: "Un hielo que deja quieto a un enemigo y lo lastima al romperse.",
			effects: {
				slow: "El que sale queda más lento.",
				explode: "El hielo explota al romperse.",
				area: "Deja hielo en el piso.",
				multiply: "Encierra hasta tres grupos de enemigos.",
			},
		},
		spark: {
			name: "Chispa",
			about: "Barata y muy rápida, pero de corto alcance.",
			effects: { stun: "Aturde por un momento.", multiply: "Salen tres chispas a la vez." },
		},
		"chain-lightning": {
			name: "Cadena de rayos",
			about: "Un rayo que salta de un enemigo a otro.",
			effects: {
				stun: "Aturde.",
				reach: "Alcanza a más enemigos.",
				mana: "Cada enemigo que alcanza te da maná.",
			},
		},
		storm: {
			name: "Tormenta",
			about: "Por un rato caen rayos sobre los enemigos de la sala.",
			effects: {
				stun: "Aturde.",
				push: "Empuja.",
				area: "Deja el piso cargado.",
				multiply: "Caen el doble de rayos.",
			},
		},
		gust: {
			name: "Ráfaga",
			about: "Una hoja de viento que corta y empuja.",
			effects: {
				push: "Empuja más fuerte.",
				pierce: "Atraviesa a los enemigos.",
			},
		},
		whirlwind: {
			name: "Torbellino",
			about: "Un torbellino que arrastra a su centro a los enemigos que tiene cerca.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "Cubre más lugar.",
				chase: "Sigue al enemigo más cercano.",
			},
		},
		hurricane: {
			name: "Huracán",
			about: "Gira alrededor tuyo y se mueve con vos: le pega a quien se acerca y lo empuja.",
			effects: {
				push: "Empuja más fuerte.",
				stun: "Aturde la primera vez que toca a cada enemigo.",
				mana: "Cada golpe te da maná.",
				multiply: "Salen dos más chicos que persiguen enemigos.",
			},
		},
		rock: {
			name: "Roca",
			about: "Una piedra pesada, lenta y fuerte.",
			effects: {
				stun: "Aturde por un momento.",
				explode: "Estalla en astillas al pegar.",
			},
		},
		spikes: {
			name: "Púas",
			about: "Una línea de piedra que sale del piso hacia adelante.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "La línea es más larga.",
				push: "Empuja a los enemigos.",
			},
		},
		"ray-of-light": {
			name: "Rayo de luz",
			about: "Un rayo rápido que llega muy lejos.",
			effects: {
				stun: "Encandila por un momento.",
				bounce: "Rebota hacia otro enemigo o contra una pared.",
			},
		},
		sanctuary: {
			name: "Santuario",
			about:
				"Un círculo de luz que lastima a los enemigos y te devuelve aguante mientras estás adentro.",
			effects: {
				stamina: "Te da más aguante.",
				reach: "Cubre más lugar.",
				mana: "También te da maná.",
			},
		},
		healing: {
			name: "Curación",
			about:
				"Un estallido de luz que lastima a los enemigos cercanos y te trata una herida, una vez en cada piso de un viaje.",
			effects: {
				stun: "Encandila.",
				reach: "Llega más lejos.",
				stamina: "Te devuelve aguante.",
				multiply: "Trata dos heridas.",
			},
		},
		"venom-dart": {
			name: "Dardo venenoso",
			about: "Un dardo que envenena a quien le pega.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				multiply: "Salen tres dardos a la vez.",
			},
		},
		mist: {
			name: "Niebla",
			about: "Una nube que envenena, donde los enemigos te pierden de vista.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "Cubre más lugar.",
				chase: "Sigue al enemigo más cercano.",
			},
		},
		eclipse: {
			name: "Eclipse",
			about: "La sala se oscurece por un rato: los enemigos reciben daño y pegan menos fuerte.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				poison: "Envenena.",
				stamina: "Cada golpe te devuelve aguante.",
				explode: "La oscuridad estalla al terminar.",
			},
		},
		golem: {
			name: "Gólem",
			about: "Llama a un gólem de piedra: lento y duro, y los enemigos van hacia él.",
			effects: {
				push: "Sus golpes empujan.",
				stun: "Sus golpes aturden cada tanto.",
				area: "Golpea el piso y alcanza a todos los que tiene alrededor.",
				explode: "Al caer, estalla en piedras.",
			},
		},
		"skeleton-warrior": {
			name: "Esqueleto guerrero",
			about:
				"Llama a un esqueleto con espada y escudo. Su escudo frena parte de lo que viene de frente.",
			effects: {
				endure: "Aguanta más golpes.",
				reflect: "Devuelve parte de lo que frena su escudo.",
			},
		},
		"skeleton-archer": {
			name: "Esqueleto arquero",
			about:
				"Llama a un esqueleto con arco que tira desde muy lejos y retrocede ante los enemigos.",
			effects: {
				pierce: "Sus flechas atraviesan a un enemigo y le pegan al de atrás.",
				multiply: "Tira dos flechas a la vez.",
				stun: "Sus flechas aturden cada tanto.",
			},
		},
		"skeleton-mage": {
			name: "Esqueleto mago",
			about: "Llama a un esqueleto que tira oscuridad desde lejos.",
			effects: {
				poison: "Sus dardos envenenan.",
				multiply: "Tira dos dardos a la vez.",
				explode: "Sus dardos explotan.",
				chase: "Sus dardos siguen a su blanco.",
			},
		},
	},
};
