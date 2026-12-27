/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The frozen crypt",
	note: "You slide on the ice, and so does whatever charges at you.",
	wound: "the ice of the crypt",
	attacks: {},
	species: {},
} satisfies StyleTexts<"crypt">;
