/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The sunken temple",
	note: "When the floodgate opens, the room fills with water for a while.",
	wound: "the water of the temple",
	attacks: {},
	species: {},
} satisfies StyleTexts<"temple">;
