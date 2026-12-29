/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Labyrinth",
	note: "Follow the hoof prints. Whoever left them knows the way.",
	wound: "the labyrinth",
	attacks: {
		"bull-rush": "Charge",
		"bull-toss": "Horn toss",
		"labrys-sweep": "Wide sweep",
		"labrys-fall": "Overhead blow",
		"stone-dive": "From above",
		"stone-claw": "Stone claw",
		"minotaur-charge": "Charge",
		"minotaur-again": "Second charge",
		"minotaur-last": "Third charge",
		"minotaur-horns": "Swing of the horns",
	},
	species: {
		"young-bull": { one: "young bull", many: "young bulls", gender: "m" },
		"bull-devotee": { one: "bull devotee", many: "bull devotees", gender: "m" },
		gargoyle: { one: "gargoyle", many: "gargoyles", gender: "f" },
		"common-minotaur": { one: "minotaur", many: "minotaurs", gender: "m" },
	},
} satisfies StyleTexts<"labyrinth">;
