/**
 * The texts of the companions in Rioplatense Spanish: the notice board of the Guild where they are hired,
 * how each one fights and the news of them on a trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	title: "Compañía",
	/** What the board says as it opens, and what somebody hired costs besides the advance. */
	greeting: "Quien firma acá baja con vos en tu próximo viaje.",
	greetingBelow: "Quien firma acá se va con vos ahora mismo. Cuanto más abajo, más cobra.",
	share: "y el {$share}% de los cristales",
	places: "Contratos: {$count} de {$most}",
	coins: "Monedas: {$coins}",
	leave: "Salir",
	empty: {
		/** Before the first trip, when nobody would go with a stranger. */
		before:
			"Todavía no hay nada colgado. Bajá una vez y volvé: nadie firma con alguien que no conoce.",
		/** On a day when everybody is busy. */
		today: "Hoy no hay papeles. El tablón cambia todas las mañanas.",
	},
	price: "{$price} monedas",
	hired: "Firmó",
	/** Somebody who comes for their own request: on their paper, and in place of a price. */
	guest: "Su pedido",
	free: "Va por su propio pedido, sin cobrarte",
	strength: "Nivel {$level}, {$letter}",
	advance: "Adelanto",
	back: "Devuelve",
	trust: {
		name: "Confianza",
		"0": "Apenas se conocen",
		"1": "Ya pelearon a la par",
		"2": "Te cuida la espalda",
		"3": "Iría con vos a cualquier lado",
	},
	/** Why somebody cannot be hired, beside their name and when the player tries. */
	refusals: {
		full: "No podés llevar a nadie más. Con mejor nombre en el pueblo hay lugar para alguien más.",
		both: "No podés llevar a más de dos.",
		coins: "Te faltan {$missing} monedas para el adelanto.",
		away: "{$name} ya no está en el tablón.",
	},
	/** The question before hiring somebody, and what the board says after it. */
	ask: {
		title: "¿Contratar a {$name}?",
		note: "{$price} monedas ahora, y el {$share}% de los cristales del viaje. Termina cuando volvés a subir.",
		cancel: "Todavía no",
		confirm: "Contratar",
		done: "{$name} ya salió para el dungeon. Te espera al lado de la entrada.",
		joined: "{$name} ya está con vos.",
	},
	/** The question before letting somebody go, and what the board says after it. */
	dismiss: {
		title: "¿Dejar ir a {$name}?",
		note: "Vuelve al Gremio y te devuelve tus {$price} monedas.",
		cancel: "Que se quede",
		confirm: "Dejar ir",
		done: "{$name} te devolvió el adelanto. Sin rencores.",
		guestNote: "Vuelve al Gremio. Lo que prometiste sigue en pie.",
		guestDone: "{$name} vuelve al Gremio. El pedido sigue siendo tuyo.",
	},
	ways: {
		guard: { name: "Guardia", about: "Va adelante con el escudo en alto y atrae a los monstruos." },
		archer: { name: "Arco", about: "Se queda lejos y le tira a lo que se te acerque." },
		heavy: { name: "Arma pesada", about: "Golpes lentos y enormes, que tiran al piso." },
		quick: { name: "Golpes rápidos", about: "Rodea a los monstruos y les pega de costado." },
		mage: { name: "Magia", about: "Se queda atrás y lanza un solo elemento." },
		caller: {
			name: "Con un animal",
			about: "Pelea junto a un animal chico que es parte del trato.",
		},
		duel: {
			name: "Duelo",
			about: "Encadena tres golpes con el arma de tu dios y después toma aire.",
		},
	},
	/** What every signature move is good for. */
	opening: "Tu próximo golpe le pega mucho más.",
	signatures: {
		"adventurer-1": {
			name: "Portazo",
			about: "Le estampa el escudo entero a un monstruo y lo aturde.",
		},
		"adventurer-2": {
			name: "Punto marcado",
			about: "Marca un punto, como en un mapa, y la flecha atraviesa la armadura justo ahí.",
		},
		"adventurer-3": {
			name: "Brasa guardada",
			about: "Frena al monstruo con el escudo y le clava una lanza al rojo, que sigue quemando.",
		},
		"adventurer-4": {
			name: "Primera lección",
			about: "Empuja al monstruo para atrás con el escudo. La lección es no acercarse.",
		},
		"adventurer-5": {
			name: "Sopa de trueno",
			about: "Baja el martillo con un rayo adentro y aturde a quien esté abajo.",
		},
		"adventurer-6": {
			name: "Entrega urgente",
			about:
				"Pasa corriendo, corta dos veces a la altura de las piernas, y el monstruo ya no corre.",
		},
		"adventurer-7": {
			name: "Con permiso",
			about: "Pide disculpas, se acerca y mete un gancho que aturde.",
		},
		"adventurer-8": {
			name: "Primera nevada",
			about: "Dos hachazos helados de costado, y el monstruo camina como con nieve a la rodilla.",
		},
		"adventurer-9": {
			name: "El quinto rayo",
			about: "Cuenta hasta cinco en voz alta y suelta una flecha con un rayo que aturde.",
		},
		"adventurer-10": {
			name: "Nota al pie",
			about: "Escribe algo en el piso, y la oscuridad de ahí agarra al monstruo por los pies.",
		},
		"adventurer-11": {
			name: "Soltar el hilo",
			about: "Suelta una ráfaga que manda al monstruo bien lejos.",
		},
		"adventurer-12": {
			name: "Permiso de la tierra",
			about: "Toca el piso con el cetro, y la tierra agarra al monstruo por los tobillos.",
		},
		"adventurer-13": {
			name: "Dos espejos",
			about: "La luz va de un espejo al otro, y cuando sale aturde al monstruo.",
		},
		"adventurer-14": {
			name: "Botón suelto",
			about: "El cuervo baja en picada a buscar algo que brilla, y su pico deja veneno.",
		},
		"adventurer-15": {
			name: "Muy buen perro",
			about:
				"El perro de huesos muerde una pierna y no la suelta, y el monstruo lo lleva a la rastra.",
		},
		"adventurer-16": {
			name: "Abrir camino",
			about: "Un tajo de lado a lado que barre al monstruo del medio.",
		},
		"adventurer-17": {
			name: "Al corral",
			about:
				"El perro da vueltas alrededor del monstruo como si fuera una oveja, y casi no lo deja andar.",
		},
		"adventurer-18": {
			name: "Queda en piedra",
			about: "Talla una runa de un martillazo, con una falta, y quema igual.",
		},
		"adventurer-19": {
			name: "Saludo final",
			about: "Hace una reverencia adelante, aparece atrás y deja dos dagas con veneno.",
		},
		"adventurer-20": {
			name: "Recién forjado",
			about: "Un martillazo directo de la fragua, que prende fuego al monstruo.",
		},
		"adventurer-21": {
			name: "Marea alta",
			about: "Clava el tridente con una ola entera detrás.",
		},
		noa: {
			name: "Basta",
			about:
				"Da la vuelta entera con el arma y le pega a todo lo que tenga cerca. Ya sabés cómo se siente.",
		},
	},
	/** What is told of the one who went before, whose place is in the square. */
	forerunner: {
		done: "Noa vuelve a la plaza.",
		hurt: "El Gremio se llevó a Noa a descansar. En unos días vas a encontrar otra vez su papel en el tablón.",
		dismiss: "Vuelve a la plaza y te devuelve tus {$price} monedas.",
	},
	/** The news of them on a trip. */
	notices: {
		guest: "{$name} te espera al lado de la entrada.",
		knelt: "{$name} tiene una rodilla en el piso. Acercate y mantené el botón para ayudar.",
		"helped-up": "{$name} ya está de pie.",
		done: "{$name} vuelve al Gremio.",
		hurt: "El Gremio se llevó a {$name}, a descansar unos días.",
		trust: "{$name} confía más en vos, y pide menos para acompañarte.",
	},
	/** The prompt beside somebody on one knee. */
	help: "Mantené para ayudar a {$name}",
};
