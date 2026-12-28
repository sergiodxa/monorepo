/**
 * The texts of the Oni Mountain: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Oni Mountain",
	note: "",
	wound: "",
	attacks: {
		"troll-stomp": "Stomp",
		"drag-arm": "Long arm",
	},
	species: {
		troll: { one: "troll", many: "trolls", gender: "m" },
	},
} satisfies StyleTexts<"mountain">;
