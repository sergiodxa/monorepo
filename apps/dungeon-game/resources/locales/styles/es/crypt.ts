/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "La cripta helada",
	note: "En el hielo te deslizás, y lo que te embiste también.",
	wound: "el hielo de la cripta",
	attacks: {},
	species: {},
} satisfies StyleTexts<"crypt">;
