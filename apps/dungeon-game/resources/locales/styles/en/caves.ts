/**
 * The names of the monsters of the caves and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		hop: "Hop",
		gnaw: "Gnaw",
		jab: "Jab",
		"rope-snare": "Snare",
		topple: "Falling forward",
		gaze: "Ray",
		"wild-flame": "Wild flame",
		"bone-shield": "Shield of bones",
		"grave-cold": "Cold of the grave",
		"rat-rush": "Bite",
		"second-bite": "Second bite",
	},
	species: {
		slime: { one: "slime", many: "slimes", gender: "m" },
		rat: { one: "rat", many: "rats", gender: "f" },
		kobold: { one: "kobold", many: "kobolds", gender: "m" },
		zombie: { one: "zombie", many: "zombies", gender: "m" },
		"wandering-eye": { one: "wandering eye", many: "wandering eyes", gender: "m" },
		"goblin-mage": { one: "goblin mage", many: "goblin mages", gender: "m" },
		"skeleton-mage": { one: "skeletal mage", many: "skeletal mages", gender: "m" },
		"giant-rat": { one: "giant rat", many: "giant rats", gender: "f" },
	},
} satisfies PackTexts<"caves">;
