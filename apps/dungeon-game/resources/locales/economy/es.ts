/**
 * The texts of the town's economy in Rioplatense Spanish, with the same keys as the English bundle. None
 * of them gives the character a gender.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SPECIES_TEXTS } from "../styles/es";

export default {
	/** Why something cannot be done. */
	reasons: {
		"no-coins": "No te alcanza, ni contando lo del banco.",
		nothing: "Acá no hay nada para eso.",
		busy: "Una cosa por vez.",
		owned: "No hay casa mejor que la tuya.",
		unfinished: "Todavía no está.",
		limit: "El banco no presta tanto.",
		behind: "Primero ponete al día con lo que debés.",
		parts: "Te faltan partes.",
		skill: "Todavía no aprendió a hacer eso.",
		level: "Nunca llegaste a ese piso.",
		material: "Eso no se hace con este material.",
		unvisited: "La primera vez hay que llegar a pie.",
		mythic: "No hay otra igual en el mundo ni monedas que la valgan.",
		full: "No te entra nada más en la bolsa.",
	},
	keepers: {
		bank: {
			name: "Leonor",
			greeting: "Acá duermen tus monedas. Mejor que vos, por lo que veo.",
			saved: "Contado, anotado y bajo llave.",
			taken: "Acá tenés. Contalo, que no me ofendo.",
			bought: "No sé para qué sirve. Me lo quedo.",
			lent: "Firmá acá. Y acá. Y no te caigas allá abajo.",
			paid: "Una línea menos en mi libro. Es mi sonido preferido.",
			moved: "Las llaves son tuyas. El polvo ya estaba.",
			refused: "Los números dicen que no. Yo solamente los leo.",
		},
		smith: {
			name: "Bruno",
			greeting: "Traeme partes y decime qué querés. De los golpes me encargo yo.",
			ordered: "La voy a hacer como si la tuviera que usar yo.",
			ready: "Salió mejor que el dibujo.",
			reforged: "Nunca tuve escamas así en el yunque.",
			refused: "La fragua no anda con buenas intenciones.",
		},
		armorer: {
			name: "Celina",
			greeting: "Parate bien. Te estoy midiendo, no saludando.",
			ordered: "Volvé el día que te dije. Antes, muerdo.",
			ready: "Probátela. Si aprieta, el problema sos vos.",
			refused: "También te medí la bolsa. Te queda chica.",
		},
		jeweler: {
			name: "Anselmo",
			greeting: "Se mira con los ojos. Las manos son para pagar.",
			ordered: "Lo chiquito lleva tiempo. Por eso es chiquito.",
			ready: "Miralo a la luz. Ahora respirá.",
			refused: "Brilla. Y el brillo no te alcanza.",
		},
	},
	/** The banks below ground, which lend dearer the more dangerous their place is. */
	below: {
		city: {
			name: "El banco de la ciudad",
			greeting:
				"Son los mismos ahorros que en el pueblo. Los préstamos salen un poco más: esto es una mazmorra.",
			interest: "Es más que en el pueblo, por el peligro.",
		},
		zone: {
			name: "El banquero",
			greeting:
				"Me quedo con una parte de lo que entra y de lo que sale. Mirá dónde estamos y decime si es injusto.",
			interest: "Es más que en cualquier otro banco: nadie presta en un lugar tan peligroso.",
		},
	},
	bank: {
		tabs: {
			savings: "Ahorros",
			sell: "Vender",
			debts: "Préstamos",
			home: "Casa",
		},
		saved: "Ahorros: {$coins}",
		depositAll: "Guardar todo",
		depositHalf: "Guardar la mitad",
		withdrawAll: "Sacar todo",
		withdrawHalf: "Sacar la mitad",
		depositNote: "Lo que está en el banco no se pierde, ni aunque te caigas.",
		withdrawNote: "De tus ahorros al bolsillo. Si te caés, lo que llevás queda allá abajo.",
		depositFee: "Guardarlo acá cuesta {$fee}. Van {$left} a tus ahorros.",
		withdrawFee: "Sacarlo acá cuesta {$fee}. Van {$left} a tu bolsillo.",
		sellNote: "El banco compra cualquier cosa, por menos que una tienda.",
		nothingToSell: "En tu bolsa no hay nada para vender.",
		askSell: "¿Venderlo al banco?",
		askSellNote: "{$name}, por {$price} monedas. El banco no devuelve nada.",
		sell: "Venderlo",
		noLoans:
			"No debés nada. Si algún día no te alcanza para una pieza que esté en venta, el banco te presta lo que falta.",
		borrow: "Préstamo: {$name}",
		borrowNote: "Vos ponés {$own} y el banco te presta {$lent}.",
		terms:
			".input {$weeks :number}\n.match $weeks\none {{Devolvés {$total} la semana que viene.}}\n* {{Devolvés {$total}: {$installment} por semana, durante {$weeks} semanas.}}",
		pledge: "Si no pagás tres veces seguidas, el banco se lleva la pieza.",
		homeSafe: "El banco nunca te saca la casa.",
		askBorrow: "¿Comprarla con un préstamo?",
		sign: "Firmar",
		equipmentLoan: "Préstamo de una pieza",
		homeLoan: "Préstamo de tu casa",
		payWeek: "{$loan}: pagar una semana",
		payLate: "{$loan}: ponerte al día",
		payAll: "{$loan}: pagar todo",
		owed: "Debés {$owed}. El próximo pago, de {$coins}, es el día {$day}.",
		late: "Tenés {$coins} atrasadas. Pagalas acá, o el Gremio las cobra de tus cristales.",
		askPay: "¿Pagarlo?",
		askPayNote: "{$price} monedas. Llevás {$coins} y tenés {$savings} ahorradas.",
		pay: "Pagar",
	},
	guild: {
		kept: "El Gremio se queda con {$coins} por lo que debés.",
		debt: "Le debés {$coins} al Gremio por sacarte de ahí.",
		payDebt: "Pagar tu deuda",
		debtNote: "La va cobrando de tus cristales.",
		contain: "Brote en el piso {$floor}: {$name}",
		king: "Piso {$floor}, tomado: {$name}",
		kingNote:
			"Tomó el piso entero, y no se va por su cuenta. Espera frente a la escalera para bajar, y las salas se vuelven a llenar hasta que caiga.",
		containNote:
			"Hay demasiados, todos en ese piso. Si aceptás el trabajo, siguen ahí hasta el último día, salvo que los limpies.",
	},
	/** The homes, and what each one gives. */
	homes: {
		room: "Pieza prestada",
		cottage: "Casita",
		house: "Casa",
		"large-house": "Casa grande",
		mansion: "Mansión",
		yours: "La tuya",
		chest: "Cofre para {$count}.",
		rest: "{$percent}% más de energía y maná.",
		blessings:
			".input {$count :number}\n.match $count\none {{{$count} bendición al día.}}\n* {{{$count} bendiciones al día.}}",
		yard: "Patio.",
		buy: "Mudarte: {$name}",
		buyWithLoan: "Con préstamo: {$name}",
		lend: "El banco te presta {$lent} y vos ponés {$own}.",
		best: "No hay casa mejor que la tuya. Disfrutala.",
		ask: "¿Mudarte acá?",
		askNote: "{$name}, por {$price} monedas. {$gives}",
		move: "Mudarme",
	},
	blessings: {
		title: "Una bendición para el próximo viaje",
		note: "Elegí una. Dura hasta que vuelvas, y mañana la estatua ofrece otras.",
		vigor: "Más energía",
		focus: "Más maná",
		edge: "Pegás más fuerte",
		ward: "Tu equipo se gasta más despacio",
		insight: "Aprendés más",
		later: "Hoy no",
		taken: "Para tu próximo viaje: {$name}.",
	},
	commissions: {
		tabs: {
			smith: "Armas",
			armorer: "Armaduras",
			jeweler: "Joyas",
		},
		type: "Qué: {$value}",
		material: "Material: {$value}",
		floor: "Para el piso {$floor}",
		properties: "Propiedades: {$count}",
		choose: "Elegís: {$value}",
		none: "nada todavía",
		picked: "Elegida",
		change: "Cambiar",
		back: "Volver",
		typeNote: "Lo que querés que te hagan.",
		materialNote: "Un material mejor pega más fuerte y dura más.",
		floorNote: "Una pieza para un piso más hondo es más fuerte y cuesta más.",
		propertiesNote: "Más propiedades llevan más partes, días y monedas.",
		chooseNote: "Elegís hasta {$count}. El resto lo decide el artesano.",
		learns: "Los artesanos aprenden con cada encargo, y cuidan a quien vuelve.",
		order: "Encargarla",
		parts: "Lleva: {$list}.",
		part: "{$name} {$held}/{$count}",
		days: "Va a estar el día {$day}.",
		ask: "¿Encargar esta pieza?",
		askNote: "{$name}, por {$price} monedas que se pagan ahora. {$parts} {$days}",
		collect: "Retirarla",
		collectNote: "Está terminada y ya la pagaste.",
		waiting: "Día {$day}",
		reforge: "Reforjar: {$name}",
		reforgeNote: "Toma la forma de cualquier otra arma y conserva todo lo demás.",
		reforgeAsk: "¿Reforjarla?",
		reforgeAskNote:
			"Se convierte en: {$name}, por {$price} monedas. La podés volver a cambiar cuando quieras.",
		reforgeDo: "Reforjar",
	},
	letters: {
		title: "Cartas",
		none: "Todavía no hay cartas. Le escriben a quien tiene buen nombre.",
		from: "{$name}, día {$day}",
		unread: "Nueva",
		close: "Guardarlas",
		/** Beside the letters in the pause. */
		unreadCount:
			".input {$count :number}\n.match $count\none {{{$count} nueva}}\n* {{{$count} nuevas}}",
		outbreak: "Piso {$floor}: brote de {$many}.",
		king: ".input {$gender :string}\n.match $gender\nf {{Piso {$floor}: lo tomó una {$one}.}}\n* {{Piso {$floor}: lo tomó un {$one}.}}",
		rare: "Piso {$floor}: {$one} de otro color.",
		wanderer: "Piso {$floor}, solo el día {$day}: {$one}.",
	},
	/** Tiamat entera, sobre sus barras y en el aviso de su derrota. */
	queen: { name: "Tiamat", title: "la reina de los dragones" },
	/** Cómo se llama cada jefe después de su nombre. Dice qué criatura es, y es cierto en cualquier piso. */
	guards: {
		minotaur: "el minotauro del laberinto",
		arachne: "la tejedora de veneno",
		hydra: "la hidra de muchas cabezas",
		talos: "el gigante de bronce",
		fenrir: "el lobo del largo invierno",
		fafnir: "el dragón del tesoro",
		typhon: "el dragón que carga un volcán",
		leviathan: "el dragón del mar profundo",
		lindorm: "la serpiente de la primera nieve",
		nidhogg: "el dragón que roe la raíz",
		ladon: "el guardián de las manzanas de oro",
		"goblin-king": "quien manda con un cuerno",
		lich: "quien no deja descansar a los huesos",
		"rat-king": "quien chilla y nunca está solo",
		"slime-king": "quien es muchos a la vez",
		"wasp-queen": "quien manda todo el enjambre a la vez",
		"toad-king": "quien cae desde arriba",
		"triton-king": "quien les da órdenes a las olas",
		"orc-king": "quien camina delante de todos",
		"imp-king": "quien se ríe desde la otra punta de la sala",
		"wight-king": "quien trae el invierno consigo",
		"harpy-queen": "quien grita antes de caer en picada",
		"lamia-queen": "quien abraza y no suelta",
		"lizardman-king": "quien espera detrás de un caparazón",
		"oni-king": "quien parte el suelo a carcajadas",
		ifrit: "el Señor del Fuego",
		gnome: "el Señor de la Tierra",
		sylph: "la Señora del Aire",
		undine: "la Señora del Agua",
		jokul: "el Señor del Hielo",
		raiju: "la Bestia del Trueno",
		erebus: "el Señor de la Sombra",
		lucero: "la Estrella de la Mañana",
		"tiamat-red": "la cabeza que quema el suelo",
		"tiamat-blue": "la cabeza que barre la sala con agua",
		"tiamat-white": "la cabeza que congela lo que sopla",
		"tiamat-black": "la cabeza que muerde desde la sombra",
		"tiamat-green": "la cabeza que siembra veneno",
	},
	/** Cómo insinúa un aventurero el último golpe por el que un jefe deja su trofeo. */
	trophies: {
		minotaur:
			"Asterión, el minotauro, solo se inclina ante un golpe que primero te guardaste. Cargá el último, y mirá qué te deja.",
		arachne:
			"Aracne no suelta su manto, salvo con quien baila con ella. Dale el último golpe apenas salís de rodar.",
		hydra:
			"Ningún filo consiguió nunca lo mejor de Lerna, la hidra. Dicen que se lo deja a la magia. Guardate maná para el final.",
		talos:
			"Talos tiene un clavo en el talón que le sostiene todo adentro. De frente no lo vas a ver nunca. Terminalo por la espalda.",
		fenrir:
			"Nada muerde más fuerte a Fenrir que su propia mordida. Devolvele la última. Y si no tenés con qué, rodá a través de ella y pegale enseguida.",
		fafnir:
			"Fafnir no respeta a quien espera a que termine. Pegale la última vez mientras toma aire, y mirá qué te deja.",
		typhon:
			"Tifón carga un volcán en la espalda desde que se lo tiraron encima. Dale un golpe tan pesado como ese: cargá el último.",
		leviathan:
			"Nadie agarró nunca a Leviatán quieto. Dale el último golpe apenas salís de rodar, así mojado como estás.",
		lindorm:
			"Lindorm deja la piel vieja atrás, y solo se abre por el lomo. Terminá la pelea desde ahí.",
		nidhogg:
			"Nidhogg roe esa raíz hace tanto que ningún acero lo asusta. La magia sí. Guardate maná para el final.",
		ladon:
			"Siempre hay una cabeza de Ladón que te mira. Pegale la última vez cuando estén todas ocupadas, a punto de morder.",
	},
	/** Lo que dice un aventurero de un jefe que volvió: cómo pelea desde la mitad de su vida. */
	bosses: {
		minotaur: {
			same: "Asterión, el minotauro, volvió al piso {$floor}, igual que lo dejaste: a mitad de vida va a tirar el techo abajo.",
			furious:
				"Asterión, el minotauro, volvió al piso {$floor}, y esta vez con un hacha. A mitad de vida no para de revolearla. Esperá a que se canse.",
		},
		arachne: {
			same: "Aracne volvió al piso {$floor}. A mitad de vida llama a sus crías y se trepa, como antes. Mirá la sombra.",
			furious:
				"Aracne volvió al piso {$floor}, y con más hambre. A mitad de vida se abalanza una y otra vez. Guardate aguante para eso.",
		},
		hydra: {
			same: "Lerna, la hidra, volvió al piso {$floor}. A mitad de vida llama a sus anguilas y escupe de a tres, como antes.",
			furious:
				"Lerna, la hidra, volvió al piso {$floor}, con todas las cabezas despiertas. A mitad de vida su aliento cruza la sala. No te quedes enfrente.",
		},
		talos: {
			same: "Encendieron de nuevo a Talos en el piso {$floor}. A mitad de vida llama a los diablillos y sus puños queman en línea, como antes.",
			furious:
				"Encendieron de nuevo a Talos en el piso {$floor}, y pierde. A mitad de vida corre y deja fuego atrás. Que se encuentre con una pared.",
		},
		fenrir: {
			same: "Fenrir volvió al piso {$floor}. A mitad de vida aúlla para llamar a la manada y se esconde en la oscuridad, como antes.",
			furious:
				"Fenrir volvió al piso {$floor}, con la cadena rota. A mitad de vida muerde sin parar y su aliento congela.",
		},
		fafnir: {
			same: "Fafnir volvió al piso {$floor}. A mitad de vida llama a dos crías y sopla frío y veneno, como antes.",
			furious:
				"Fafnir volvió al piso {$floor}, y furioso. A mitad de vida sus alientos salen uno atrás del otro. Esperá a que se canse.",
		},
		typhon: {
			same: "Tifón volvió al piso {$floor}. A mitad de vida se le despierta el volcán de la espalda, como antes.",
			furious:
				"Tifón volvió al piso {$floor}, y furioso. A mitad de vida sus puños caen de a tres, y el último es el más ancho. Pegale después de ese.",
		},
		leviathan: {
			same: "Leviatán volvió al piso {$floor}. A mitad de vida el agua gira y te arrastra hasta su boca, como antes.",
			furious:
				"Leviatán volvió al piso {$floor}, y furioso. A mitad de vida sale dos veces seguidas del agua y manda la marea. Después descansa.",
		},
		lindorm: {
			same: "Lindorm volvió al piso {$floor}. A mitad de vida cierra un anillo de hielo alrededor tuyo, como antes. Salí del medio.",
			furious:
				"Lindorm volvió al piso {$floor}, con más furia. A mitad de vida cruza la sala tres veces sin parar. Esperá a la tercera.",
		},
		nidhogg: {
			same: "Nidhogg volvió al piso {$floor}. A mitad de vida trae la noche, como antes. La luz ayuda.",
			furious:
				"Nidhogg volvió al piso {$floor}, y furioso. A mitad de vida muerde dos veces y las raíces te siguen. No te quedes quieto hasta que terminen.",
		},
		ladon: {
			same: "Ladón volvió al piso {$floor}. A mitad de vida crece un jardín alrededor tuyo y caen las manzanas, como antes.",
			furious:
				"Ladón volvió al piso {$floor}, y furioso. A mitad de vida muerden cinco cabezas una atrás de la otra, y después se enredan. Ese es tu momento.",
		},
	},
	/** What an adventurer says about a floor they know. */
	news: {
		outbreak:
			".input {$gender :string}\n.match $gender\nf {{Vi {$many} en el piso {$floor}. Demasiadas. Puede que el Gremio te pague por limpiarlo, pero apurate: nadie sabe cuánto va a durar.}}\n* {{Vi {$many} en el piso {$floor}. Demasiados. Puede que el Gremio te pague por limpiarlo, pero apurate: nadie sabe cuánto va a durar.}}",
		king: ".input {$gender :string}\n.match $gender\nf {{No esperes un paseo tranquilo en el piso {$floor}: lo tomó una {$one}. Las salas se vuelven a llenar detrás tuyo, y nadie llega a la escalera para bajar sin vencerla.}}\n* {{No esperes un paseo tranquilo en el piso {$floor}: lo tomó un {$one}. Las salas se vuelven a llenar detrás tuyo, y nadie llega a la escalera para bajar sin vencerlo.}}",
		rare: ".input {$gender :string}\n.match $gender\nf {{Hay una {$one} de otro color en el piso {$floor}. Siempre dejan una parte y un buen cristal.}}\n* {{Hay un {$one} de otro color en el piso {$floor}. Siempre dejan una parte y un buen cristal.}}",
		wanderer:
			".input {$gender :string}\n.match $gender\nf {{La {$one} va a estar en el piso {$floor} el día {$day}, y solo ese día. Si la vencés, te quedás con una buena pieza de equipo y un cristal grande.}}\n* {{El {$one} va a estar en el piso {$floor} el día {$day}, y solo ese día. Si lo vencés, te quedás con una buena pieza de equipo y un cristal grande.}}",
	},
	/** What an adventurer says of a kind that keeps away, after the character hunted a lot of it. */
	scarce: {
		alone: "Con tanta caza, casi no se ven {$many}. Dales unos días y van a volver.",
		fed: "Con tanta caza, casi no se ven {$many}. Ahora hay {$food} por todos lados, porque nadie se los come. No va a durar mucho.",
	},
	/** What an adventurer says as they bring back something of a lost bag. */
	returned: {
		"adventurer-1": "Esto estaba a la venta y te lo vi mil veces: {$item}. Tomá. No me debés nada.",
		"adventurer-2":
			"Reconocí algo tuyo en una tienda: {$item}. Ya lo pagué. La próxima, hacé un mapa hasta tu bolsa.",
		"adventurer-3":
			"Alguien vendía esto y es tuyo: {$item}. Tomá. Perder la bolsa ya sale bastante caro.",
		waiting: "Tengo algo tuyo: {$item}. Pero tu bolsa está llena. Hacé lugar y te lo doy.",
	},
	travel: {
		home: "Volver a casa sin peligro",
		homeNote: "Llegás al pueblo con todo lo que llevás.",
		down: "Bajar a la ciudad del piso {$floor}",
		ask: "¿Salir ahora por {$price} monedas?",
	},
	notices: {
		returned: "{$name} te devolvió: {$item}.",
		kept: "{$name} te guarda esto hasta que tengas lugar en la bolsa: {$item}.",
		rescuePaid: "El Gremio te cobró {$coins} monedas de tus ahorros.",
		rescueOwed: "Le debés {$owed} monedas al Gremio.",
		rescueBoth: "El Gremio te cobró {$coins} monedas de tus ahorros, y le debés {$owed}.",
		paid: "El banco cobró las {$coins} monedas de la semana. Te quedan {$left}.",
		settled: "El banco cobró el último pago. Ese préstamo está pagado.",
		missed:
			"No pudiste pagarle al banco, y se fían menos de vos. Tenés {$coins} monedas atrasadas: pagalas en el banco.",
		lastChance:
			"Otra vez no pudiste pagarle al banco. Llevale las {$coins} monedas atrasadas: si no pagás una vez más, se lleva tu pieza.",
		seized:
			"No pagaste tres veces, y el banco se llevó la pieza que compraste con el préstamo. Ese préstamo terminó.",
		ready: "{$name} terminó tu encargo. Pasá a buscarlo por el taller.",
		letters:
			".input {$count :number}\n.match $count\none {{Tenés una carta nueva en la pausa.}}\n* {{Tenés {$count} cartas nuevas en la pausa.}}",
		freed: "El piso es libre. No viene nadie más, y la escalera para bajar está abierta.",
		contained: "Terminaste con el brote. Este piso volvió a estar tranquilo.",
	},
	/** The name of every species, alone and in a group, with its gender where the language has one. */
	species: {
		skeleton: { one: "esqueleto", many: "esqueletos", gender: "m" },
		archer: { one: "arquero", many: "arqueros", gender: "m" },
		bat: { one: "murciélago", many: "murciélagos", gender: "m" },
		guard: { one: "guardia", many: "guardias", gender: "m" },
		wolf: { one: "lobo", many: "lobos", gender: "m" },
		goblin: { one: "goblin", many: "goblins", gender: "m" },
		"goblin-archer": { one: "goblin arquero", many: "goblins arqueros", gender: "m" },
		spider: { one: "araña", many: "arañas", gender: "f" },
		treant: { one: "árbol andante", many: "árboles andantes", gender: "m" },
		sprite: { one: "duende", many: "duendes", gender: "m" },
		wasp: { one: "avispa gigante", many: "avispas gigantes", gender: "f" },
		hunter: { one: "cazador", many: "cazadores", gender: "m" },
		eel: { one: "anguila", many: "anguilas", gender: "f" },
		drowned: { one: "ahogado", many: "ahogados", gender: "m" },
		crab: { one: "cangrejo", many: "cangrejos", gender: "m" },
		siren: { one: "sirena", many: "sirenas", gender: "f" },
		jelly: { one: "medusa", many: "medusas", gender: "f" },
		golem: { one: "gólem", many: "gólems", gender: "m" },
		salamander: { one: "salamandra", many: "salamandras", gender: "f" },
		imp: { one: "diablillo", many: "diablillos", gender: "m" },
		"smith-shade": { one: "sombra de herrero", many: "sombras de herreros", gender: "f" },
		turret: { one: "torreta", many: "torretas", gender: "f" },
		"ice-wolf": { one: "lobo de hielo", many: "lobos de hielo", gender: "m" },
		fallen: { one: "aventurero caído", many: "aventureros caídos", gender: "m" },
		wisp: { one: "fuego fatuo", many: "fuegos fatuos", gender: "m" },
		"frost-archer": { one: "arquero de escarcha", many: "arqueros de escarcha", gender: "m" },
		wight: { one: "tumulario", many: "tumularios", gender: "m" },
		bellringer: { one: "campanero", many: "campaneros", gender: "m" },
		"lantern-moth": { one: "polilla del farol", many: "polillas del farol", gender: "f" },
		"quarry-ram": { one: "carnero de la cantera", many: "carneros de la cantera", gender: "m" },
		"geode-mole": { one: "topo de geoda", many: "topos de geoda", gender: "m" },
		"prism-heron": { one: "garza de prisma", many: "garzas de prisma", gender: "f" },
		"dial-tortoise": { one: "tortuga del reloj", many: "tortugas del reloj", gender: "f" },
		"marble-dancer": { one: "estatua danzante", many: "estatuas danzantes", gender: "f" },
		"hollow-shepherd": { one: "pastor hueco", many: "pastores huecos", gender: "m" },
		guardian: { one: "guardián del piso", many: "guardianes del piso", gender: "m" },
		minotaur: { one: "Asterión", many: "Asteriones", gender: "m" },
		arachne: { one: "Aracne", many: "Aracnes", gender: "f" },
		hydra: { one: "Lerna", many: "Lernas", gender: "f" },
		talos: { one: "Talos", many: "Talos", gender: "m" },
		fenrir: { one: "Fenrir", many: "Fenrirs", gender: "m" },
		fafnir: { one: "Fafnir", many: "Fafnirs", gender: "m" },
		typhon: { one: "Tifón", many: "Tifones", gender: "m" },
		leviathan: { one: "Leviatán", many: "Leviatanes", gender: "m" },
		lindorm: { one: "Lindorm", many: "Lindorms", gender: "f" },
		nidhogg: { one: "Nidhogg", many: "Nidhoggs", gender: "m" },
		ladon: { one: "Ladón", many: "Ladones", gender: "m" },
		forerunner: { one: "precursor", many: "precursores", gender: "m" },
		...SPECIES_TEXTS,
		"goblin-king": { one: "rey goblin", many: "reyes goblin", gender: "m" },
		lich: { one: "liche", many: "liches", gender: "m" },
		"rat-king": { one: "rey rata", many: "reyes rata", gender: "m" },
		"slime-king": { one: "rey limo", many: "reyes limo", gender: "m" },
		"wasp-queen": { one: "reina avispa", many: "reinas avispa", gender: "f" },
		"toad-king": { one: "rey sapo", many: "reyes sapo", gender: "m" },
		"triton-king": { one: "rey tritón", many: "reyes tritón", gender: "m" },
		"orc-king": { one: "rey orco", many: "reyes orco", gender: "m" },
		"imp-king": { one: "rey diablillo", many: "reyes diablillo", gender: "m" },
		"wight-king": { one: "rey tumulario", many: "reyes tumulario", gender: "m" },
		"harpy-queen": { one: "reina arpía", many: "reinas arpía", gender: "f" },
		"lamia-queen": { one: "reina lamia", many: "reinas lamia", gender: "f" },
		"lizardman-king": { one: "rey lagarto", many: "reyes lagarto", gender: "m" },
		"oni-king": { one: "rey oni", many: "reyes oni", gender: "m" },
		ifrit: { one: "Ifrit", many: "Ifrits", gender: "m" },
		gnome: { one: "Gnomo", many: "Gnomos", gender: "m" },
		sylph: { one: "Sílfide", many: "Sílfides", gender: "f" },
		undine: { one: "Ondina", many: "Ondinas", gender: "f" },
		jokul: { one: "Jokul", many: "Jokules", gender: "m" },
		raiju: { one: "Raiju", many: "Raijus", gender: "m" },
		erebus: { one: "Érebo", many: "Érebos", gender: "m" },
		lucero: { one: "Lucero", many: "Luceros", gender: "m" },
		"tiamat-red": {
			one: "cabeza roja de Tiamat",
			many: "cabezas rojas de Tiamat",
			gender: "f",
		},
		"tiamat-blue": {
			one: "cabeza azul de Tiamat",
			many: "cabezas azules de Tiamat",
			gender: "f",
		},
		"tiamat-white": {
			one: "cabeza blanca de Tiamat",
			many: "cabezas blancas de Tiamat",
			gender: "f",
		},
		"tiamat-black": {
			one: "cabeza negra de Tiamat",
			many: "cabezas negras de Tiamat",
			gender: "f",
		},
		"tiamat-green": {
			one: "cabeza verde de Tiamat",
			many: "cabezas verdes de Tiamat",
			gender: "f",
		},
	},
};
