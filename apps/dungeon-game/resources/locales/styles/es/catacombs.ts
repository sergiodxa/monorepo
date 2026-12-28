/**
 * The texts of the Catacombs in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Catacumbas",
	note: "Si pisás una calavera tallada, salí antes de que se cierre.",
	wound: "los huesos de las catacumbas",
	attacks: {
		"ghoul-leap": "Salto",
		"hand-grab": "Agarre",
		"grave-cold": "Frío de tumba",
		"bone-shield": "Escudo de huesos",
		topple: "Caída de frente",
	},
	species: {
		ghoul: { one: "necrófago", many: "necrófagos", gender: "m" },
		"crawling-hand": { one: "mano reptante", many: "manos reptantes", gender: "f" },
		zombie: { one: "zombi", many: "zombis", gender: "m" },
		"skeleton-mage": { one: "esqueleto mago", many: "esqueletos magos", gender: "m" },
	},
} satisfies StyleTexts<"catacombs">;
