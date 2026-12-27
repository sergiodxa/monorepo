/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The lair of the wolf",
	note: "Deep snow hides your steps. It hides theirs too.",
	wound: "the snow of the lair",
	attacks: {},
	species: {},
} satisfies StyleTexts<"lair">;
