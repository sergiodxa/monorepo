/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The labyrinth",
	note: "Follow the hoof prints. Whoever left them knows the way.",
	wound: "the labyrinth",
	attacks: {},
	species: {},
} satisfies StyleTexts<"labyrinth">;
