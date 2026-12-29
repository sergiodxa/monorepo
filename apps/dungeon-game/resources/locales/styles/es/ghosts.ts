/**
 * The names of the ghosts and of their attacks, in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		"tide-in": "Salir de la pared",
		oar: "Remo",
		"ash-in": "Salir de la pared",
		"last-flame": "Última llama",
		"post-in": "Salir de la pared",
		"old-watch": "Vieja guardia",
		"salute-cut": "Saludo y corte",
		"watch-answer": "Respuesta",
	},
	species: {
		castaway: { one: "náufrago", many: "náufragos", gender: "m" },
		"cinder-ghost": { one: "ánima de ceniza", many: "ánimas de ceniza", gender: "f" },
		"ghost-knight": { one: "caballero fantasma", many: "caballeros fantasma", gender: "m" },
	},
} satisfies PackTexts<"ghosts">;
