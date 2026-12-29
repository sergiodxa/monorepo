/**
 * The names of the golems besides the one of stone, and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		"mud-slap": "Slap",
		"mud-clod": "Clod of mud",
		"iron-fists": "Iron fists",
		steam: "Steam",
		rivets: "Rivets",
		"crystal-spikes": "Spikes",
		"crystal-rays": "Rays",
	},
	species: {
		"mud-golem": { one: "mud golem", many: "mud golems", gender: "m" },
		"iron-golem": { one: "iron golem", many: "iron golems", gender: "m" },
		"crystal-golem": { one: "crystal golem", many: "crystal golems", gender: "m" },
	},
} satisfies PackTexts<"golems">;
