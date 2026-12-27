/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "La guarida del lobo",
	note: "La nieve honda se traga tus pasos. Acercate por la espalda.",
	wound: "la nieve de la guarida",
	attacks: {
		"berserk-axe": "Hachazo",
		"berserk-again": "Revés",
		"giant-stomp": "Pisotón",
		"giant-block": "Bloque de hielo",
		"raven-dive": "Picada",
	},
	species: {
		berserker: { one: "berserker", many: "berserkers", gender: "m" },
		"ice-giant": { one: "gigante de hielo", many: "gigantes de hielo", gender: "m" },
		raven: { one: "cuervo", many: "cuervos", gender: "m" },
	},
} satisfies StyleTexts<"lair">;
