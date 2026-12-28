/**
 * The names of the monsters of no stratum and of their attacks in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: { "chest-bite": "Mordisco", pounce: "Salto", gaze: "Rayo", "cube-fall": "Derrumbe" },
	species: {
		mimic: { one: "mímico", many: "mímicos", gender: "m" },
		"wandering-eye": { one: "ojo errante", many: "ojos errantes", gender: "m" },
		"gel-cube": { one: "cubo de gelatina", many: "cubos de gelatina", gender: "m" },
	},
} satisfies PackTexts<"wild">;
