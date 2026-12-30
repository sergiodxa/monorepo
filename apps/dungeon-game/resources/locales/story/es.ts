/**
 * The texts of the dungeon and its story in Rioplatense Spanish, with the same keys as the English
 * bundle. None of them gives the character or the one who went before a gender.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** The one who went before. No line says whether they are a man or a woman. */
	name: "Noa",
	title: "Quien llegó antes",
	/** The strata, and what the Guild says of the one that comes next. */
	strata: {
		caves: {
			name: "Las cuevas",
			rule: "Se pone oscuro. Mirá dos veces antes de cada paso.",
		},
		forest: {
			name: "El bosque enterrado",
			rule: "En el pasto se esconden cosas, y las esporas te dejan sin aire.",
		},
		ruins: {
			name: "Las ruinas inundadas",
			rule: "El agua te frena. Y si hay rayos cerca, salí de ahí.",
		},
		forge: {
			name: "La forja de lo profundo",
			rule: "Hace calor. Con armadura pesada, cada movimiento te cuesta más.",
		},
		frozen: {
			name: "El inframundo helado",
			rule: "Con ese frío tardás en recuperarte. Descansá antes de necesitarlo.",
		},
		abyss: {
			name: "El Abismo",
			rule: "Dos sueños a la vez, y nadie hizo un mapa.",
		},
	},
	/** What the button does beside each thing of the dungeon. */
	prompts: {
		merchant: "Ver qué vende",
		repairer: "Reparar tu equipo",
		banker: "Ver tus ahorros",
		clerk: "Ir al mostrador del Gremio",
		carrier: "Preguntar por un viaje",
		shelter: "Descansar y curarte",
		inn: "Dormir hasta mañana",
		shrine: "Rezar o dejar una ofrenda",
		fallen: "Revisar a quien cayó acá",
		grave: "Mirar la tumba",
		carving: "Leer lo tallado",
		note: "Leer la nota",
		teller: "Escuchar",
		barricade: "Leer la barricada",
		"abyss-door": "Tocar la puerta",
		guardian: "Hablar con Noa",
		lost: "Acercarte",
		remains: "Mirar de cerca",
		awaited: "Hablarle",
		trace: "Mirar lo que dejaron",
		hurt: "Acercarte",
		animal: "Calmarlo",
		circle: "Tocar el círculo",
		feast: "Comer con todos",
		"lair-door": "Tocar la puerta sellada",
		pick: "Levantar",
	},
	notices: {
		shut: "Las puertas se cerraron.",
		unshut: "Las puertas se volvieron a abrir.",
		stratum: "Piso {$floor}. {$name}.",
		safe: "Piso {$floor}. Acá hay calma, y hay gente.",
		city: "Piso {$floor}. Una ciudad, con los faroles prendidos.",
		boss: "En esta sala respira algo muy grande.",
		mountFound:
			"Siesta, el carpincho, confía en vos. Quieto y sin enemigos despiertos, el botón de esquivar te sube y te baja.",
		mountFled: "Tu carpincho se asustó y se fue. Te espera en el próximo lugar sin peleas.",
		mountBack: "Tu carpincho volvió.",
		golden: "¡Un limo dorado! Cazalo antes de que se hunda.",
		bossGone: "La escalera quedó libre. En unos días va a volver.",
		trophy: "Ese era el golpe que esperaba. Te dejó su trofeo: {$item}.",
		setPiece: "Dejó una pieza de su conjunto: {$item}.",
		sheltered: "Descansaste. No te queda ninguna herida.",
		blessed: "{$god} te acompaña hasta que vuelvas a casa.",
		blessedOwn:
			"{$god} te reconoció enseguida. La bendición es más fuerte hasta que vuelvas a casa.",
		unblessed: "Otra vez en casa. La bendición del camino terminó.",
		searched: "Ya no le queda nada.",
		found: "Llevaba {$item}. Seguro preferiría que lo tengas vos.",
		poisoned: "El veneno te quema el pecho. Perdés energía.",
		doorShut: "Está tibia, como algo que duerme. No se mueve.",
	},
	/** The sealed door behind Fafnir, and what lights each of its seals. */
	lair: {
		"lair-key": "Fafnir dejó una llave, y en la pared aparece una puerta con cinco sellos.",
		"seal-lit": "Lejos de acá se enciende un sello de las cinco cabezas.",
		"lair-shut": "La llave entra, pero no gira. Sellos apagados: {$left}.",
		"lair-open": "Los cinco sellos brillan y la puerta se abre.",
		"tiamat-came": "El círculo se abre. Cinco cabezas salen de él.",
		"tiamat-rose": "Tiamat sale un poco más del círculo.",
		"tiamat-gone": "El círculo se llevó a Tiamat dormida. En unos días va a volver.",
	},
	/** Choosing the only life when a playthrough starts, and its end. */
	hardcore: {
		normal: "Normal",
		normalNote:
			"Si te caés, el Gremio te lleva a la iglesia. Perdés la bolsa y lo que todavía no rezaste.",
		hardcore: "Una sola vida",
		hardcoreNote:
			"Si te caés, se terminó, y esta partida no se abre nunca más. Quizás quede una tumba.",
		skip: "Sin las ayudas",
		ask: "Una sola vida. ¿Es lo que querés?",
		over: "Caíste en el piso {$floor}, el día {$day}.",
		overNote: "Quien venga a este mismo dungeon va a encontrar tu tumba.",
		again: "Empezar otra",
		seed: "Número de dungeon",
		seedNote: "El mismo número da el mismo dungeon, con las mismas tumbas.",
		grave:
			"Acá cayó, el día {$day}, alguien que tenía una sola vida. Sentís que conocés su manera de caminar.",
		graveItem: "Dejó {$item}. Te lo llevás, y das las gracias.",
	},
	/** The memorial on the wall of the church, with everyone who had only one life and lost it. */
	memorial: {
		title: "El memorial",
		empty:
			"Todavía nadie. Acá se recuerda a quien cae con una sola vida, aunque su partida ya no esté.",
		floor: "Piso {$floor}",
		reached: "Piso máximo",
		fell: "Cayó en el piso",
		god: "Dios",
		lived: "Días de vida",
		blow: "Cayó ante",
		dungeon: "Dungeon",
		grave: "Una tumba",
		old: "El memorial todavía no estaba. Es todo lo que recuerda su tumba.",
		back: "Alejarte",
		foe: {
			plain: "{$one}",
			strong: "{$one} fuerte",
			rare: "{$one} de otro color",
			"strong-rare": "{$one} fuerte de otro color",
			champion: "{$one}, al mando de su sala",
		},
		traps: {
			spikes: "pinchos del piso",
			arrows: "una flecha de la pared",
		},
	},
	/** The story, fragment by fragment, by who tells it or where it is found. */
	fragments: {
		"legend-1": {
			from: "Tomé",
			text: "¿Noa? Bajó con una lámpara y un chiste. Hace años de eso. El chiste era bueno.",
		},
		"legend-2": {
			from: "Berta",
			text: "Dicen que Noa llegó al piso treinta en un solo viaje. También dicen que medía tres metros. La gente dice cosas.",
		},
		"legend-3": {
			from: "Ulises",
			text: "Nadie llegó más abajo que Noa. Y nadie volvió menos.",
		},
		"carving-1": {
			from: "Tallado junto al fuego",
			text: "ACÁ ESTUVO NOA. En la A se le fue el cuchillo.",
		},
		"carving-2": {
			from: "Tallado junto al fuego",
			text: "NOA, OTRA VEZ. Y abajo: «la sopa fue idea mía».",
		},
		"carving-3": {
			from: "Tallado junto al fuego",
			text: "NOA. Once marcas, una por viaje. La última es más honda que las otras.",
		},
		"carving-4": {
			from: "Tallado junto al fuego",
			text: "NOA. Una flecha apunta para abajo. Al lado: «nos vemos ahí».",
		},
		"trick-1": {
			from: "Una nota, doblada en cuatro",
			text: "Si embiste, correte y que trabaje la pared. Las paredes no se cansan. N.",
		},
		"trick-2": {
			from: "Una nota bajo una piedra",
			text: "Comé antes de tener hambre, descansá antes de cansarte. Corré antes de jugar a la valentía. N.",
		},
		"trick-3": {
			from: "Una nota con un dibujo",
			text: "Esto es un mapa de la sala. El círculo grande es el monstruo. El chiquito soy yo, yéndome. N.",
		},
		"trick-4": {
			from: "Una nota manchada de sopa",
			text: "No confíes en los cofres que zumban. Este no zumbaba. Me mordió igual. N.",
		},
		"trick-5": {
			from: "Una nota pegada en la pared",
			text: "Las vetas de la pared se prenden todas juntas. Conté: tardan siempre lo mismo. Lindo para leer. N.",
		},
		"trick-6": {
			from: "Una nota con letra prolija",
			text: "Algo grande cuida la próxima escalera. Si llegaste hasta acá, podés. Y si no, en el campamento hay sopa. N.",
		},
		"friend-1": {
			from: "Alguien que lleva cargas",
			text: "Noa me llevó la carga dos pisos, con un brazo lastimado. Se quejó todo el camino. No la soltó nunca.",
		},
		"friend-2": {
			from: "Alguien que cocina",
			text: "La sopa era mía. Noa le decía a todo el mundo que era suya. Ojalá pudiera decirlo otra vez.",
		},
		"friend-3": {
			from: "Alguien que arregla botas",
			text: "Todavía tengo un par con su nombre. Las engraso todos los inviernos. Por las dudas.",
		},
		"friend-4": {
			from: "Ema",
			text: "Hasta acá bajamos a la par. Noa siguió. A mí me esperaba una hija.",
		},
		"friend-5": {
			from: "Ilan",
			text: "La última vez no hizo ningún chiste. Me pidió cristales, los más grandes, y se puso a escucharlos.",
		},
		"friend-6": {
			from: "Ema",
			text: "Me dejó una carta para quien fuera a buscarle. Dice: «vení y decime que me equivoco».",
		},
		"worry-1": {
			from: "Una hoja rota",
			text: "Los cristales laten. Todos, al mismo tiempo. Las paredes también.",
		},
		"worry-2": {
			from: "Una hoja rota",
			text: "Rompí uno y vinieron tres monstruos. No cazaban. Defendían.",
		},
		"worry-3": {
			from: "Una hoja rota",
			text: "Esta escalera no la hizo nadie. Creció.",
		},
		"worry-4": {
			from: "Una hoja rota",
			text: "Dormí. Soñé con un bosque. A la mañana estaba en uno.",
		},
		"worry-5": {
			from: "Una hoja rota",
			text: "No es un lugar. Está durmiendo.",
		},
		"worry-6": {
			from: "Una hoja rota",
			text: "Y la ciudad está encima.",
		},
		"plea-1": {
			from: "Escrito en una barricada",
			text: "Las puntas miran para abajo. No es a vos a quien quiero parar. N.",
		},
		"plea-2": {
			from: "Escrito en una barricada",
			text: "Si podés leer esto, volvé a tu casa. Por favor. Ahí te quieren. N.",
		},
		"plea-3": {
			from: "Escrito en una barricada",
			text: "Caminá despacio. Te oye dormido. N.",
		},
		"plea-4": {
			from: "Escrito en una barricada",
			text: "Hace años que cuento cómo respira. Respira más lento cuando no viene nadie. N.",
		},
		"plea-5": {
			from: "Escrito en una barricada",
			text: "Tenés talento. Lo sé porque llegaste hasta acá. Por eso te lo pido a vos. N.",
		},
		"plea-6": {
			from: "Escrito en una barricada",
			text: "Estoy dos pisos más abajo. No te voy a dejar pasar. Perdón. N.",
		},
	},
	/** What the Guild tells, in this order, once it trusts the character. */
	truths: {
		hearts:
			"Ya confío en vos, así que te voy a contar lo que sabemos. Los cristales que nos vendés son los corazones de los monstruos. Cuanto más fuerte es el monstruo, más grande es su cristal. Los compramos todos, pero no nos gusta contar qué son.",
		defenders:
			"¿Te fijaste que limpiás un piso y a los días está lleno otra vez? Nadie vio entrar a ningún monstruo. La mazmorra los hace ahí adentro, para defenderse de nosotros.",
		depth:
			"Los monstruos son más fuertes cuanto más bajás, y no es casualidad. La mazmorra guarda a sus mejores defensores para el fondo. Me parece que ahí abajo hay algo que quiere proteger.",
		dreams:
			"¿Nunca te llamó la atención que haya un bosque, una forja y un piso de hielo, todo en el mismo pozo? Nuestro libro más viejo dice que la mazmorra duerme, y que cada zona es uno de sus sueños. Antes me reía. Ahora no.",
		outbreaks:
			"¿Viste esos días en que un piso se llena de monstruos? Nosotros lo llamamos brote. El libro viejo dice otra cosa: que la mazmorra se movió mientras dormía.",
		calm: "¿Sabés por qué hay ciudades ahí abajo, y nadie las ataca? En esos pisos la mazmorra duerme tan profundo que no sueña, y sin sueños no se forman monstruos. Por eso la gente pudo quedarse a vivir.",
		armed:
			"Algunos monstruos llevan espada y escudo, y nadie se los dio. Creo que la mazmorra vio a la gente que bajó a pelear, y ahora también sueña con nosotros.",
		sleeper:
			"Esto es lo último que sé. La mazmorra está viva, y nuestra ciudad está construida encima. Por eso el Gremio usa niveles y deja bajar a poca gente: para no despertarla. Ahora sabés lo mismo que yo.",
	},
	/** The window where one of them is told. */
	telling: {
		title: "Evaristo te cuenta un secreto ({$number} de {$all})",
		note: "Queda anotado en tu diario.",
	},
	/** The conversations of floor 75. `story.ts` says who speaks each line. */
	scenes: {
		meeting: {
			"line-1": "Caminás como alguien que leyó mis notas.",
			"line-2": "Noa. En la ciudad creen que moriste.",
			"line-3": "Mejor. A los muertos no los viene a buscar nadie.",
			"line-4":
				"Todo esto es un solo animal de piedra. Está durmiendo, y atrás de esta puerta es donde sueña.",
			"line-5": "¿Y si se despierta?",
			"line-6": "Tiene la ciudad en el lomo. Tu cama. El pan. Todos.",
			"line-7": "Así que no. Ni vos, ni nadie. Levantá la guardia, que no me voy a contener.",
		},
		rematch: {
			"line-1": "Otra vez. Esperaba que tuvieras más sentido común.",
			"line-2": "La puerta sigue cerrada. Dale.",
		},
		yielding: {
			"line-1": "Basta. Basta. Pegás como pegaba yo.",
			"line-2": "Tantos años cerrándola a solas, y nunca le pedí ayuda a nadie.",
			"line-3": "Podés pedirla ahora.",
			"line-4": "Entonces llevate esto. Sentándome junto al fuego no me va a servir.",
			"line-5": "Si se mueve, bajamos y lo calmamos. Vos y yo. ¿Trato hecho?",
		},
		opening: {
			"line-1": "La puerta se abre sin ruido. Abajo, los cristales laten un poco más rápido.",
			"line-2": "No se ve el fondo. Nunca dejó de crecer.",
			"line-3": "Yo subo. Le debo una sopa a alguien.",
		},
	},
	/** What they say in the city, one for each visit. */
	visits: {
		"visit-1": "La luz de acá arriba hace mucho ruido. Ya me voy a acostumbrar.",
		"visit-2": "Fui a ver a Ema. Me pegó, y después me abrazó. En ese orden.",
		"visit-3":
			"Dejé mi papel en el tablón del Gremio, con los demás. Te dije que bajábamos, vos y yo. Firmalo cuando quieras.",
		"visit-4":
			"Ahora hay brotes en cualquier piso. Es por la puerta. Cuando hay uno, me ocupo de los pisos que nadie quiere.",
		"visit-5": "Anoche se dio vuelta. Temblaron las tazas. ¿Lo sentiste?",
		"visit-6": "No extraño la puerta. Extraño el silencio.",
		"visit-7": "En el Abismo sueña dos cosas a la vez. No trates de entenderlo. Mirá dónde pisás.",
		"visit-8":
			"En algo me equivoqué: bajar no lo despierta. Bajar sin nadie me estaba despertando a mí.",
		"visit-9": "¿Hasta dónde llegaste? No, pará. Contame con una sopa.",
	},
};
