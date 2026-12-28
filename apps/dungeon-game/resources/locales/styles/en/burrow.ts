/**
 * The texts of the Burrow: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Burrow",
	note: "Loose earth gives way under anyone who stands still.",
	wound: "the ground of the burrow",
	attacks: {
		"rope-snare": "Snare",
		jab: "Jab",
		"second-bite": "Second bite",
		"rat-rush": "Bite",
		gnaw: "Gnaw",
	},
	species: {
		rat: { one: "rat", many: "rats", gender: "f" },
		"giant-rat": { one: "giant rat", many: "giant rats", gender: "f" },
		kobold: { one: "kobold", many: "kobolds", gender: "m" },
	},
} satisfies StyleTexts<"burrow">;
