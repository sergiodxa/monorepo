/**
 * The names of the ghosts and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		"tide-in": "Out of the wall",
		oar: "Oar",
		"ash-in": "Out of the wall",
		"last-flame": "Last flame",
		"post-in": "Out of the wall",
		"old-watch": "Old watch",
		"salute-cut": "Salute and cut",
		"watch-answer": "Answer",
	},
	species: {
		castaway: { one: "castaway", many: "castaways", gender: "m" },
		"cinder-ghost": { one: "cinder ghost", many: "cinder ghosts", gender: "m" },
		"ghost-knight": { one: "ghost knight", many: "ghost knights", gender: "m" },
	},
} satisfies PackTexts<"ghosts">;
