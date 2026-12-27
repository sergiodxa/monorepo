/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Los ríos de lava",
	note: "Si el piso burbujea, está por escupir fuego.",
	wound: "un chorro de lava",
	attacks: {
		"magma-spin": "Giro de fuego",
		"magma-gush": "Derrame de magma",
		"ash-feathers": "Plumas encendidas",
		"lava-surge": "Por la grieta",
		"lava-lunge": "Salto desde la lava",
		"lava-spit": "Escupida de lava",
	},
	species: {
		"magma-snail": { one: "caracol de magma", many: "caracoles de magma", gender: "m" },
		"ash-bird": { one: "ave de ceniza", many: "aves de ceniza", gender: "f" },
		"lava-snake": { one: "serpiente de lava", many: "serpientes de lava", gender: "f" },
	},
} satisfies StyleTexts<"rivers">;
