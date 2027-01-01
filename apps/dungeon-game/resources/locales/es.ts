/**
 * The game's texts in Rioplatense Spanish, with the same keys as the English bundle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import belongings from "./belongings/es";
import bestiary from "./bestiary/es";
import board from "./board/es";
import cheats from "./cheats/es";
import companions from "./companions/es";
import company from "./company/es";
import economy from "./economy/es";
import gems from "./gems/es";
import growth from "./growth/es";
import guildmates from "./guildmates/es";
import items from "./items/es";
import magic from "./magic/es";
import mounts from "./mounts/es";
import neighborhood from "./neighborhood/es";
import requests from "./requests/es";
import rivals from "./rivals/es";
import sets from "./sets/es";
import story from "./story/es";
import styles from "./styles/es";
import weaknesses from "./weaknesses/es";
import world from "./world/es";

export default {
	belongings,
	bestiary,
	board,
	cheats,
	company,
	companions,
	economy,
	items,
	magic,
	gems,
	mounts,
	neighborhood,
	requests,
	rivals,
	guildmates: {
		below: guildmates.below,
		lost: guildmates.lost,
		stories: guildmates.stories,
		without: guildmates.without,
	},
	growth: { ...growth, praying: { ...growth.praying, ...guildmates.praying } },
	sets,
	story,
	styles,
	world,
	weaknesses,
	loading: "Encendiendo las antorchas…",
	failed: "El juego no pudo arrancar en este navegador.",
	/** How well the game runs, for whoever turned its panel on with a code on the title. */
	gauge: {
		shown: "Panel de rendimiento prendido.",
		hidden: "Panel de rendimiento apagado.",
		rate: "{$rate} FPS",
		work: "Cuadro {$average} ms, peor {$worst}",
		parts: "Motor {$engine}, dibujo {$drawing}, resto {$rest}",
		late: "Tarde {$count}, espera más larga {$longest} ms",
		place: "Piso {$floor}, enemigos {$foes}",
		outside: "Fuera del dungeon",
		sheets: "Láminas por pintar {$count}",
		canvas: "Lienzo {$width}x{$height}, densidad {$density}",
		version: "Versión {$name}",
		unnamed: "Versión de desarrollo",
	},
	title: {
		label: "Pantalla de título",
		continue: "Continuar",
		new: "Nueva partida",
		games: "Partidas",
		options: "Opciones",
		silent: "Tocá una tecla o hacé clic para activar el sonido",
		updated: "Juego actualizado",
		behind: "Hay una versión nueva",
		update: "Actualizar",
		version: "Versión {$name}",
		silentTouch: "Tocá la pantalla para activar el sonido",
		cancel: "Volver",
	},
	/** The list of the games, and what is asked before one is lost. */
	games: {
		title: "Partidas",
		full: "En tu navegador no queda lugar para otra partida. Borrá una que ya no juegues. Antes podés guardar una copia, desde las opciones.",
		last: "La última",
		number: "Partida {$number}",
		godless: "Sin dios todavía",
		day: "Día {$day}",
		deepest: "Piso máximo {$floor}",
		newer: "De una versión más nueva",
		newerNote: "Elegila con conexión para actualizar.",
		broken: "No se puede leer",
		brokenNote: "Está dañada, o es de otra versión del juego.",
		delete: "Borrar la partida {$number}",
		replaceTitle: "¿Reemplazar la partida {$number}?",
		deleteTitle: "¿Borrar la partida {$number}?",
		deleteNote: "Se borra para siempre, con su personaje.",
		deleteConfirm: "Borrar",
		files: "Copias",
		copy: "Guardar una copia",
		copyNote: "Elegí la partida que querés copiar.",
		bring: "Traer una copia",
		replaceNote:
			"Es la misma partida que la del archivo. Lo que tenés ahora se borra para siempre, y la del archivo ocupa su lugar.",
		placeConfirm: "Reemplazarla",
		/** What the list tells about the files. */
		news: {
			copied: "La copia está lista.",
			placed: "Tu partida está en la lista.",
			broken: "En este archivo no hay una partida. No cambió nada.",
			newer:
				"Este archivo es de una versión más nueva del juego. Actualizá el juego y probá otra vez.",
			ended: "Este personaje tenía una sola vida y ya la perdió acá. Su partida terminó.",
			full: "Tu navegador no tiene lugar para esta partida. No cambió nada.",
			press: "Tu navegador pide Enter, un clic o un toque para abrir tus archivos.",
		},
	},
	options: {
		title: "Opciones",
		volume: "Sonidos",
		music: "Música",
		vibration: "Vibración",
		on: "Sí",
		off: "No",
		language: "Idioma",
		muted: "Sin sonido",
		fullScreen: "Pantalla completa",
		leaveFullScreen: "Salir de pantalla completa",
		fullScreenRefused: "Tu navegador pide Enter o un clic para hacerlo.",
		back: "Volver",
	},
	/** What makes the game easier for whoever turns it on. */
	aids: {
		title: "Ayudas",
		warnings: "Avisos más largos",
		fires: "Fogatas sanadoras",
		words: "Textos",
		colors: "Avisos",
		choices: { usual: "Normal", large: "Grande", blue: "Azul", white: "Blanco" },
		about: {
			words: "Los que leés mientras jugás.",
			colors: "El color de lo que va a pegar.",
			warnings: "Medio segundo más para esquivar.",
			fires: "Descansar sana todas tus heridas.",
		},
	},
	/** How to add the game to the home screen of an iPhone. The names are the ones the phone shows. */
	install: {
		title: "Pantalla completa",
		share: "Elegí Compartir en el menú de Safari.",
		add: "En Ver más, elegí Agregar a Inicio.",
		open: "Abrí el juego desde su ícono nuevo.",
		note: "Se abre sin las barras de Safari. La partida que tenés acá queda en Safari, y la app empieza una nueva.",
	},
	/** The names on the doors of the town. */
	places: {
		home: "Tu casa",
		guild: "Gremio",
		church: "Iglesia",
		smith: "Herrería",
		shop: "Tienda",
		bank: "Banco",
		ranch: "Rancho",
		"house-1": "Cocina",
		"house-5": "Barbería",
		dungeon: "Dungeon",
	},
	prompts: {
		bed: "Dormir hasta mañana",
		statue: "Rezarle a {$god}",
		statueNone: "Rezar",
		"high-altar": "Mirar el altar",
		memorial: "Leer el memorial",
		"notice-board": "Buscar compañía",
		"street-board": "Leer los avisos",
		alms: "Agarrar las pociones",
		"stairs-down": "Bajar al dungeon",
		"stairs-up": "Salir del dungeon",
		lairDown: "Bajar a la guarida",
		lairUp: "Volver a la puerta",
		deeper: "Bajar al piso {$floor}",
		shallower: "Subir al piso {$floor}",
		bag: "Recuperar tu bolsa",
		chest: "Abrir el cofre",
		bookcase: "Mirar tus libros",
		showcase: "Mirar tu Colección",
		loot: "Levantar: {$item}",
		wear: "Usar ahora: {$item}",
		passage: "Tomar el pasaje a la otra escalera",
		campfire: "Descansar junto al fuego",
		embers: "El fuego se apagó",
		enter: "Entrar",
		knock: "Golpear la puerta",
		exit: "Salir",
		dungeon: "Entrar al dungeon",
		talk: "Hablar",
		counter: "Hablar con {$name}",
		kitchen: "Preguntar qué hay de comer",
		barber: "Sentarse a que te corten el pelo",
	},
	notices: {
		unkept:
			"Tu navegador no tiene lugar para guardar. Hasta que borres una partida que ya no juegues, lo que hagas ahora no se guarda.",
		update: "Hay una versión nueva del juego. Podés actualizar desde la pantalla de título.",
		slept: "Dormiste. Día {$day}.",
		unmoved: "{$god} no tiene nada nuevo para escribir. Peleá y volvé.",
		chosen: "Ahora le rezás a {$god}. Rezá en tu casa y va a quedar escrito lo que aprendiste.",
		jobReady: "Terminaste el trabajo del Gremio. Entregalo hasta el día {$day}.",
		jobFailed: "Se venció el trabajo del Gremio. Ahora se fían menos de vos.",
		rescued: "Perdiste lo que habías aprendido.",
		rescuedBag: "Perdiste lo que habías aprendido, y tu bolsa quedó abajo.",
		bag: "Encontraste tu bolsa, con lo que otros dejaron.",
		floor: "Piso {$floor}",
		camp: "Piso {$floor}. Alguien dejó un fuego encendido acá.",
		chest: "El cofre tenía {$coins} monedas.",
		opened: "El pasaje queda abierto para siempre.",
		rested: "Curaste una herida y algo de tu equipo.",
		wornSword: "Tu espada está por romperse.",
		wornArmor: "Tu armadura está por romperse.",
		wornShield: "Tu escudo está por romperse.",
		lostSword: "Se te rompió la espada. Te quedan los puños.",
		lostArmor: "Se te rompió la armadura. Ahora cada golpe cuenta.",
		lostShield: "Se te rompió el escudo. Ahora hay que esquivar.",
		recalling: "La piedra te está llevando. No te muevas.",
		interrupted: "Te cortaron el viaje. La piedra sigue en tu cinturón.",
		recalled: "La piedra te trajo a la entrada, con todo lo que juntaste.",
		town: "El pueblo. La entrada del dungeon está en la plaza.",
	},
	closed: "No contesta nadie. Esta casa todavía no está abierta.",
	people: {
		"neighbor-1": {
			name: "Tomé",
			first: "En mis tiempos el dungeon tenía las mismas escaleras. Pero antes eran mejores.",
			second:
				"Cuarenta años, y ni una pared cambió de lugar. Lo que cambia cada día es quién te espera adentro.",
			third:
				"¿Correr, allá abajo? Con ese ruido te oyen de lejos. Caminá, que nadie te corre. Todavía.",
		},
		"neighbor-2": {
			name: "Ramona",
			first:
				"El cuero es como la masa: aguanta hasta que no aguanta más. Cada golpe que te frena, lo gasta.",
			second:
				"Los escudos también se rompen. Lo que puedas esquivar, esquivalo, y te va a durar más.",
			third:
				"¿Ese tajo en la manga es nuevo? A mí no me mires. Yo amaso pan, no remiendo armaduras.",
		},
		"neighbor-3": {
			name: "Pipa",
			first: "¡Yo también tengo un escudo! Es la tapa de la olla. No le digas a mi mamá.",
			second:
				"Si levantás el escudo justo, justo cuando te pegan, ¡pum!, el golpe les vuelve. Con la tapa no me sale.",
			third: "Si rodás, no te pegan nada. Yo practico contra ese banco, y por ahora voy ganando.",
		},
		"neighbor-4": {
			name: "Ulises",
			first: "¿Vos entrás ahí por gusto? Yo, para bajar al sótano, llevo dos lámparas.",
			second:
				"Dicen que ahí abajo todo le tiene miedo a algo. Los lobos, al fuego. Los esqueletos, a un buen martillo. Yo, a la escalera.",
			third:
				"En cada piso, lo más bravo espera al fondo, donde está la escalera. Yo, por las dudas, espero acá.",
		},
		"neighbor-5": {
			name: "Berta",
			first: "¡Qué cara, por favor! Dormí una noche entera y te levantás sin un rasguño.",
			second:
				"Antes de bajar, dormí. Entrar con la herida de ayer es hacerles la mitad del trabajo.",
			third:
				"¿No te queda ni para una poción? En el altar de la iglesia dejan algunas. Limpiate las botas antes.",
		},
		"neighbor-6": {
			name: "Flora",
			first:
				"Lo que aprendés allá abajo no es tuyo hasta que tu dios lo escribe. Rezá en tu casa, delante de su estatua.",
			second:
				"Si te caés antes de rezar, lo aprendido se pierde. La paciencia también, pero esa vuelve.",
			third: "En casa le dejo flores a Týr. Es de piedra, pero juraría que una vez sonrió.",
		},
		"neighbor-7": {
			name: "Celina",
			first: "Parate bien. Te estoy midiendo, no saludando.",
			second: "Hice armaduras treinta años. La tuya cuelga del hombro equivocado. No, del otro.",
			third:
				"Bruno la arregla antes de que se rompa, y después también. Antes sale menos. Medí las dos cosas.",
		},
		"neighbor-8": {
			name: "Anselmo",
			first: "Miralo a la luz. Ahora respirá. Así se mira un anillo.",
			second: "Cerré el taller. Las manos se me siguen despertando temprano. Les doy un té.",
			third: "Lo chiquito lleva tiempo. Por eso es chiquito.",
		},
		"adventurer-1": {
			name: "Ragnar",
			first: "Yo llegué al piso nueve. Bueno, al tres. Pero lo conté tres veces.",
			second:
				"¿Viste un esqueleto de otro color? Deja un cristal más grande. Algunos también pegan más fuerte. Eso me lo contaron tarde.",
			third:
				"No me caí: dejé la bolsa abajo a propósito. Lo malo es que cada día que pasa alguien le saca cristales.",
		},
		"adventurer-2": {
			name: "Ingrid",
			first:
				"Al final de cada piso hay un pasaje a la entrada. Cruzalo una vez y queda abierto para siempre.",
			second:
				"Yo dibujo mapas. Lo primero que marco es dónde está la escalera, y lo segundo, por dónde salir corriendo.",
			third:
				"Si no te vieron, acercate por la espalda y sin correr. A ese primer golpe no lo para ninguna armadura.",
		},
		"adventurer-3": {
			name: "Fermín",
			first:
				"Cada tres pisos hay un fuego. Te cura una herida y te arregla parte del equipo, una vez por viaje.",
			second:
				"¿Un guardia con escudo? Dale la vuelta, que tarda en girar. O pegale hasta que se le rompa.",
			third: "Volver con media bolsa es mejor que no volver. El orgullo no junta cristales.",
		},
		noa: {
			name: "Noa",
			first: "Firmaste. Bien. Esta vez, vos y yo, del mismo lado de la puerta.",
			second: "El adelanto ya lo gasté. En sopa. Debía muchas.",
			third: "Vos adelante y yo al lado. Bajar sin nadie ya lo probé, y no lo recomiendo.",
		},
		...guildmates.people,
	},
	gear: {
		condition: {
			whole: "Sin daños",
			worn: "Con desgaste",
			failing: "Por romperse",
			broken: "Rota",
		},
	},
	/** An amount with the marks the language writes in it. */
	amounts: { whole: "{$count}" },
	trade: {
		coins: "Monedas",
		crystals: "Cristales",
		leave: "Salir",
		free: "Gratis",
		sections: "Qué querés hacer",
		keepers: {
			guild: {
				name: "Evaristo",
				greeting: "Los cristales van a la balanza. Las botas embarradas, no.",
				sold: "Lo conté dos veces y las dos me dio lo mismo. Ahí tenés.",
				nothing: "La balanza marca cero. Traé un cristal y hablamos.",
				jobs: "Un trabajo por vez. Y se entrega acá, no por la ventana.",
				taken: "Ya anoté tu nombre. Con tinta.",
				paid: "Trabajo hecho y pagado. Me gusta cuando los números cierran.",
				gaveUp: "Tacho tu nombre. Es tinta, eh. Nunca se borra del todo.",
				bag: "Una bolsa. Entra más de lo que parece, y tengo los números para probarlo.",
			},
			smith: {
				name: "Bruno",
				greeting: "A ver qué me trajiste. No, no me cuentes cómo fue. Se nota.",
				repaired: "Listo. Tratá de que no te peguen justo ahí.",
				bought: "Te queda bien. A ver si esta vez vuelve en una sola pieza.",
				painted: "Quedó linda. A los esqueletos les da igual, pero a mí no.",
				reforged: "Nunca tuve escamas así en el yunque.",
				used: "Llevala. Tiene sus años, pero todavía cumple.",
				refused: "Mirá que la forja no se paga sola.",
				sold: "Esto lo puedo fundir. Tomá.",
			},
			shop: {
				name: "Nina",
				greeting: "¡Pasá, pasá! Si rompés algo, es tuyo. Si no lo rompés, también te lo vendo.",
				potion: "Tomala de un trago. Si la pensás, es peor.",
				mana: "Tiene gusto a tormenta. Te va a quedar la lengua azul hasta mañana. Te queda bien.",
				stamina: "Esta mañana tomé media. Limpié el local dos veces. Y el techo.",
				stone: "Cuando la uses, no te muevas hasta volver. Si te pegan, hay que empezar de nuevo.",
				refused: "Te guardo una. Bueno, no, pero mañana seguro hay.",
				bought: "¡Qué buena elección! Ese me venía mirando toda la semana.",
				sold: "Uh, ¿es de verdad? No, no me digas. Me lo quedo.",
			},
		},
		/** What whoever trades below ground says first. */
		below: {
			shop: "Acá abajo todo sale más caro. Bajarlo por la escalera no es gratis.",
			smith: "Acá abajo todo sale más caro. El carbón baja por la escalera, igual que vos.",
			guild: "Los cristales, vendelos acá mismo. Si te caés más abajo, se caen con vos.",
			sale: "Por lo tuyo pago lo mismo que en el pueblo. Tengo corazón. Chiquito.",
			sold: "Pesan. Bien por vos, mal por mi espalda.",
			names: { guild: "El Gremio", shop: "El puesto", smith: "La forja" },
		},
		/** Several things sold at once. */
		together: {
			pick: "Marcá lo que querés vender",
			sell: ".input {$count :number}\n.match $count\none {{Vender {$count} cosa por {$price}}}\n* {{Vender {$count} cosas por {$price}}}",
			ask: ".input {$count :number}\n.match $count\none {{¿Venderlo?}}\n* {{¿Vender estas {$count} cosas?}}",
			askNote: "{$list}. Todo por {$price} monedas. Lo que vendés no vuelve.",
			more: "y {$count} más",
			kept: "No se vende",
		},
		back: "Volver",
		sell: "Vender",
		askBuyNote: "{$name} por {$price} monedas. Va a tu bolsa.",
		askSell: "¿Venderlo?",
		askSellNote: "{$name} por {$price} monedas.",
		bags: {
			basic: "Bolsa básica",
			good: "Bolsa buena",
			fine: "Bolsa fina",
			master: "Bolsa maestra",
			note: "Entran {$slots} cosas y {$crystals} cristales. En la tuya entran {$now} cosas.",
			askNote: "{$name} por {$price} monedas. Todo lo que llevás pasa a ella.",
			largest: "No hay bolsa más grande que la tuya.",
		},
		tabs: {
			sell: "Vender cristales",
			jobs: "Trabajos",
			repair: "Arreglar",
			paint: "Pintura",
			reforge: "Reforjar",
			buy: "Comprar",
			sale: "Vender",
			belt: "Cinturón",
			bag: "Bolsa más grande",
		},
		offers: {
			sell: "Vender todos los cristales",
			sellNote: "El precio es siempre el mismo.",
			pouchNote: "El Gremio te pagaría {$coins} por ellos, y contarían para tu trabajo.",
			askPouch: "Todos por {$price} monedas. El Gremio te pagaría {$coins}.",
			all: "Arreglar todo",
			allNote: "Todo lo que llevás vuelve a estar sin daños.",
			repairNote: "Vuelve a estar sin daños.",
			usedSword: "Una espada usada",
			usedSwordIn: {
				left: "Una espada usada, mano izquierda",
				right: "Una espada usada, mano derecha",
			},
			usedArmor: "Una armadura usada",
			usedShield: "Un escudo usado",
			usedShieldIn: {
				left: "Un escudo usado, mano izquierda",
				right: "Un escudo usado, mano derecha",
			},
			usedNote: "Nadie baja sin equipo. Esto lo pone la casa.",
			paint: "Pintar la armadura",
			paintNote: "Solo cambia el color.",
			reforgeNote: "Toma la forma de cualquier otra arma y conserva todo lo demás.",
			askReforge: "¿Reforjarla?",
			askReforgeNote:
				"Se convierte en: {$name}, por {$price} monedas. La podés volver a cambiar cuando quieras.",
			reforge: "Reforjar",
			potion: "Poción",
			potionNote: "Cura una herida.",
			mana: "Poción de maná",
			manaNote: "Te devuelve la mitad del maná.",
			stamina: "Poción de aguante",
			staminaNote: "Te llena el aguante. Por {$seconds} segundos, nada de lo que hagas lo gasta.",
			stone: "Piedra de retorno",
			stoneNote: "Te lleva a la entrada del dungeon con todo lo que juntaste. Tarda unos segundos.",
			worn: "Lo llevás puesto.",
			inBag: "En tu bolsa.",
			found: "Alguien lo encontró en una bolsa perdida.",
			soldOut: "Por hoy no queda nada.",
			noneSmith: "No llevás armas, escudos ni armadura para vender.",
			noneShop: "No llevás anillos, amuletos ni pociones para vender.",
			freesPlace: "Llevás {$count}. Vender una deja libre su lugar en el cinturón.",
		},
		carried: "Llevás {$count}. Lugares libres: {$free} de {$places}.",
		compare: {
			swordNone: "Ahora no llevás espada.",
			armorNone: "Ahora no llevás armadura.",
			shieldNone: "Ahora no llevás escudo.",
		},
		reasons: {
			"no-coins": "No te alcanzan las monedas.",
			full: "No te entra ninguna más.",
			whole: "No le hace falta: no tiene daños.",
			owned: "Es lo que ya llevás puesto.",
			nothing: "No tenés nada para esto.",
			hand: "Elegí una mano.",
			mythic: "No hay otra igual en el mundo ni monedas que la valgan.",
			busy: "Ya tenés un trabajo.",
			unfinished: "Todavía no está terminado.",
			standing: "Solo para quien tiene buen nombre en el pueblo.",
		},
		jobs: {
			none: "Hoy no quedan trabajos. El tablero cambia todos los días.",
			handIn: "Está terminado. Se entrega acá mismo.",
			giveUp: "Dejar el trabajo",
			giveUpNote: "El Gremio se va a fiar menos de vos, pero pasarse del último día es peor.",
			ask: "¿Tomar este trabajo?",
			askNote:
				"{$name}, por {$pay} monedas. {$due} Si no llegás, el Gremio se va a fiar menos de vos.",
			take: "Tomarlo",
			askGiveUp: "¿Dejar el trabajo?",
			askGiveUpNote:
				"El Gremio se va a fiar menos de vos, y hoy el tablero no lo vuelve a ofrecer.",
			drop: "Dejarlo",
			keep: "Seguir con él",
		},
		askNew: "¿Comprar?",
		confirm: "Comprar",
		cancel: "Mejor no",
	},
	/** The moment the glow that gathers loot joins the character. */
	glow: {
		title: "Una lucecita dorada",
		joins: "Se te acerca, da una vuelta alrededor tuyo y se queda.",
		gathers:
			"Junta los cristales, las gemas y las partes que caen, así podés seguir peleando. El equipo lo levantás vos.",
		full: "Si algo no entra en tu bolsa, parpadea en rojo y lo deja ahí.",
		go: "Seguir juntos",
	},
	/** How a playthrough begins: the gift of a god, and then the Guild. */
	beginning: {
		altar: {
			beheld:
				"Un altar sin nombre. Las velas son de todos. Las pociones, de quien no tiene ninguna ni con qué pagarla.",
			alms: ".input {$count :number}\n.match $count\none {{Alguien dejó una poción. Es para quien no tiene ninguna ni con qué pagarla. Hoy te toca.}}\n* {{Alguien dejó {$count} pociones. Son para quien no tiene ninguna ni con qué pagarla. Hoy te toca.}}",
		},
		gate: "Nadie baja sin estar en el registro. El Gremio es la casa de acá al lado, a la derecha.",
		/** What each god says with the gift, and how they send a new character to the Guild. */
		gods: {
			tyr: {
				gives: "Una promesa se sostiene con las dos manos. Yo tengo una sola, así que tomá.",
				sends:
					"Primero, el registro. Que tu nombre quede escrito en ese mostrador: eso también es dar tu palabra.",
			},
			neith: {
				gives: "Lo preparé mientras te esperaba. No hace ruido.",
				sends: "Registrate en el mostrador. Sin apuro, pero sin desvíos.",
			},
			kagutsuchi: {
				gives: "¡Tomá, todavía está caliente! Y ahora llevás una chispa mía adentro.",
				sends: "Andá a registrarte en el mostrador. Y no toques los papeles, ¿eh? Son de papel.",
			},
			athena: {
				gives: "Lo elegí pensando en vos. Pensar antes también es pelear.",
				sends: "Registrate en el mostrador antes que nada. Quien baja sin plan, no sube.",
			},
			thor: {
				gives: "¡JA! ¡Agarrá fuerte! Pesa, sí. ¡Para eso está!",
				sends: "¡Ahora al mostrador! Te registrás, ¡y después a romper cosas!",
			},
			hermes: {
				gives: "Liviano, rápido y... digamos que era de alguien.",
				sends: "Pasá por el mostrador y registrate. Ya les avisé que venías. Bueno, casi.",
			},
			pollux: {
				gives: "Esto es para tus manos. El resto ya lo traés.",
				sends:
					"Andá al mostrador y registrate. Decí tu nombre con la frente alta, como antes de una pelea.",
			},
			skadi: {
				gives: "Viene de mi montaña. Está frío. Te vas a acostumbrar.",
				sends: "Andá al mostrador. Registrate. Después, abajo.",
			},
			illapa: {
				gives: "Una honda, y el trueno que la acompaña. Hacela girar antes de soltar.",
				sends: "Registrate en el mostrador antes de que llueva. Y va a llover.",
			},
			hecate: {
				gives: "Tres caminos, y ninguno es el correcto. Por eso te doy los tres.",
				sends: "Un camino va al mostrador. Registrate. Los otros dos son míos.",
			},
			shu: {
				gives:
					"Un aro que anda por el aire y vuelve, y una ráfaga, para que ellos no vuelvan. Respirá antes de usarlos.",
				sends: "Primero, el mostrador. Registrate. Después bajá despacio: ahí también hay aire.",
			},
			pachamama: {
				gives:
					"Llevate un cetro, un buen escudo y una piedra mía. Con eso y paciencia, todo crece.",
				sends:
					"Andá a registrarte en el mostrador. Yo voy a estar abajo de tus pies todo el camino.",
			},
			amaterasu: {
				gives:
					"Un aro dorado, que se va y vuelve como yo, y un rayo de mi luz. Adonde vas, nadie vio nunca el amanecer.",
				sends: "Registrate en el mostrador, por favor. El día es largo, y recién empieza.",
			},
			morrigan: {
				gives: "Una espada y una gota de veneno. Ya vi lo que hacés con ellas.",
				sends: "Andá al mostrador y registrate. Esta mañana vi tu nombre escrito ahí.",
			},
			hades: {
				gives: "Un tridente, una calavera y alguien que te acompañe. Tratalo bien: es un préstamo.",
				sends:
					"Tu nombre tiene que estar en el libro de ese mostrador. En el mío, no. El mío puede esperar.",
			},
			ogun: {
				gives: "Hierro para tus brazos, y un clavo para quien se quede lejos. Los forjé yo.",
				sends: "Andá al mostrador y registrate. El camino ya te lo abrí.",
			},
			cernunnos: {
				gives: "Un cuerno, y un cetro de una rama que se cayó sola. Soplá, y fijate quién viene.",
				sends: "Andá al mostrador y registrate. El lobo puede esperar afuera. Él dice que no.",
			},
			odin: {
				gives:
					"Una lanza, y una piedra con una palabra. Lo que dice, lo va a saber el próximo que la pise.",
				sends:
					"Andá al mostrador y escribí tu nombre. Despacio. Los nombres son las runas más viejas.",
			},
			loki: {
				gives:
					"Una daga, que es de verdad, y una máscara, que es más de verdad. El tercer regalo está atrás tuyo. ¿No? Lástima.",
				sends: "Andá al mostrador y registrate. Con tu nombre, aunque sea por esta vez.",
			},
			hephaestus: {
				gives:
					"Un martillo. El mango es de fresno, la cabeza es mía. Si se rompe, traémelo. No se va a romper.",
				sends: "Registrate en el mostrador. Y mirá la bisagra de la puerta. Así se hace.",
			},
			poseidon: {
				gives: "Un tridente. Tiene tres puntas, porque una nunca me alcanzó. El mar va incluido.",
				sends: "Andá al mostrador y registrate. Queda lejos del mar. Acá todo queda lejos del mar.",
			},
		},
		gift: {
			title: "El regalo de {$god}",
			right: "En tu mano derecha.",
			left: "En tu mano izquierda.",
			both: "En tus dos manos.",
			bag: "En tu bolsa.",
			chest: "En el cofre de tu casa: la bolsa está llena.",
			spell: "Ya sabés lanzarlo.",
			go: "Entendido",
			thanks: "Dar las gracias",
		},
		welcome: {
			writes: "¿Tu nombre? Bien. Con tinta, así que ya estás en el registro. Esto te corresponde.",
			bag: "Entran {$count} cosas.",
			potions:
				".input {$count :number}\n.match $count\none {{{$count} poción}}\n* {{{$count} pociones}}",
			belt: "Ya en tu cinturón.",
			job: "Tu primer trabajo, ya aceptado. Se entrega acá, en este mostrador.",
			key: "La llave de tu casa",
			home: "Cruzando la plaza, hacia el sur. Ahí dormís, rezás y guardás tus cosas.",
			leave: "Listo",
		},
		/** The same welcome, for whoever begins at the entrance of the dungeon. */
		below: {
			writes: "Ya estás en el registro del Gremio.",
			job: "Cristales y trabajo, al Gremio.",
			home: "Al sur de la plaza. Ahí dormís y rezás.",
		},
		/** What a new character reads before anything else. */
		arrival: {
			title: "Tu primer día",
			guild: {
				name: "Registrate en el Gremio",
				about: "Ya estás ahí: usá el mostrador. Sin eso, nadie baja.",
			},
			dungeon: {
				name: "Bajá al dungeon",
				about: "Es acá al lado. Juntá cristales y volvé a venderlos.",
			},
			rest: {
				name: "Descansá en tu casa",
				about: "Dormí en tu cama y rezá para que tu dios escriba lo que aprendiste.",
			},
			go: "Entendido",
		},
		/** What a new character has to do next. */
		errands: {
			guild: "Registrate en el mostrador del Gremio",
			dungeon: "Bajá al dungeon",
			home: "Volvé a tu casa y rezá",
		},
		next: "Lo próximo: {$errand}.",
	},
	/** The screen where the god of a playthrough is chosen. */
	fighting: {
		last: "Dios anterior",
		next: "Dios siguiente",
		magic: "Rama de magia",
		choose: "Elegir",
		chance: "Que elija el azar",
		leave: "Salir",
		sure: "¿Elegir a {$god}?",
		keep: "No",
		confirm: "Sí",
		start: "Comienzo",
		levels: { easy: "Fácil", normal: "Normal", hard: "Difícil" },
	},

	/** The gods. What each blessing says is what it does in a fight today. */
	gods: {
		tyr: {
			name: "Týr",
			who: "El dios de la guerra y de las promesas. Dio la mano derecha por cumplir una.",
			blessing: "Un bloqueo justo a tiempo devuelve más daño.",
		},
		neith: {
			name: "Neith",
			who: "La diosa de la caza y del telar. Sabe esperar.",
			blessing: "Pegás más fuerte a un enemigo que no te vio, y más todavía con destreza.",
		},
		kagutsuchi: {
			name: "Kagutsuchi",
			who: "El dios del fuego. Nació ardiendo.",
			blessing:
				"Empezás con Bola de fuego, y tu ataque cargado prende fuego a los enemigos. El fuego pasa a los que están cerca, y con magia quema más.",
		},
		athena: {
			name: "Atenea",
			who: "La diosa de la guerra pensada. Gana antes de pelear.",
			blessing:
				"Si te plantás sin caminar ni rodar, tu armadura frena más y bloquear te cuesta menos aguante.",
		},
		thor: {
			name: "Thor",
			who: "El dios del trueno. Donde pega el martillo, suena la tormenta.",
			blessing:
				"Tus golpes pesados aturden: los cargados, los de un arma grande lenta y el último de cada combo.",
		},
		hermes: {
			name: "Hermes",
			who: "El dios de los caminos, los mensajes y los ladrones. Nunca está quieto.",
			blessing:
				"Si rodás a través de un ataque, tu próximo golpe es más fuerte. Tenés que darlo enseguida.",
		},
		pollux: {
			name: "Pólux",
			who: "El dios de los puños. Comparte la vida eterna con su hermano Cástor, día por medio.",
			blessing: "Desde el tercer golpe seguido, cada golpe te devuelve aguante.",
		},
		skadi: {
			name: "Skadi",
			who: "La diosa del invierno. Vive sola en la montaña, y le gusta.",
			blessing:
				"Empezás con Esquirla. Tu hielo frena a los enemigos, y pegás más fuerte a los que van lentos.",
		},
		illapa: {
			name: "Illapa",
			who: "El dios del rayo y de la lluvia. Su honda parte el cielo.",
			blessing:
				"Empezás con Eco. Tus ecos y tus rayos saltan a los enemigos que estén cerca del primero.",
		},
		hecate: {
			name: "Hécate",
			who: "La diosa de la magia y de los cruces de caminos. Tiene tres caras y las llaves de todo.",
			blessing:
				"Empezás con un báculo y dos hechizos. Un hechizo distinto del anterior pega más fuerte y cuesta menos maná.",
		},
		shu: {
			name: "Shu",
			who: "El dios del aire. Sostiene el cielo para que todos tengan lugar para respirar.",
			blessing:
				"Empezás con Ráfaga. Un enemigo que empujás contra una pared o un pilar queda aturdido.",
		},
		pachamama: {
			name: "Pachamama",
			who: "La tierra misma. Da de comer a quien camina sobre ella y sostiene las montañas.",
			blessing: "Empezás con Roca. Bloquear un golpe hace más fuerte tu próximo hechizo de tierra.",
		},
		amaterasu: {
			name: "Amaterasu",
			who: "La diosa del sol. Una vez se escondió en una cueva, y sabe lo que es un mundo sin luz.",
			blessing: "Empezás con Rayo de luz. Vencer a un enemigo con luz te devuelve aguante y maná.",
		},
		morrigan: {
			name: "Morrigan",
			who: "La diosa de la batalla y del destino. Sus cuervos llegan antes que la pelea.",
			blessing: "Empezás con Dardo venenoso. Los enemigos envenenados reciben más daño tuyo.",
		},
		hades: {
			name: "Hades",
			who: "El dios de los que ya no están. Tiene la casa en orden y nunca se olvida de un nombre.",
			blessing:
				"Empezás con Esqueleto guerrero. Cada enemigo que cae cerca de tus aliados los cura.",
		},
		ogun: {
			name: "Ogún",
			who: "El dios del hierro, de la fragua y de quienes trabajan con las manos. Abre los caminos.",
			blessing:
				"Empezás con una espada pesada. Cada enemigo después del primero que alcanza un mismo golpe lo hace más fuerte.",
		},
		cernunnos: {
			name: "Cernunnos",
			who: "El dios del bosque y de todo lo que corre en él. Lleva cuernos de ciervo, y habla solo después de escuchar.",
			blessing:
				"Empezás con Lobo. Un enemigo que está peleando con uno de tus animales recibe más daño tuyo.",
		},
		odin: {
			name: "Odín",
			who: "El dios de las runas y de quienes quieren saber. Dio un ojo por un trago de sabiduría, y dice que le salió barato.",
			blessing:
				"Empezás con Runa explosiva. Un enemigo al que alcanzó una runa tuya recibe más daño de tu próximo golpe.",
		},
		loki: {
			name: "Loki",
			who: "El dios de los engaños, y de quienes prefieren que no los encuentren. Jura que todo lo que cuentan de él es mentira.",
			blessing:
				"Empezás con Señuelo. Tus golpes son más fuertes contra un enemigo que está ocupado con alguien más, o que te perdió de vista.",
		},
		hephaestus: {
			name: "Hefesto",
			who: "El dios de la fragua. Renguea, rezonga, y nunca firmó un mal trabajo.",
			blessing:
				"Empezás con Filo encantado. Con él tu arma no se gasta, y vencer enemigos la repara.",
		},
		poseidon: {
			name: "Poseidón",
			who: "El dios del mar y de quienes no se quedan quietos. Se enoja rápido, y se le pasa igual de rápido. Como las olas.",
			blessing:
				"Empezás con Chorro de agua. Golpear a un enemigo mojado te devuelve un poco de maná, cada tanto.",
		},
		back: "Volver",
	},
	/** What the Guild's jobs ask for. */
	jobs: {
		hunt: "Cazar {$count} {$name}",
		crystals:
			".input {$count :number}\n.match $count\none {{Traer {$count} cristal}}\n* {{Traer {$count} cristales}}",
		depth: "Llegar al piso {$floor}",
		due: "El último día para entregarlo es el {$day}.",
		dueToday: "Hoy es el último día para entregarlo.",
		done: "Hecho",
		count: "Llevás {$done} de {$count}.",
		floor: "Por ahora llegaste al piso {$floor}.",
		/** The job as the pause shows it, away from the Guild. */
		page: {
			open: "Trabajos",
			title: "Trabajos y pedidos",
			guild: "Del Gremio",
			none: "No tenés ninguno. El tablón del Gremio cambia todos los días.",
			stranger: "Para tomar trabajos, primero anotate en el Gremio.",
			outbreak: "Es por el brote del piso {$floor}.",
			king: "Es para recuperar el piso {$floor}.",
			left: ".input {$count :number}\n.match $count\none {{Queda {$count} día.}}\n* {{Quedan {$count} días.}}",
			handIn: "Ya está: cobralo en el mostrador del Gremio.",
		},
	},
	/** What the town thinks of the character, always in words. */
	standing: {
		label: "Reputación",
		bad: "Nadie se fía de vos",
		neutral: "Apenas te conocen",
		good: "Tenés buen nombre",
		excellent: "El pueblo te admira",
		prices: {
			bad: "Más caro: nadie se fía de vos",
			good: "Más barato: tenés buen nombre",
			excellent: "Al mejor precio: el pueblo te admira",
		},
	},
	/** The controls, each taught in a line when it is first needed. */
	lessons: {
		walk: "Caminar",
		attack: "Atacar",
		block: "Mantené para cubrirte",
		dodge: "Rodar",
		item: "Tomar una poción",
		swap: "Cambiar lo del cinturón",
		pick: "Levantá lo que te sirva. Lo que dejes te espera hasta que salgas del dungeon.",
	},
	controls: {
		title: "Controles",
		move: "Moverte",
		attack: "Mano derecha (mantené para cargar)",
		block: "Mano izquierda",
		dodge: "Esquivar o usar",
		run: "Correr",
		item: "Usar lo del cinturón",
		swap: "Cambiar lo del cinturón",
		map: "Mapa del piso",
		pause: "Pausa",
		stick: "Stick izquierdo",
	},
	map: {
		open: "Mapa",
		title: "Mapa del piso {$floor}",
		explored:
			".input {$count :number}\n.match $count\none {{{$count} sala explorada}}\n* {{{$count} salas exploradas}}",
		here: "Vos",
		seen: "Sin explorar",
		bag: "Tu bolsa",
		sanctuary: "Santuario",
		chest: "Cofre",
		guardian: "Monstruo poderoso",
		request: "Te lo pidieron",
		stairsDown: "Bajada",
		stairsUp: "Subida",
		campfire: "Fogata",
		passage: "Pasaje",
		back: "Seguir jugando",
	},
	menu: {
		title: "Pausa",
		resume: "Seguir jugando",
		save: "Guardar partida",
		saved: {
			done: "Partida guardada.",
			fight: "Terminá la pelea.",
			busy: "Esperá un momento.",
			failed: "El navegador no dejó.",
		},
		leave: "Volver al título",
		leaveTitle: "¿Dejar este viaje?",
		leaveNote:
			"Todavía no guardaste en este viaje. Si te vas ahora, vas a perder lo que encontraste y aprendiste.",
		leaveSaved:
			"Vas a volver a la última vez que guardaste en este viaje. Lo que vino después se pierde.",
		day: "Día",
		deepest: "Piso máximo",
		crystals: "Cristales",
		god: "Dios",
		noGod: "Todavía ninguno",
		job: "Trabajo",
		noJob: "Ninguno",
		jobDue: "{$name} ({$progress}), hasta el día {$day}",
	},
	attributes: {
		title: "Atributos",
		strength: "Fuerza",
		endurance: "Resistencia",
		dexterity: "Destreza",
		agility: "Agilidad",
		magic: "Magia",
		pending: "algo nuevo para escribir en la estatua",
	},
	create: {
		/** How a new game begins. */
		ways: {
			create: "Crear un personaje",
			createAbout: "Elegís cómo es.",
			quick: "Partida rápida",
			quickAbout: "Al azar y directo al dungeon.",
		},
		title: "Creá tu personaje",
		note: "Es quien sos toda la partida.",
		begin: "Empezar",
		random: "Al azar",
		previous: "El anterior",
		parts: "Partes del aspecto",
		open: "Abrir",
		leave: "Salir",
		choose: "Elegir",
		list: "Volver a la lista",
		turn: "Girar al personaje",
		sides: {
			down: "De frente",
			right: "Lado derecho",
			up: "De espaldas",
			left: "Lado izquierdo",
		},
	},
	look: {
		hair: "Peinado",
		hairColor: "Color de pelo",
		skin: "Color de piel",
		eyes: "Ojos",
		cloth: "Color de ropa",
		paint: "Color",
		face: "Cara",
		beard: "Barba",
		details: "Detalles",
		mark: "En la cara",
		earrings: "Aros",
		pointedEars: "Orejas en punta",
		streak: "Mechón blanco",
		noStreak: "Mechón blanco, en pelo más oscuro",
		hairstyles: {
			tousled: "Despeinado",
			cropped: "Rapado",
			curly: "Rulos",
			long: "Largo",
			ponytail: "Cola",
			bald: "Sin pelo",
			buzz: "Al ras",
			mohawk: "Cresta",
			undercut: "Jopo al costado",
			parted: "Raya al costado",
			swept: "Hacia atrás",
			afro: "Afro",
			puffs: "Dos pompones",
			bun: "Rodete",
			bob: "Carré con flequillo",
			cornrows: "Trenzas cosidas",
			locs: "Rastas",
			braids: "Dos trenzas",
			ringlets: "Rulos largos",
		},

		hairColors: {
			black: "Negro",
			"dark-brown": "Castaño oscuro",
			chestnut: "Caoba",
			brown: "Castaño",
			"light-brown": "Castaño claro",
			red: "Pelirrojo",
			copper: "Cobrizo",
			blond: "Rubio",
			ash: "Rubio ceniza",
			platinum: "Platinado",
			salt: "Entrecano",
			gray: "Canoso",
			white: "Blanco",
			crimson: "Carmesí",
			pink: "Rosa",
			violet: "Violeta",
			blue: "Azul",
			teal: "Turquesa",
			green: "Verde",
		},

		skins: {
			pale: "Pálida",
			rosy: "Rosada",
			ivory: "Marfil",
			light: "Clara",
			peach: "Durazno",
			golden: "Dorada",
			tan: "Trigueña",
			olive: "Oliva",
			copper: "Cobriza",
			bronze: "Bronce",
			brown: "Morena",
			umber: "Tierra",
			mahogany: "Caoba",
			dark: "Oscura",
			cocoa: "Cacao",
			ebony: "Ébano",
		},

		eyeColors: {
			brown: "Marrones",
			hazel: "Avellana",
			green: "Verdes",
			blue: "Azules",
			gray: "Grises",
			black: "Negros",
			amber: "Ámbar",
			violet: "Violetas",
			crimson: "Rojos",
		},

		faces: {
			classic: "Clásica",
			big: "Ojos grandes",
			calm: "Serena",
			almond: "Ojos rasgados",
			dots: "Ojos de punto",
			fierce: "Decidida",
			brows: "Cejas gruesas",
			closed: "Ojos cerrados",
			smile: "Sonrisa",
			serious: "Seria",
			square: "Mandíbula ancha",
		},
		beards: {
			none: "Ninguna",
			stubble: "De días",
			moustache: "Bigote",
			goatee: "Candado",
			beard: "Corta",
			"long-beard": "Larga",
		},
		marks: {
			none: "Nada",
			blush: "Rubor",
			lips: "Labios pintados",
			"scar-eye": "Cicatriz en el ojo",
			glasses: "Anteojos",
			patch: "Parche",
		},
		dyes: {
			"scarlet-gold": "Escarlata y dorado",
			"green-silver": "Verde y plata",
			"blue-bronze": "Azul y bronce",
			"yellow-black": "Amarillo y negro",
			blue: "Azul",
			green: "Verde",
			red: "Rojo",
			purple: "Violeta",
			cream: "Crema",
			black: "Negro",
			gray: "Gris",
			white: "Blanco",
			brown: "Marrón",
			orange: "Naranja",
			yellow: "Amarillo",
			sky: "Celeste",
			pink: "Rosa",
		},
	},
} as const;
