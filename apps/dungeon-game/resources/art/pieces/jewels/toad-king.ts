/**
 * The jewel of the set of the toad king: a ring, with something of its own in the setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { ring } from "./mounting";

/** A ring of green with a bubble. */
export const TOAD_KING_JEWEL = ring(
	["..wwjj..", ".wwjjjJ.", "wwjjjjjJ", "wjjjjjJJ", ".jjjjwJ.", "..jJJJ.."],
	{
		metal: ["#c8f098", "#68a850", "#30603c"],
		colors: { shine: "#ffffff", bubble: "#b0ecff", "dark bubble": "#60a8e0" },
		keys: { w: "shine", j: "bubble", J: "dark bubble" },
	},
);
