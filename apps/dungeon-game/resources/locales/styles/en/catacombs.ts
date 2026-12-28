/**
 * The texts of the Catacombs: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Catacombs",
	note: "Step on a carved skull, and get away before it shuts.",
	wound: "the bones of the catacombs",
	attacks: {
		"ghoul-leap": "Leap",
		"hand-grab": "Grab",
		"grave-cold": "Cold of the grave",
		"bone-shield": "Shield of bones",
		topple: "Falling forward",
	},
	species: {
		ghoul: { one: "ghoul", many: "ghouls", gender: "m" },
		"crawling-hand": { one: "crawling hand", many: "crawling hands", gender: "f" },
		zombie: { one: "zombie", many: "zombies", gender: "m" },
		"skeleton-mage": { one: "skeletal mage", many: "skeletal mages", gender: "m" },
	},
} satisfies StyleTexts<"catacombs">;
