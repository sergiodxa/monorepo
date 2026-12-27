/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The rivers of lava",
	note: "If the floor bubbles, it is about to spit fire.",
	wound: "a jet of lava",
	attacks: {
		"magma-spin": "Spin of fire",
		"magma-gush": "Gush of magma",
		"ash-feathers": "Burning feathers",
		"lava-surge": "Through the crack",
		"lava-lunge": "Leap from the lava",
		"lava-spit": "Spit of lava",
	},
	species: {
		"magma-snail": { one: "magma snail", many: "magma snails", gender: "m" },
		"ash-bird": { one: "ash bird", many: "ash birds", gender: "m" },
		"lava-snake": { one: "lava snake", many: "lava snakes", gender: "m" },
	},
} satisfies StyleTexts<"rivers">;
