/**
 * The names of the monsters of the caves and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		"wild-flame": "Wild flame",
	},
	species: {
		"goblin-mage": { one: "goblin mage", many: "goblin mages", gender: "m" },
	},
} satisfies PackTexts<"caves">;
