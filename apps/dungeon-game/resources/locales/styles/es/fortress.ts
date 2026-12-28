/**
 * The texts of the Orc Fortress in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Fortaleza de los orcos",
	note: "",
	wound: "",
	attacks: {
		chop: "Hachazo",
		shove: "Empujón de escudo",
	},
	species: {
		orc: { one: "orco", many: "orcos", gender: "m" },
	},
} satisfies StyleTexts<"fortress">;
