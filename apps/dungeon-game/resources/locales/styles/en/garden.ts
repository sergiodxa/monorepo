/**
 * The texts of the Wild Garden: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Wild Garden",
	note: "Briars rise between two stumps once their buds open.",
	wound: "the briars of the garden",
	attacks: {
		"snap-vine": "Vine",
		"snap-bite": "Bite",
		"mandrake-scream": "Scream",
		"cactus-spines": "Spines",
		"boar-charge": "Charge",
	},
	species: {
		"snap-plant": { one: "snapping plant", many: "snapping plants", gender: "f" },
		mandrake: { one: "mandrake", many: "mandrakes", gender: "f" },
		cactus: { one: "cactus", many: "cacti", gender: "m" },
		boar: { one: "boar", many: "boars", gender: "m" },
	},
} satisfies StyleTexts<"garden">;
