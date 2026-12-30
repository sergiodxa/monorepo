/**
 * The texts of the screens of the dungeon in Rioplatense Spanish, with the same keys as the English
 * bundle. None of them gives the character a gender.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	notices: {
		guarded: "Ocupa todo el paso. La escalera está atrás.",
		horde: "Una horda está saliendo del suelo.",
		hordeGone: "La horda se terminó.",
		answered: "Todo tiembla. Un monstruo poderoso apareció en el piso.",
		risen: "El cuerpo se levanta, y no piensa soltar lo que llevaba.",
	},
	/** What the character feels on coming to a floor with something nobody told them of: that it is there, never where. */
	forebodings: {
		king: "Nadie hace ruido, como si todos esperaran una orden.",
		wanderer: "Las paredes tienen marcas frescas, de algo demasiado grande para estas salas.",
		outbreak: "De todos lados llega el mismo olor.",
		sanctuary: "El aire tiembla, y no hay viento.",
		animal: "Se oye un animal chico que respira rápido, asustado.",
		horde: "Algo rasca debajo del piso. Suena como muchas manos.",
	},
	/** The name over the bar of what is left of a horde. */
	horde: "Horda",
	/** What a champion has on top of its species, over its head when it notices the character. */
	traits: {
		burst: "Estallido",
		ward: "Amparo",
		embers: "Brasas",
		call: "Llamado",
		frenzy: "Frenesí",
		thirst: "Sed",
		mirror: "Espejo",
		shadow: "Sombra",
	},
	run: {
		title: "¿Cómo querés jugar?",
		life: "Si te caés",
		dungeon: "Dungeon",
		any: "Uno nuevo",
		last: "El último ({$number})",
		number: "Por número",
		field: "Número",
		missing: "Escribí el número del dungeon, o elegí uno nuevo.",
		begin: "Empezar",
		confirm: "Una sola vida",
	},
	over: {
		title: "Fin",
		dungeon: "Dungeon número {$number}",
		leave: "Volver al título",
	},
	talk: {
		you: "Vos",
		next: "Seguir",
		done: "Seguir camino",
		fight: "Levantar la guardia",
		walk: "Irte por ahora",
	},
	reading: {
		grave: "Una tumba",
		door: "La puerta del Abismo",
		close: "Seguir",
	},
	trips: {
		title: "A casa, o más abajo",
		note: "Conozco el camino a las ciudades donde ya estuviste. Se paga antes de salir.",
		home: "A casa",
		city: "La ciudad del piso {$floor}",
		none: "Todavía no estuviste en ninguna ciudad más abajo.",
		refused: "Con esas monedas no llegás.",
		stay: "Quedarte acá",
	},
	offering: {
		note: "Con una ofrenda, la bendición de {$god} es más fuerte hasta que vuelvas a casa.",
		price: "Dejar {$price} monedas",
		refused: "No tenés {$price} monedas.",
		pray: "Rezar",
		leave: "Seguir camino",
	},
	journal: {
		title: "Diario",
		open: "Diario",
		ahead: "El camino hacia abajo",
		floors: "Pisos {$from} a {$to}",
		found: "Quien llegó antes",
		told: "Los secretos de Evaristo",
		count: "{$count} de {$all}",
		empty: "Todavía nada. La gente habla, y en algunas paredes hay cosas escritas.",
		floor: "Piso {$floor}",
		town: "La ciudad",
		truth: "Secreto {$number}",
		dungeon: "Dungeon número {$number}",
		oneLife: "Una sola vida",
		back: "Volver",
	},
};
