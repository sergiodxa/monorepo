/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "El nido de la Hidra",
	note: "No pises los charcos verdes, por más apuro que tengas.",
	wound: "un charco de veneno",
	attacks: {
		"three-bites": "Tres mordidas",
		spines: "Ráfaga de púas",
		trident: "Tridente",
		"tail-slap": "Coletazo",
	},
	species: {
		"hydra-spawn": { one: "cría de hidra", many: "crías de hidra", gender: "f" },
		puffer: { one: "pez globo", many: "peces globo", gender: "m" },
		triton: { one: "tritón", many: "tritones", gender: "m" },
	},
} satisfies StyleTexts<"reef">;
