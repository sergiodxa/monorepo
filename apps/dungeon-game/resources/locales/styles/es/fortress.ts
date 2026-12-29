/**
 * The texts of the Orc Fortress in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Fortaleza de los orcos",
	note: "Un brasero cae para el lado al que lo empuja el golpe.",
	wound: "las brasas de un brasero",
	attacks: {
		chop: "Hachazo",
		shove: "Empujón de escudo",
		"heavy-bolt": "Virote pesado",
		"trunk-slam": "Golpe de tronco",
		"torn-stone": "Piedra arrancada",
		"smith-stomp": "Pisotón",
	},
	species: {
		orc: { one: "orco", many: "orcos", gender: "m" },
		"orc-crossbow": { one: "orco ballestero", many: "orcos ballesteros", gender: "m" },
		ogre: { one: "ogro", many: "ogros", gender: "m" },
		"common-cyclops": { one: "cíclope de la forja", many: "cíclopes de la forja", gender: "m" },
	},
} satisfies StyleTexts<"fortress">;
