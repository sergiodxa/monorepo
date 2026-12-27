/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The mushroom marsh",
	note: "The fat mushrooms burst. Hit them from afar, when it suits you.",
	wound: "a mushroom that burst",
	attacks: {},
	species: {},
} satisfies StyleTexts<"marsh">;
