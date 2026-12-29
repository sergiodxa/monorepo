/**
 * The names of the elementals that fight on their own and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		sink: "From the dark",
		"shadow-claws": "Claws",
		"stone-row": "Row of stones",
		"earth-fists": "Fists",
		mending: "Mending",
		flash: "Flash",
		"light-column": "Column of light",
		gale: "Gale",
		gust: "Gusts",
		surge: "Wave",
		undertow: "From below",
		"ember-run": "Rush",
		"ember-fists": "Fists of fire",
		"arc-leap": "Leap",
		"second-leap": "Second leap",
		thunderbolt: "Thunderbolt",
		splinters: "Ice splinters",
		"ice-fists": "Fists of ice",
	},
	species: {
		"wild-shadow": { one: "shadow elemental", many: "shadow elementals", gender: "m" },
		"wild-earth": { one: "earth elemental", many: "earth elementals", gender: "m" },
		"wild-light": { one: "light elemental", many: "light elementals", gender: "m" },
		"wild-air": { one: "air elemental", many: "air elementals", gender: "m" },
		"wild-water": { one: "water elemental", many: "water elementals", gender: "m" },
		"wild-fire": { one: "fire elemental", many: "fire elementals", gender: "m" },
		"wild-thunder": { one: "thunder elemental", many: "thunder elementals", gender: "m" },
		"wild-ice": { one: "ice elemental", many: "ice elementals", gender: "m" },
	},
} satisfies PackTexts<"elementals">;
