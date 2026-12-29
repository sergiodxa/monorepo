/**
 * The names of the skeletons, goblins and orcs with a trade, and of their attacks, in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		"bone-thrust": "Estocada",
		"goblin-thrust": "Estocada",
		"lid-bash": "Tapazo",
		"cleaver-cut": "Tajo",
		"cleaver-drop": "Tajo desde arriba",
		"war-chant": "Canto de guerra",
		"coal-pillars": "Brasas",
		"orc-thrust": "Estocada",
	},
	species: {
		"skeleton-lancer": { one: "esqueleto con lanza", many: "esqueletos con lanza", gender: "m" },
		"goblin-lancer": { one: "goblin con lanza", many: "goblins con lanza", gender: "m" },
		"goblin-shield": { one: "goblin con escudo", many: "goblins con escudo", gender: "m" },
		"orc-warrior": { one: "orco guerrero", many: "orcos guerreros", gender: "m" },
		"orc-mage": { one: "orco mago", many: "orcos magos", gender: "m" },
		"orc-lancer": { one: "orco con lanza", many: "orcos con lanza", gender: "m" },
	},
} satisfies PackTexts<"trades">;
