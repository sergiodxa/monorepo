/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The Loom",
	note: "The webs hold your feet. Cut them or burn them before a fight.",
	wound: "the webs of the Loom",
	attacks: {},
	species: {},
} satisfies StyleTexts<"loom">;
