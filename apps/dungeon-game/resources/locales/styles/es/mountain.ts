/**
 * The texts of the Oni Mountain in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Montaña de los oni",
	note: "",
	wound: "",
	attacks: {
		"troll-stomp": "Pisotón",
		"drag-arm": "Brazo largo",
	},
	species: {
		troll: { one: "trol", many: "troles", gender: "m" },
	},
} satisfies StyleTexts<"mountain">;
