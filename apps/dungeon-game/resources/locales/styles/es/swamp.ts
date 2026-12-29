/**
 * The texts of the Swamp in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Ciénaga",
	note: "Cuando una burbuja tiembla, alejate, o reventala antes cerca de ellos.",
	wound: "el gas de la ciénaga",
	attacks: {
		"lizardman-lunge": "Estocada de lanza",
		"lizardman-advance": "Avance",
		"lizardman-tail": "Coletazo",
		"fishman-leap": "Salto con arpón",
		"octopus-ink": "Tinta",
		"kappa-slap": "Palmada en el piso",
		"kappa-roll": "Caparazón rodante",
	},
	species: {
		lizardman: { one: "hombre lagarto", many: "hombres lagarto", gender: "m" },
		fishman: { one: "hombre pez", many: "hombres pez", gender: "m" },
		octopus: { one: "pulpo", many: "pulpos", gender: "m" },
		kappa: { one: "kappa", many: "kappas", gender: "m" },
	},
} satisfies StyleTexts<"swamp">;
