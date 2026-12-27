/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "La ciudad de bronce",
	note: "Ahí el piso se mueve solo. Fijate a dónde te lleva.",
	wound: "las máquinas de la ciudad de bronce",
	attacks: {
		"gear-one": "Primer golpe",
		"gear-two": "Segundo golpe",
		"gear-three": "Tercer golpe",
		"bronze-leap": "Salto por los dos lados",
		"owl-beam": "Haz de luz",
		"bronze-quill": "Pluma de bronce",
	},
	species: {
		"bronze-hound": { one: "perro de bronce", many: "perros de bronce", gender: "m" },
		automaton: { one: "autómata", many: "autómatas", gender: "m" },
		"bronze-owl": { one: "búho de bronce", many: "búhos de bronce", gender: "m" },
	},
} satisfies StyleTexts<"bronze">;
