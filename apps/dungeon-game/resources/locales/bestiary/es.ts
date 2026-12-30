/**
 * The bestiary in Rioplatense Spanish: what it tells of each kind of foe as more is known of it, and of the
 * ones with a name, waiting or beaten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import talk from "./talk/es";

export default {
	talk,
	title: "Bestiario",
	count: "{$count} de {$all}",
	parts: "Partes del bestiario",
	kinds: "Criaturas",
	named: "Con nombre",
	/** The heads of the list, besides the names of the places. */
	groups: {
		unknown: "???",
		dragons: "Dragones",
		elementals: "Elementales",
		slimes: "Limos",
		undead: "Muertos vivientes",
		ghosts: "Fantasmas",
		golems: "Gólems",
		goblins: "Goblins",
		orcs: "Orcos",
		alone: "Andan por su cuenta",
	},
	unknown: "???",
	unknownNote: "Todavía no te cruzaste con esta criatura.",
	back: "Volver",
	open: "Ver en el bestiario",
	/** Floors one by one or in a row, inside a sentence. */
	floors: {
		one: "el piso {$list}",
		many: "los pisos {$list}",
		span: "{$from} a {$to}",
		and: "{$first} y {$last}",
	},
	/** What a screen reader hears of the frame of a kind in the list. */
	spots: {
		all: "Conocés sus puntos débiles.",
		some: "Conocés sus puntos débiles en algunos pisos.",
	},
	page: {
		met: "Apareció en {$floors}.",
		metSome: "Ya te cruzaste con esta criatura.",
		/** How it lives, once one has fallen. */
		eats: "Caza {$food}.",
		sleeps: "A veces duerme.",
		idles: "A veces descansa, con la luz apagada.",
		wakeful: "Nunca duerme.",
		found: "Buscá en {$floors}.",
		roams: "No tiene un piso propio.",
		lost: "Todavía no llegaste a ningún piso donde buscar.",
		told: "Te hablaron de esta criatura, pero todavía no te la cruzaste.",
		nothing: "No se sabe nada más.",
		/** What an adventurer told and the character has not seen: a floor, and whose word it is. */
		saidFloor: "Según {$name}, está en el piso {$floor}.",
		said: "según {$name}",
		/** What a neighbor told, before and after a fight found it wrong, with what it says struck out. */
		rumor: "Rumor de {$name}: {$claim}",
		wrong: "{$name} se equivocaba:",
		claims: {
			floor: "está en el piso {$floor}",
			weak: "no soporta {$type}",
			resists: "resiste {$type}",
			immune: "ni siente {$type}",
		},
		/** The types of damage inside a rumor. */
		types: {
			slash: "el corte",
			pierce: "la punción",
			blunt: "el golpe",
			fire: "el fuego",
			ice: "el hielo",
			lightning: "el rayo",
			wind: "el viento",
			earth: "la tierra",
			light: "la luz",
			darkness: "la oscuridad",
			water: "el agua",
			energy: "la energía",
		},
		beaten: "Victorias: {$count}",
		/** Where everybody knows how to hit it harder, and how many fell on the way there. */
		spots: "Conocés sus puntos débiles entre los pisos {$from} y {$to}.",
		spotsAll: "Conocés sus puntos débiles en todos los pisos.",
		spotsSoon: "Puntos débiles, pisos {$from} a {$to}: {$count} de {$all}.",
		weak: "Debilidad: {$type}",
		resists: "Resistencia: {$type}",
		immune: "Inmunidad: {$type}",
		champions: "solo los campeones",
		from: "desde el piso {$floor}",
		next: ".input {$count :number}\n.match $count\none {{Vencé a {$count} más para saber otra cosa.}}\n* {{Vencé a {$count} más para saber otra cosa.}}",
		deeper: "Más abajo puede resistir algo más.",
		whole: "Ya sabés todo lo que hay para saber.",
	},
	notices: {
		told: "Hay algo nuevo en el bestiario.",
		spots:
			".input {$gender :string}\n.match $gender\nf {{Ya conocés los puntos débiles de la {$one}: entre los pisos {$from} y {$to} le hacés más daño.}}\n* {{Ya conocés los puntos débiles del {$one}: entre los pisos {$from} y {$to} le hacés más daño.}}",
		right:
			".input {$gender :string}\n.match $gender\nf {{{$name} tenía razón: la {$one} {$claim}.}}\n* {{{$name} tenía razón: el {$one} {$claim}.}}",
		wrong:
			".input {$gender :string}\n.match $gender\nf {{{$name} se equivocaba: eso de que la {$one} {$claim} no es cierto.}}\n* {{{$name} se equivocaba: eso de que el {$one} {$claim} no es cierto.}}",
	},
	names: {
		waiting: "Te esperan",
		fallen: "Cayeron",
		noneWaiting: "Nadie con nombre te está esperando.",
		noneFallen: "Todavía no venciste a nadie con nombre.",
		about: "{$species}, piso {$floor}",
		wins: ".input {$count :number}\n.match $count\n0 {{Nunca te venció.}}\n1 {{Te venció una vez.}}\n* {{Te venció {$count} veces.}}",
		day: "Cayó el día {$day}.",
		asks: "Te lo pidió {$from}.",
		today: "Solo está hoy.",
		tomorrow: "Viene el día {$day}, por un solo día.",
	},
};
