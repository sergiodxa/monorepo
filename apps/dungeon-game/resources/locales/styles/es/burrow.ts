/**
 * The texts of the Burrow in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Madriguera",
	note: "La tierra floja se hunde si te quedás en el lugar.",
	wound: "el suelo de la madriguera",
	attacks: {
		"rope-snare": "Lazo",
		jab: "Puntazo",
		"second-bite": "Segunda mordida",
		"rat-rush": "Mordida",
		gnaw: "Dentellada",
	},
	species: {
		rat: { one: "rata", many: "ratas", gender: "f" },
		"giant-rat": { one: "rata gigante", many: "ratas gigantes", gender: "f" },
		kobold: { one: "kobold", many: "kobolds", gender: "m" },
	},
} satisfies StyleTexts<"burrow">;
