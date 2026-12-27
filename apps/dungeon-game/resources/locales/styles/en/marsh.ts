/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The mushroom marsh",
	note: "The fat mushrooms burst. Hit them from afar, when it suits you.",
	wound: "a mushroom that burst",
	attacks: {
		"cap-burst": "Spore burst",
		"toad-tongue": "Tongue",
		"toad-hop": "Heavy hop",
		"witch-sprout": "Sprout",
		"witch-brew": "Mending brew",
		"witch-ladle": "Ladle of brew",
	},
	species: {
		"burst-cap": { one: "burstcap", many: "burstcaps", gender: "m" },
		toad: { one: "giant toad", many: "giant toads", gender: "m" },
		"marsh-witch": { one: "marsh witch", many: "marsh witches", gender: "f" },
	},
} satisfies StyleTexts<"marsh">;
