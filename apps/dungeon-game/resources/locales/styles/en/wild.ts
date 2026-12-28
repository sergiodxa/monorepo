/**
 * The names of the monsters of no stratum and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: { "chest-bite": "Bite", pounce: "Leap", gaze: "Ray", "cube-fall": "Fall" },
	species: {
		mimic: { one: "mimic", many: "mimics", gender: "m" },
		"wandering-eye": { one: "wandering eye", many: "wandering eyes", gender: "m" },
		"gel-cube": { one: "jelly cube", many: "jelly cubes", gender: "m" },
	},
} satisfies PackTexts<"wild">;
