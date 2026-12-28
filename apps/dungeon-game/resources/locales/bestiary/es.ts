/**
 * The bestiary in Rioplatense Spanish: what it tells of each kind of foe as more is known of it, and of the
 * ones with a name, waiting or beaten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	title: "Bestiario",
	count: "{$count} de {$all}",
	parts: "Partes del bestiario",
	kinds: "Criaturas",
	named: "Con nombre",
	/** The heads of the list, besides the names of the places. */
	groups: { unknown: "???", alone: "Andan por su cuenta" },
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
	page: {
		met: "Apareció en {$floors}.",
		metSome: "Ya te cruzaste con esta criatura.",
		found: "Buscá en {$floors}.",
		roams: "No tiene un piso propio.",
		lost: "Todavía no llegaste a ningún piso donde buscar.",
		told: "Te hablaron de esta criatura, pero todavía no te la cruzaste.",
		beaten: "Victorias: {$count}",
		weak: "Debilidad: {$type}",
		resists: "Resistencia: {$type}",
		immune: "Inmunidad: {$type}",
		champions: "solo los campeones",
		from: "desde el piso {$floor}",
		next: ".input {$count :number}\n.match $count\none {{Vencé a {$count} más para saber otra cosa.}}\n* {{Vencé a {$count} más para saber otra cosa.}}",
		deeper: "Más abajo puede resistir algo más.",
		whole: "Ya sabés todo lo que hay para saber.",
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
