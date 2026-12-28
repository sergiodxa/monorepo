/**
 * The names of the monsters of the caves and of their attacks in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		"wild-flame": "Llama salvaje",
	},
	species: {
		"goblin-mage": { one: "goblin mago", many: "goblins magos", gender: "m" },
	},
} satisfies PackTexts<"caves">;
