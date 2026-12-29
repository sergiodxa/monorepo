/**
 * The texts of the Swamp: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Swamp",
	note: "When a bubble shakes, step away from it, or pop it early near them.",
	wound: "the gas of the swamp",
	attacks: {
		"lizardman-lunge": "Spear lunge",
		"lizardman-advance": "Advance",
		"lizardman-tail": "Tail",
		"fishman-leap": "Harpoon leap",
		"octopus-ink": "Ink",
		"kappa-slap": "Slap on the floor",
		"kappa-roll": "Rolling shell",
	},
	species: {
		lizardman: { one: "lizardman", many: "lizardmen", gender: "n" },
		fishman: { one: "fishman", many: "fishmen", gender: "n" },
		octopus: { one: "octopus", many: "octopuses", gender: "n" },
		kappa: { one: "kappa", many: "kappas", gender: "n" },
	},
} satisfies StyleTexts<"swamp">;
