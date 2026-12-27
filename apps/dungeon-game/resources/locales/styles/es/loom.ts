/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "El Telar",
	note: "Las telarañas te frenan. Cortalas o quemalas antes de pelear.",
	wound: "las telarañas del Telar",
	attacks: {},
	species: {},
} satisfies StyleTexts<"loom">;
