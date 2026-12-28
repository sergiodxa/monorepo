/**
 * The names of the slimes and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		hop: "Hop",
		"slime-sink": "From below",
		"slime-rush": "Rush",
		"golden-hop": "Hop",
		"sand-hop": "Hop",
	},
	species: {
		slime: { one: "green slime", many: "green slimes", gender: "m" },
		"yellow-slime": { one: "yellow slime", many: "yellow slimes", gender: "m" },
		"brown-slime": { one: "brown slime", many: "brown slimes", gender: "m" },
		"gray-slime": { one: "gray slime", many: "gray slimes", gender: "m" },
		"crystal-slime": { one: "crystal slime", many: "crystal slimes", gender: "m" },
		"sand-slime": { one: "sand slime", many: "sand slimes", gender: "m" },
		"golden-slime": { one: "golden slime", many: "golden slimes", gender: "m" },
	},
} satisfies PackTexts<"slimes">;
