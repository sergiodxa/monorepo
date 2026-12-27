/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The abandoned mine",
	note: "If the rail hums, step off it. The cart stops for nobody.",
	wound: "a runaway cart",
	species: {},
} satisfies StyleTexts<"mine">;
