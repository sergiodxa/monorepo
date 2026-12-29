/**
 * The texts of the Harpies' Nest: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Harpies' Nest",
	note: "After the whistle, the wind takes along whoever stands on the combed straw.",
	wound: "the wind of the nest",
	attacks: {
		"harpy-feathers": "Feathers",
		"harpy-swoop": "Swoop",
		"griffin-gust": "Gust",
		"griffin-dive": "Dive",
		"bear-paws": "Paws",
		"bear-run": "Rush",
	},
	species: {
		harpy: { one: "harpy", many: "harpies", gender: "f" },
		griffin: { one: "griffin", many: "griffins", gender: "m" },
		"feathered-bear": { one: "feathered bear", many: "feathered bears", gender: "m" },
	},
} satisfies StyleTexts<"aerie">;
