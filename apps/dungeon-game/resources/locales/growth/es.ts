/**
 * The texts of the character's growth in Rioplatense Spanish, with the same keys as the English ones.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	statue: {
		title: "La estatua de {$god}",
		alone: "Tu estatua",
		next: "Seguir",
		same: "{$letter}, y creciendo",
		rose: "de {$before} a {$after}",
	},
	sheet: "Nivel y habilidades",
	level: "Nivel {$level}",
	layer: "Atributos de este nivel",
	past: "Nivel {$level}, terminado",
	skills: "Habilidades",
	noSkills: "Todavía ninguna. Tu dios te da una con cada nivel.",
	close: {
		tyr: "{$attribute}: una pelea más y escribo otra letra.",
		neith: "{$attribute}: un hilo más y cambia la letra.",
		kagutsuchi: "{$attribute} está por prenderse. ¡Dale leña!",
	},
	gate: {
		title: "El Gremio no te deja seguir",
		note: "Desde el piso {$floor} tenés que ser nivel {$level}. Tu dios sabe cómo llegar.",
	},
	needs: {
		title: "La misión de tu dios",
		score: "Llevar un atributo a D",
		tyr: "Devolver ataques justo a tiempo, con un escudo o un arma corta en la otra mano: {$done} de {$count}",
		neith: "Golpear enemigos que todavía no te vieron: {$done} de {$count}",
		kagutsuchi: "Vencer enemigos con fuego o hechizos: {$done} de {$count}",
		godless: "Elegir un dios en la iglesia",
		taken: "Te espera en el piso {$floor}",
		ready: "Rezá en tu estatua: tu dios quiere pedirte algo",
		won: "Cumplida. Rezá en tu estatua para subir de nivel",
	},
	feat: {
		tyr: "Týr te vio mantenerte firme.",
		neith: "Neith te vio esperar.",
		kagutsuchi: "Kagutsuchi vio tu fuego.",
	},
	mission: {
		again: "La misión también se perdió. Rezá para volver a intentarla.",
		accept: "Acepto",
		later: "Todavía no",
		tyr: {
			title: "El campeón",
			offer:
				"En el piso {$floor} hay un campeón que nunca perdió un duelo. Le di mi palabra de que alguien iba a ir. ¿La cumplís por mí?",
			rules: "Vencé al campeón. Si te vas del duelo, lo perdés.",
			later: "Una promesa hecha a las apuradas vale poco. Volvé cuando la hagas en serio.",
			accepted: "Entonces está prometido. El campeón te espera en el piso {$floor}.",
			here: "El campeón está en este piso.",
			began: "El campeón te saluda. Empieza el duelo.",
			won: "Cayó el campeón. Rezá en tu casa: Týr tiene algo para escribir.",
			lost: {
				fallen: "Caíste en el duelo. Týr: «Cumpliste tu palabra. Levantate y volvé a darla».",
				fled: "Te fuiste del duelo. Týr: «Yo perdí una mano y me quedé. Volvé cuando puedas quedarte».",
				left: "Te fuiste del duelo. Týr: «Yo perdí una mano y me quedé. Volvé cuando puedas quedarte».",
			},
		},
		neith: {
			title: "La presa",
			offer:
				"En el piso {$floor} hay una criatura como ninguna otra. Deja huellas, pero solo para quien mira. ¿Vemos si sabés mirar?",
			rules:
				"Seguí sus huellas desde la entrada y vencela. Se te puede escapar dos veces. Si te vas del piso, perdés el rastro.",
			later: "No tengo apuro. La que se apura es la presa.",
			accepted: "Andá despacio. Las primeras huellas están en la entrada del piso {$floor}.",
			here: "Seguí las huellas de la presa.",
			began: "Encontraste su rastro.",
			track: "Huellas frescas. Van para allá.",
			moved:
				".input {$left :number}\n.match $left\n0 {{Se escapó. Solo le queda este escondite.}}\n* {{Se escapó, y dejó huellas nuevas.}}",
			won: "Cayó la presa. Rezá en tu casa: Neith tiene algo para escribir.",
			lost: {
				fallen:
					"Caíste en la caza. Neith: «Era la presa la que te cazaba. Ahora sabés qué se siente».",
				escaped: "La presa se escapó del todo. Neith: «Hiciste ruido. Empecemos de nuevo».",
				left: "Perdiste el rastro. Neith: «Un hilo que se suelta hay que retomarlo desde el principio».",
			},
		},
		kagutsuchi: {
			title: "La prueba de fuego",
			offer:
				"En el piso {$floor} hay un grupo entero esperando para arder. Sin espada, sin flechas. ¡Solo magia! ¿Te animás?",
			rules: "Vencelos a todos con hechizos y fuego. Si le pegás a uno con un arma, perdés.",
			later: "Ah. Bueno, acá voy a estar. Ardiendo, como siempre.",
			accepted: "¡Sí! Piso {$floor}. ¡Dejá dormir el acero y despertá el fuego!",
			here: "La prueba está en este piso. Solo magia.",
			began: "Empieza la prueba. Solo vale la magia.",
			won: "No quedaron más que cenizas. Rezá en tu casa: Kagutsuchi tiene algo para escribir.",
			lost: {
				fallen:
					"Caíste en la prueba. Kagutsuchi: «Se apagó el fuego. ¡Se vuelve a prender y listo!».",
				weapon: "Usaste un arma. Kagutsuchi: «¡Dije fuego! ¿Para qué era ese fierro?».",
				fled: "Te fuiste de la prueba. Kagutsuchi: «El fuego no corre. Bueno, sí. ¡Pero para adelante!».",
				left: "Te fuiste de la prueba. Kagutsuchi: «El fuego no corre. Bueno, sí. ¡Pero para adelante!».",
			},
		},
	},
	praying: {
		"adventurer-1": {
			first: "Le prometí a Týr que hoy no exagero. Por las dudas, le pido perdón de antemano.",
			second: "Týr perdió una mano por cumplir su palabra. Yo conté que perdí dos, y mirá.",
		},
		"adventurer-2": {
			first: "Más bajo. Neith no contesta enseguida. Dice que esperar es parte de la respuesta.",
			second: "Le traigo un hilo por cada piso que termino de dibujar. Ya casi tiene para una red.",
		},
		"adventurer-3": {
			first: "Una vela antes de cada viaje. Cuando vuelvo, la apago. Hoy vine a apagarla.",
			second: "Kagutsuchi habla por los dos. Por eso nos llevamos bien.",
		},
	},
	rise: {
		title: "Un nivel nuevo",
		tyr: "Cumpliste tu palabra, y yo cumplo la mía. ¿Cierro esta página y abro otra?",
		neith: "La tela está terminada. ¿La corto y armo una nueva?",
		kagutsuchi: "Este fuego ya te queda chico. ¿Prendemos uno más grande?",
		note: "Tus atributos empiezan otra vez desde I y valen el doble. Lo que tenés ahora se queda con vos, pero deja de crecer.",
		confirm: "Subir de nivel",
		later: "Seguir creciendo acá",
		done: "Ahora el Gremio te deja bajar hasta el piso {$floor}.",
		skill: "Habilidad nueva: {$name}",
		unique: "Habilidad única: {$name}",
		noSkill: "A tu dios no le queda ninguna habilidad para darte. Ya las tenés todas.",
	},
	deeds: {
		tyr: {
			magic: "Confiaste en tus hechizos como otros confían en su escudo.",
			melee: "Te vi levantar el arma mil veces. Ya es parte de tu brazo.",
			bow: "Mantuviste la distancia, y tu puntería cumplió.",
			hurt: "Te hirieron, y seguías de pie. Yo sé lo que cuesta.",
			surrounded: "Te rodearon, y no buscaste la puerta.",
			dodged: "Dejaste pasar el golpe y te quedaste en la pelea. Eso también es valor.",
			guarded: "Sostuviste el escudo en alto. Detrás de un buen escudo hay una promesa.",
			unseen: "Pegaste antes de que supieran. Yo hubiera avisado. Vos no sos yo.",
			deep: "Bajaste más de lo que te pedí.",
			stronger: "Elegiste a los que eran más fuertes que vos. Así se hace.",
			fought: "Peleaste, día tras día. Nadie le canta a eso, y es lo que más vale.",
		},
		neith: {
			magic: "Tejiste un hechizo tras otro, y vi el dibujo.",
			melee: "Tu arma iba y venía como la lanzadera en el telar.",
			bow: "Cada flecha era un hilo tenso. Me gustó mirarte.",
			hurt: "Te rasgaron muchas veces. La tela remendada es más fuerte en la costura.",
			surrounded: "Dejaste que te cercaran. Desde el centro se ven todos los hilos.",
			dodged: "Te buscaban, y vos ya no estabas ahí.",
			guarded: "Esperaste detrás del escudo el momento exacto. Sabés esperar.",
			unseen: "Nunca te vieron. Eso es cazar.",
			deep: "Seguiste el hilo hasta donde pocos lo siguieron.",
			stronger: "Elegiste la presa difícil. Las otras no enseñan nada.",
			fought: "Un punto, y otro, y otro. Así se hace todo.",
		},
		kagutsuchi: {
			magic: "¡Hechizos, hechizos y más hechizos! Me hacés acordar a mí.",
			melee: "Pegaste tanto que el acero salió al rojo. ¡Me di cuenta!",
			bow: "¡Flechas! Vuelan bien. Prendidas fuego volarían mejor.",
			hurt: "Te lastimaron, y ardiste más. Yo nací así.",
			surrounded: "Se te vinieron todos encima. ¡Más leña!",
			dodged: "Te movés como una llama. A ver quién la agarra con la mano.",
			guarded: "Frenaste todo lo que te tiraron. Como un buen horno.",
			unseen: "No te vieron venir. A la chispa tampoco la ven, hasta que es tarde.",
			deep: "Bajaste hasta donde casi no hay aire. ¡Y seguías ardiendo!",
			stronger: "Fuiste por los grandes. ¡Los grandes arden más rato!",
			fought: "No te apagaste ni un solo día. Eso es lo que importa.",
		},
		secret: {
			tyr: "Hiciste algo que nadie te pidió, y que nadie más hizo. Esto es solo tuyo.",
			neith: "Había un hilo escondido en vos. Lo encontraste por tu cuenta.",
			kagutsuchi: "¡¿Qué fue eso?! Nunca vi nada igual. Tomá. Es solo tuyo.",
		},
	},
	hints: {
		tyr: {
			"last-flame": "Al que le queda un solo aliento ya no le da miedo perderlo.",
			oath: "Conozco a alguien que nunca le dio la espalda a una pelea. A ninguna. Todavía lo cuento.",
			"void-step": "Hay enemigos enormes que cayeron sin llegar a tocar a su rival.",
			echo: "Me contaron de un gigante vencido con un truco de principiante, repetido sin vergüenza.",
			met: "Algo en vos cambió. No te voy a decir qué hasta que sea el momento.",
		},
		neith: {
			"last-flame": "El último hilo, cuando está por cortarse, aguanta más que todos los otros.",
			oath: "La tela que se hace sin soltar nunca la lanzadera no tiene nudos. Vi muy pocas.",
			"void-step": "La red más grande no atrapa nada si lo que la cruza es aire.",
			echo: "Con el primer punto que una aprende se puede atar una montaña.",
			met: "Hay un color nuevo en tu tela. Seguí tejiendo y lo vas a ver.",
		},
		kagutsuchi: {
			"last-flame": "¿Viste una vela a punto de apagarse? ¡Justo antes arde como nunca!",
			oath: "Yo nunca dejé un fuego a medio quemar. ¿Y vos?",
			"void-step": "El humo cruza cualquier pared, por grande que sea, y nadie le pegó jamás.",
			echo: "La chispa más chica alcanza para el bosque más grande. ¡No hace falta otra cosa!",
			met: "¡Tenés olor a humo! Y no fui yo. Algo se prendió ahí adentro.",
		},
	},
	saved: "La última llama no se apaga. Seguís de pie.",
	names: {
		"deep-well": { name: "Pozo hondo", effect: "Tenés más maná." },
		"clear-spring": { name: "Agua clara", effect: "Tu maná vuelve más rápido." },
		"quick-tongue": { name: "Lengua rápida", effect: "Tus conjuros son más cortos." },
		"living-ember": { name: "Brasa viva", effect: "Tus hechizos son más fuertes." },
		"quick-hands": { name: "Manos rápidas", effect: "Atacás más rápido." },
		"final-cut": {
			name: "Corte final",
			effect: "El último golpe de un combo largo es crítico.",
		},
		"kind-edge": { name: "Filo cuidado", effect: "Tus armas se gastan más despacio." },
		"true-flight": { name: "Vuelo certero", effect: "Tus flechas son más fuertes." },
		"light-string": { name: "Cuerda liviana", effect: "Tensás el arco más rápido." },
		"gritted-teeth": {
			name: "Dientes apretados",
			effect: "Con una herida encima, todo te cuesta menos aguante.",
		},
		"mended-seams": {
			name: "Costura firme",
			effect: "Tu armadura y tu escudo se gastan más despacio.",
		},
		"quick-sip": { name: "Trago corto", effect: "Tomás las pociones más rápido." },
		"many-hands": {
			name: "Para todos hay",
			effect: "Pegás más fuerte por cada enemigo que tengas cerca.",
		},
		"rooted-feet": {
			name: "Pies firmes",
			effect: "Cuando te rodean, te recuperás antes de un golpe.",
		},
		riposte: {
			name: "Contragolpe",
			effect: "Si esquivás justo a tiempo, por un momento tus golpes son críticos.",
		},
		"light-feet": { name: "Pies livianos", effect: "Rodar te cuesta menos aguante." },
		"long-roll": { name: "Voltereta larga", effect: "Rodás más lejos." },
		"firm-arm": { name: "Brazo firme", effect: "Bloquear te cuesta menos aguante." },
		"patient-hand": {
			name: "Mano paciente",
			effect: "Te resulta más fácil bloquear justo a tiempo.",
		},
		"second-wind": {
			name: "Segundo aire",
			effect: "Bloquear justo a tiempo te devuelve aguante.",
		},
		"soft-step": { name: "Paso suave", effect: "Los enemigos te oyen desde más cerca." },
		"cold-start": {
			name: "Golpe en frío",
			effect: "Pegás más fuerte a un enemigo que no te vio.",
		},
		"fire-keeper": {
			name: "Guardián del fuego",
			effect: "Los campamentos te curan una herida más.",
		},
		"night-eyes": { name: "Ojos de noche", effect: "Ves más lejos en la oscuridad." },
		"long-road": { name: "Camino largo", effect: "Correr te cuesta menos aguante." },
		"giant-slayer": {
			name: "Matagigantes",
			effect: "Pegás más fuerte a los enemigos fuertes y a los jefes.",
		},
		unshaken: {
			name: "Inconmovible",
			effect: "Bloquear a los enemigos fuertes y a los jefes te cuesta menos aguante.",
		},
		"open-lungs": { name: "Buenos pulmones", effect: "Tenés más aguante." },
		"steady-breath": { name: "Respiración pareja", effect: "Tu aguante vuelve más rápido." },
		"quick-study": { name: "Buen aprendiz", effect: "Aprendés más de cada pelea." },
		"spare-loop": { name: "Lugar de sobra", effect: "Te entra una poción más en el cinturón." },
		"last-flame": {
			name: "Última Llama",
			effect: "Una vez por viaje, sobrevivís a la herida que te haría caer.",
		},
		oath: {
			name: "Juramento",
			effect: "Tu ataque cargado crece mientras lo sostengas sin moverte.",
		},
		"void-step": {
			name: "Paso Vacío",
			effect: "Rodás a través de los enemigos y los dejás sin defensa.",
		},
		echo: { name: "Eco", effect: "A veces tus hechizos salen dos veces." },
	},
} as const;
