/**
 * The texts of the Temple of Serpents: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Temple of Serpents",
	note: "When the eyes of a stone head light up, get out of its row.",
	wound: "the venom of the temple",
	attacks: {
		"lamia-tail": "Tail",
		"lamia-coil": "Coil",
		"basilisk-gaze": "Gaze",
		"gorgon-gaze": "Gaze",
	},
	species: {
		lamia: { one: "lamia", many: "lamias", gender: "f" },
		basilisk: { one: "basilisk", many: "basilisks", gender: "n" },
		gorgon: { one: "gorgon", many: "gorgons", gender: "f" },
	},
} satisfies StyleTexts<"serpents">;
