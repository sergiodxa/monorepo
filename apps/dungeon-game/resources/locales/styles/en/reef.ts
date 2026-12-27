/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The nest of the Hydra",
	note: "Do not step in the green pools, however much of a hurry you are in.",
	wound: "a pool of poison",
	attacks: {},
	species: {},
} satisfies StyleTexts<"reef">;
