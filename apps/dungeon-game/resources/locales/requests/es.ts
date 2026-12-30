/**
 * The words of the requests of the town in Rioplatense Spanish: what is asked, what is left to do, the
 * notices, the journal, and the things and people a request is about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import escorts from "./escorts/es";
import people from "./people/es";

export default {
	escorts,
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
		foe: "Ganale a {$name} en el piso {$floor}. Su especie: {$species}",
		bring:
			"Ganales a {$count} {$species} y guardá lo que dejan: {$part}. Viven en el piso {$floor}",
		find: "Encontrá {$thing} en el piso {$floor}",
		meet: "Encontrá a {$who} en el piso {$floor}",
		deliver: "Llevá {$thing} a {$who}, en el piso {$floor}",
		escort: "Llevá a {$who} al piso {$floor}",
	},
	/** What foes leave for somebody who asked for it. */
	gathers: { wing: "Alas", bone: "Huesos", fang: "Colmillos", hide: "Pieles", ear: "Orejas" },
	/** What is told about somebody being taken to a floor. */
	escort: {
		terms: "No pelea. Te paga al llegar, y nada si volvés antes o si te caés.",
		waiting: "Te espera al lado de la entrada",
		below: "Va con vos",
		hurt: "El Gremio lleva a {$from} a su casa. No te paga, y el pueblo se entera.",
		returned: "{$from} se vuelve a su casa sin ver el piso {$floor}. No te paga.",
		fell: "El Gremio también llevó a {$from} a su casa. No te paga.",
	},
	/** What is told about somebody who wants to be there for their own request. */
	guest: {
		comes:
			"Quiere ir con vos. No te cobra, no se queda con cristales y te espera al lado de la entrada.",
		full: "Iría con vos, pero ya bajás con dos. Podés hacerlo igual.",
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
		together: "Vení conmigo",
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
		met: "{$who} está bien. {$from} va a querer saberlo.",
		delivered: "{$who} ya tiene {$thing}. {$from} va a querer saberlo.",
		gathered: "{$part}: {$have} de {$count}",
		paid: "{$from} te paga {$pay} monedas",
	},
};
