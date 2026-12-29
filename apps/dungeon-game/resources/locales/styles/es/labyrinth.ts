/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Laberinto",
	note: "Seguí las huellas de pezuña. Quien las dejó conoce el camino.",
	wound: "el laberinto",
	attacks: {
		"bull-rush": "Embestida",
		"bull-toss": "Cornada",
		"labrys-sweep": "Barrida",
		"labrys-fall": "Hachazo desde arriba",
		"stone-dive": "Desde lo alto",
		"stone-claw": "Garra de piedra",
		"minotaur-charge": "Embestida",
		"minotaur-again": "Segunda embestida",
		"minotaur-last": "Tercera embestida",
		"minotaur-horns": "Golpe de cuernos",
	},
	species: {
		"young-bull": { one: "toro joven", many: "toros jóvenes", gender: "m" },
		"bull-devotee": { one: "devoto del toro", many: "devotos del toro", gender: "m" },
		gargoyle: { one: "gárgola", many: "gárgolas", gender: "f" },
		"common-minotaur": { one: "minotauro", many: "minotauros", gender: "m" },
	},
} satisfies StyleTexts<"labyrinth">;
