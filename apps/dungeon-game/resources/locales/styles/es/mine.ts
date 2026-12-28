/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Mina abandonada",
	note: "Si el riel vibra, salí de ahí. La vagoneta no frena por nadie.",
	wound: "una vagoneta sin freno",
	attacks: {
		haunt: "Salir de la pared",
		pick: "Pico",
		tunnel: "Túnel",
		powder: "Carga encendida",
	},
	species: {
		"rock-worm": { one: "gusano de roca", many: "gusanos de roca", gender: "m" },
		muki: { one: "muki", many: "mukis", gender: "m" },
		"ghost-miner": { one: "minero fantasma", many: "mineros fantasma", gender: "m" },
	},
} satisfies StyleTexts<"mine">;
