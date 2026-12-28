/**
 * The names of the monsters of no stratum and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: { "chest-bite": "Bite", pounce: "Leap" },
	species: {
		mimic: { one: "mimic", many: "mimics", gender: "m" },
	},
} satisfies PackTexts<"wild">;
