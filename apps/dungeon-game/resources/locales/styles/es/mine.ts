/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "La mina abandonada",
	note: "Si el riel vibra, salí de ahí. La vagoneta no frena por nadie.",
	wound: "una vagoneta sin freno",
	species: {},
} satisfies StyleTexts<"mine">;
