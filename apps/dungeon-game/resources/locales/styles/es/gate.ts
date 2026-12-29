/**
 * The texts of the Gate of Demons in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Puerta de los demonios",
	note: "Si un glifo rojo se prende abajo tuyo, salí de ahí.",
	wound: "una columna de fuego",
	attacks: {
		"bomb-fuse": "Mecha encendida",
		"pale-thread": "Hilo pálido",
		"succubus-claws": "Garras",
		"imp-ring": "Anillo de fuego",
		"demon-claws": "Garras enormes",
		"cerberus-bite": "Primera cabeza: mordida",
		"cerberus-fire": "Segunda cabeza: fuego",
		"cerberus-howl": "Tercera cabeza: aullido",
	},
	species: {
		"live-bomb": { one: "bomba viviente", many: "bombas vivientes", gender: "f" },
		succubus: { one: "súcubo", many: "súcubos", gender: "f" },
		"greater-demon": { one: "demonio mayor", many: "demonios mayores", gender: "m" },
		cerberus: { one: "cerbero", many: "cerberos", gender: "m" },
	},
} satisfies StyleTexts<"gate">;
