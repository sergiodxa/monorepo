/**
 * The texts of the Temple of Serpents in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Templo de las serpientes",
	note: "Si se encienden los ojos de una cabeza de piedra, salí de su fila.",
	wound: "el veneno del templo",
	attacks: {
		"lamia-tail": "Coletazo",
		"lamia-coil": "Abrazo",
		"basilisk-gaze": "Mirada",
		"gorgon-gaze": "Mirada",
	},
	species: {
		lamia: { one: "lamia", many: "lamias", gender: "f" },
		basilisk: { one: "basilisco", many: "basiliscos", gender: "m" },
		gorgon: { one: "gorgona", many: "gorgonas", gender: "f" },
	},
} satisfies StyleTexts<"serpents">;
