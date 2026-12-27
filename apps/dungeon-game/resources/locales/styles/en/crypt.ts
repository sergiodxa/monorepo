/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The frozen crypt",
	note: "You slide on the ice, and so does whatever charges at you.",
	wound: "the ice of the crypt",
	attacks: {
		"iced-cut": "Frozen cut",
		"cold-guard": "Waiting guard",
		"cold-answer": "Answer",
		"sword-flight": "Flight",
		"banshee-scream": "Scream",
	},
	species: {
		"frozen-knight": { one: "frozen knight", many: "frozen knights", gender: "m" },
		"haunted-sword": { one: "haunted sword", many: "haunted swords", gender: "f" },
		banshee: { one: "banshee", many: "banshees", gender: "f" },
	},
} satisfies StyleTexts<"crypt">;
