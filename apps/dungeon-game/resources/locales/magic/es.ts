/**
 * The texts of magic in Rioplatense Spanish: the spells with the effect each one gains, the
 * menu that shows them and what a grimoire says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { elementsOf, sendsOf, spellsOf } from "./branches";
import body from "./es/body";
import darkness from "./es/darkness";
import earth from "./es/earth";
import energy from "./es/energy";
import fire from "./es/fire";
import forge from "./es/forge";
import ice from "./es/ice";
import illusion from "./es/illusion";
import light from "./es/light";
import lightning from "./es/lightning";
import metal from "./es/metal";
import nature from "./es/nature";
import necromancy from "./es/necromancy";
import portals from "./es/portals";
import protection from "./es/protection";
import runes from "./es/runes";
import sound from "./es/sound";
import threads from "./es/threads";
import war from "./es/war";
import water from "./es/water";
import wind from "./es/wind";

/** The texts of each branch. */
const BRANCHES = {
	fire,
	ice,
	lightning,
	wind,
	earth,
	light,
	darkness,
	necromancy,
	nature,
	runes,
	illusion,
	forge,
	water,
	threads,
	portals,
	war,
	protection,
	body,
	sound,
	energy,
	metal,
};

export default {
	/** The first time each thing matters, beside its button. */
	lessons: {
		cast: "Lanzar {$spell}",
		chant: "Recitá {$spell}: sale al terminar",
		send: sendsOf(BRANCHES),
		hold: "Mantené para apuntar, soltá para lanzar",
		drag: "Arrastrá desde el botón para apuntar",
		aim: "Apuntar mientras caminás",
		read: "Leé tu grimorio en el inventario",
	},
	controls: {
		spells: "Lanzar (mantené para apuntar)",
		aim: "Apuntar los hechizos",
		stick: "Stick derecho",
	},
	back: "Volver",
	title: "Hechizos",
	grimoire: "Grimorio",
	empty: "Libre",
	/** What to do in the list of spells, and what to do once one is picked. */
	move: "Elegí un hechizo para cambiarlo de botón.",
	moveTo: "Elegí en qué botón lo querés.",
	/** What the keeper of the shop says of the grimoire of the next day. */
	tomorrow:
		"No le cuentes a nadie, pero mañana me llega un grimorio: {$spell}. Leí la tapa. ¡Solo la tapa!",
	/** Whether Healing can still treat a wound on the floor the character is on. */
	mends: {
		ready: "En este piso todavía puede tratar una herida.",
		used: "En este piso ya trató una herida.",
	},
	toRead: "Leelo para aprender el hechizo.",
	level: "Nivel {$level}",
	next: "En el nivel {$level}: {$effect}",
	complete: "Ya tiene todos sus efectos. Ahora solo crece su daño.",
	cost: "Maná {$mana}",
	/** What a spell that goes on while its button is held takes. */
	costEach: "Maná {$mana} por segundo",
	cooldown: "Espera {$seconds} s",
	chant: "Tarda en recitarse. Rodar o una herida lo corta.",
	learn: "Aprender {$spell}",
	learned: "Aprendiste {$spell}.",
	known: "Ya sabés {$spell}.",
	full: "Podés tener tres hechizos. Olvidá uno para aprender {$spell}.",
	forget: "Olvidar {$spell}, nivel {$level}",
	forgetTitle: "¿Olvidar {$spell}?",
	forgetNote:
		"Vas a perder todo lo que entrenaste. Si lo aprendés de nuevo, empieza en el nivel 1.",
	forgetConfirm: "Olvidarlo y aprender {$spell}",
	nobodyToRaise: "Todavía no hay a quién alzar: vencé antes a un enemigo.",
	improved: "{$spell} subió al nivel {$level}.",
	improvedEffect: "{$spell} subió al nivel {$level}. {$effect}",
	elements: elementsOf(BRANCHES),
	ranks: { basic: "Básico", advanced: "Avanzado", superior: "Superior", ancestral: "Ancestral" },
	spells: spellsOf(BRANCHES),
};
