/**
 * The texts of the Oni Mountain in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Montaña de los oni",
	note: "Pegale al tambor desde lejos, y que vuelen ellos.",
	wound: "un tambor de guerra",
	attacks: {
		"oni-club": "Garrote de hierro",
		"oni-leap": "Salto",
		"werewolf-claw": "Garras",
		"werewolf-claw-again": "Segunda garra",
		"werewolf-pounce": "Abalanzada",
		"werewolf-howl": "Aullido",
		"tail-flames": "Llamas de las colas",
		"wendigo-rush": "Carrera hambrienta",
		"troll-stomp": "Pisotón",
		"drag-arm": "Brazo largo",
	},
	species: {
		oni: { one: "oni", many: "oni", gender: "m" },
		werewolf: { one: "hombre lobo", many: "hombres lobo", gender: "m" },
		"two-tailed-cat": { one: "gato de dos colas", many: "gatos de dos colas", gender: "m" },
		wendigo: { one: "wendigo", many: "wendigos", gender: "m" },
		troll: { one: "trol", many: "troles", gender: "m" },
	},
} satisfies StyleTexts<"mountain">;
