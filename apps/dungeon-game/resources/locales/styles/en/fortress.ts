/**
 * The texts of the Orc Fortress: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Orc Fortress",
	note: "A brazier falls the way you hit it.",
	wound: "the embers of a brazier",
	attacks: {
		chop: "Chop",
		shove: "Shield push",
		"heavy-bolt": "Heavy bolt",
		"trunk-slam": "Trunk slam",
		"torn-stone": "Torn stone",
		"smith-stomp": "Stomp",
	},
	species: {
		orc: { one: "orc", many: "orcs", gender: "m" },
		"orc-crossbow": { one: "orc crossbow", many: "orc crossbows", gender: "m" },
		ogre: { one: "ogre", many: "ogres", gender: "m" },
		"common-cyclops": { one: "forge cyclops", many: "forge cyclopes", gender: "m" },
	},
} satisfies StyleTexts<"fortress">;
