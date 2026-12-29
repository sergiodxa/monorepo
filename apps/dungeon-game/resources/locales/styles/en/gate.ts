/**
 * The texts of the Gate of Demons: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Gate of Demons",
	note: "If a red glyph lights under you, get off it.",
	wound: "a column of fire",
	attacks: {
		"bomb-fuse": "Lit fuse",
		"pale-thread": "Pale thread",
		"succubus-claws": "Claws",
		"imp-ring": "Ring of fire",
		"demon-claws": "Great claws",
		"cerberus-bite": "First head: bite",
		"cerberus-fire": "Second head: fire",
		"cerberus-howl": "Third head: howl",
	},
	species: {
		"live-bomb": { one: "live bomb", many: "live bombs", gender: "f" },
		succubus: { one: "succubus", many: "succubi", gender: "f" },
		"greater-demon": { one: "greater demon", many: "greater demons", gender: "m" },
		cerberus: { one: "cerberus", many: "cerberuses", gender: "m" },
	},
} satisfies StyleTexts<"gate">;
