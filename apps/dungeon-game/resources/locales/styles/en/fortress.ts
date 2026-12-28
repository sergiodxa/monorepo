/**
 * The texts of the Orc Fortress: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Orc Fortress",
	note: "",
	wound: "",
	attacks: {
		chop: "Chop",
		shove: "Shield push",
	},
	species: {
		orc: { one: "orc", many: "orcs", gender: "m" },
	},
} satisfies StyleTexts<"fortress">;
