/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The city of bronze",
	note: "The floor moves on its own there. Mind where it takes you.",
	wound: "the machines of the city of bronze",
	attacks: {},
	species: {},
} satisfies StyleTexts<"bronze">;
