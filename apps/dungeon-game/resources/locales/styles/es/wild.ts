/**
 * The names of the monsters of no stratum and of their attacks in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: { "chest-bite": "Mordisco", pounce: "Salto" },
	species: {
		mimic: { one: "mímico", many: "mímicos", gender: "m" },
	},
} satisfies PackTexts<"wild">;
