/**
 * The texts of the Cursed Castle: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Cursed Castle",
	note: "The chandeliers are still lit, and the chains are very old.",
	wound: "a falling chandelier",
	attacks: {
		gauntlet: "Flying gauntlet",
		"armor-push": "Push",
		"page-of-fire": "Page of fire",
		"page-of-ice": "Page of ice",
		"page-of-wind": "Page of wind",
		"vampire-glide": "Glide",
		"vampire-mist": "Mist",
		"dark-bolts": "Dark bolts",
		"mage-smoke": "Smoke",
		"rider-charge": "Ride",
		"lantern-head": "Lantern head",
		"blind-ride": "Blind ride",
	},
	species: {
		"empty-armor": { one: "empty armor", many: "empty armors", gender: "n" },
		"spell-book": { one: "spellbook", many: "spellbooks", gender: "n" },
		vampire: { one: "vampire", many: "vampires", gender: "m" },
		"dark-mage": { one: "dark mage", many: "dark mages", gender: "m" },
		"headless-rider": { one: "headless rider", many: "headless riders", gender: "m" },
	},
} satisfies StyleTexts<"castle">;
