/**
 * The names of the slimes and of their attacks in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		hop: "Salto",
		"slime-sink": "Desde abajo",
		"slime-rush": "Embestida",
		"golden-hop": "Salto",
		"sand-hop": "Salto",
	},
	species: {
		slime: { one: "limo verde", many: "limos verdes", gender: "m" },
		"yellow-slime": { one: "limo amarillo", many: "limos amarillos", gender: "m" },
		"brown-slime": { one: "limo marrón", many: "limos marrones", gender: "m" },
		"gray-slime": { one: "limo gris", many: "limos grises", gender: "m" },
		"crystal-slime": { one: "limo de cristales", many: "limos de cristales", gender: "m" },
		"sand-slime": { one: "limo de arena", many: "limos de arena", gender: "m" },
		"golden-slime": { one: "limo dorado", many: "limos dorados", gender: "m" },
	},
} satisfies PackTexts<"slimes">;
