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
	attacks: {},
	species: {},
} satisfies StyleTexts<"temple">;
