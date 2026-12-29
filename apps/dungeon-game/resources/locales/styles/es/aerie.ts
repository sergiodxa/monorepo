/**
 * The texts of the Harpies' Nest in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Nido de las arpías",
	note: "Después del silbido, el viento arrastra a quien pise la paja peinada.",
	wound: "el viento del nido",
	attacks: {
		"harpy-feathers": "Plumas",
		"harpy-swoop": "Picada",
		"griffin-gust": "Ráfaga",
		"griffin-dive": "Caída",
		"bear-paws": "Zarpazo",
		"bear-run": "Embestida",
	},
	species: {
		harpy: { one: "arpía", many: "arpías", gender: "f" },
		griffin: { one: "grifo", many: "grifos", gender: "m" },
		"feathered-bear": { one: "oso emplumado", many: "osos emplumados", gender: "m" },
	},
} satisfies StyleTexts<"aerie">;
