/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "La cripta helada",
	note: "En el hielo te deslizás, y lo que te embiste también.",
	wound: "el hielo de la cripta",
	attacks: {
		"iced-cut": "Tajo helado",
		"cold-guard": "Guardia a la espera",
		"cold-answer": "Respuesta",
		"sword-flight": "Vuelo",
		"banshee-scream": "Grito",
	},
	species: {
		"frozen-knight": { one: "caballero congelado", many: "caballeros congelados", gender: "m" },
		"haunted-sword": { one: "espada encantada", many: "espadas encantadas", gender: "f" },
		banshee: { one: "banshee", many: "banshees", gender: "f" },
	},
} satisfies StyleTexts<"crypt">;
