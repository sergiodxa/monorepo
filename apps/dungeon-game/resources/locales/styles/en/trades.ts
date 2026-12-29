/**
 * The names of the skeletons, goblins and orcs with a trade, and of their attacks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		"bone-thrust": "Thrust",
		"goblin-thrust": "Thrust",
		"lid-bash": "Blow with the lid",
		"cleaver-cut": "Cleaver",
		"cleaver-drop": "Cleaver from above",
		"war-chant": "War chant",
		"coal-pillars": "Burning coals",
		"orc-thrust": "Thrust",
	},
	species: {
		"skeleton-lancer": { one: "skeleton with a spear", many: "skeletons with spears", gender: "m" },
		"goblin-lancer": { one: "goblin with a spear", many: "goblins with spears", gender: "m" },
		"goblin-shield": { one: "goblin with a shield", many: "goblins with shields", gender: "m" },
		"orc-warrior": { one: "orc warrior", many: "orc warriors", gender: "m" },
		"orc-mage": { one: "orc mage", many: "orc mages", gender: "m" },
		"orc-lancer": { one: "orc with a spear", many: "orcs with spears", gender: "m" },
	},
} satisfies PackTexts<"trades">;
