/**
 * The texts of the Wild Garden in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Jardín salvaje",
	note: "Los zarzales se levantan entre dos tocones cuando abren sus capullos.",
	wound: "los zarzales del jardín",
	attacks: {
		"snap-vine": "Liana",
		"snap-bite": "Mordida",
		"mandrake-scream": "Grito",
		"cactus-spines": "Espinas",
		"boar-charge": "Embestida",
	},
	species: {
		"snap-plant": { one: "planta carnívora", many: "plantas carnívoras", gender: "f" },
		mandrake: { one: "mandrágora", many: "mandrágoras", gender: "f" },
		cactus: { one: "cactus", many: "cactus", gender: "m" },
		boar: { one: "jabalí", many: "jabalíes", gender: "m" },
	},
} satisfies StyleTexts<"garden">;
