/**
 * The words of the requests of the town in Rioplatense Spanish: what is asked, what is left to do, the
 * notices, the journal, and the things and people a request is about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import people from "./people/es";

export default {
	people,
	strangers: { teo: "Teo", elvira: "Elvira", rufo: "Rufo" },
	things: {
		cane: "el bastón",
		bread: "el pan",
		toy: "el caballero de madera",
		lamp: "la lámpara",
		boots: "las botas",
		flower: "la flor",
		map: "el mapa",
		book: "el cuaderno",
		pot: "la olla",
		letter: "la carta",
		parcel: "el paquete",
		gloves: "los guantes",
		kite: "el barrilete",
		button: "el botón",
		shovel: "la pala",
		hammer: "el martillo",
		lamb: "el corderito",
		stone: "la piedra",
		mask: "la máscara",
		bird: "el pájaro de bronce",
	},
	/** What there is to do, in one line. */
	goals: {
		foe: "Ganale a {$name}, {$species}, en el piso {$floor}",
		bring: "Traé {$count} de estas cosas: {$part}. Hay en el piso {$floor}",
		find: "Encontrá {$thing} en el piso {$floor}",
		meet: "Encontrá a {$who} en el piso {$floor}",
		deliver: "Llevá {$thing} a {$who}, en el piso {$floor}",
	},
	/** What is left once it is done. */
	due: "Listo: andá a contarle a {$from}",
	parts: "Tenés {$have} de {$count}",
	pay: "Paga: {$pay} monedas",
	menu: {
		accept: "Sí, me ocupo",
		decline: "Ahora no",
		full: "Ya tenés {$count} pedidos por hacer. Terminá uno, o dejá alguno.",
		go: "Estoy en eso",
		drop: "No voy a poder",
	},
	met: { close: "Cerrar", note: "{$from} va a querer saberlo." },
	journal: {
		title: "Pedidos",
		none: "Nadie te está esperando. Una señal sobre la cabeza muestra quién necesita algo.",
		from: "Te lo pidió {$from}",
	},
	notices: {
		found: "Tenés {$thing}. {$from} se va a alegrar.",
		beaten: "{$name} cayó. {$from} va a querer saberlo.",
		met: "{$who} está bien. {$from} va a querer saberlo.",
		delivered: "{$who} ya tiene {$thing}. {$from} va a querer saberlo.",
		paid: "{$from} te paga {$pay} monedas",
	},
};
