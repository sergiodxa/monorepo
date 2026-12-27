/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "El Telar",
	note: "Las telarañas te frenan. Cortalas o quemalas antes de pelear.",
	wound: "las telarañas del Telar",
	attacks: {
		"brood-drop": "Caída",
		"brood-nip": "Mordisquito",
		"mantis-stance": "Postura de espera",
		"mantis-scythe": "Guadaña",
		"mantis-cross": "Primer tajo cruzado",
		"mantis-return": "Segundo tajo cruzado",
		"weaver-cocoon": "Capullo de seda",
		"weaver-thread": "Hilo pegajoso",
	},
	species: {
		spiderling: { one: "cría de araña", many: "crías de araña", gender: "f" },
		mantis: { one: "mantis", many: "mantis", gender: "f" },
		weaver: { one: "tejedora", many: "tejedoras", gender: "f" },
	},
} satisfies StyleTexts<"loom">;
