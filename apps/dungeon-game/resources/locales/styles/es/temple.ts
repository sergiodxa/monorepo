/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "El templo sumergido",
	note: "Cuando se abre la compuerta, la sala se inunda por un rato.",
	wound: "el agua del templo",
	attacks: {
		wrap: "Venda",
		"bound-fists": "Puños vendados",
		"stone-spear": "Lanza de piedra",
		scatter: "Salir del mosaico",
		"tide-hymn": "Himno de la marea",
		"tide-wave": "Ola",
	},
	species: {
		mummy: { one: "momia", many: "momias", gender: "f" },
		"mosaic-guard": { one: "guardián de mosaico", many: "guardianes de mosaico", gender: "m" },
		"tide-priest": { one: "sacerdote de la marea", many: "sacerdotes de la marea", gender: "m" },
	},
} satisfies StyleTexts<"temple">;
