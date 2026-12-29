/**
 * The texts of the lair of the dragons: its name, what is said of it, what its vents are called when they
 * wound, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Dragons' Lair",
	note: "Something sleeps under the floor. Look at the vents before you cross.",
	wound: "the vents of the lair",
	attacks: {
		"red-breath": "Fire breath",
		"red-tail": "Tail",
		"red-landing": "Landing",
		"red-puff": "Small flame",
		"red-nip": "Nip",
		"blue-breath": "Water jet",
		"blue-tail": "Tail",
		"blue-landing": "Landing",
		"blue-puff": "Squirt",
		"blue-nip": "Nip",
		"white-breath": "Cold wind",
		"white-tail": "Tail",
		"white-landing": "Landing",
		"white-puff": "Chill",
		"white-nip": "Nip",
		"black-breath": "Cloud of shadow",
		"black-tail": "Tail",
		"black-landing": "Landing",
		"black-puff": "Wisp of shadow",
		"black-nip": "Nip",
		"green-breath": "Cloud of spores",
		"green-tail": "Tail",
		"green-landing": "Landing",
		"green-puff": "Spores",
		"green-nip": "Nip",
		"wyvern-pass": "Swoop",
		"wyvern-sting": "Sting",
		"manticore-volley": "Spine",
		"manticore-fan": "Three spines",
		"manticore-storm": "Rain of spines",
		"manticore-paw": "Paw",
		"chimera-pounce": "Lion",
		"chimera-flame": "Goat",
		"chimera-spit": "Snake",
		"sphinx-riddle": "Riddle",
		"sphinx-paw": "Paw",
	},
	species: {
		"red-whelp": { one: "red whelp", many: "red whelps", gender: "n" },
		"blue-whelp": { one: "blue whelp", many: "blue whelps", gender: "n" },
		"white-whelp": { one: "white whelp", many: "white whelps", gender: "n" },
		"black-whelp": { one: "black whelp", many: "black whelps", gender: "n" },
		"green-whelp": { one: "green whelp", many: "green whelps", gender: "n" },
		wyvern: { one: "wyvern", many: "wyverns", gender: "m" },
		manticore: { one: "manticore", many: "manticores", gender: "m" },
		chimera: { one: "chimera", many: "chimeras", gender: "f" },
		sphinx: { one: "sphinx", many: "sphinxes", gender: "f" },
		"red-dragon": { one: "red dragon", many: "red dragons", gender: "m" },
		"blue-dragon": { one: "blue dragon", many: "blue dragons", gender: "m" },
		"white-dragon": { one: "white dragon", many: "white dragons", gender: "m" },
		"black-dragon": { one: "black dragon", many: "black dragons", gender: "m" },
		"green-dragon": { one: "green dragon", many: "green dragons", gender: "m" },
	},
} satisfies StyleTexts<"dragons">;
