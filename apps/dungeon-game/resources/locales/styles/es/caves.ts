/**
 * The names of the monsters of the caves and of their attacks in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		hop: "Salto aplastante",
		gnaw: "Dentellada",
		jab: "Puntazo",
		"rope-snare": "Lazo",
		topple: "Caída de frente",
		gaze: "Rayo",
		"wild-flame": "Llama salvaje",
		"bone-shield": "Escudo de huesos",
		"grave-cold": "Frío de tumba",
		"rat-rush": "Mordida",
		"second-bite": "Segunda mordida",
	},
	species: {
		slime: { one: "slime", many: "slimes", gender: "m" },
		rat: { one: "rata", many: "ratas", gender: "f" },
		kobold: { one: "kobold", many: "kobolds", gender: "m" },
		zombie: { one: "zombi", many: "zombis", gender: "m" },
		"wandering-eye": { one: "ojo errante", many: "ojos errantes", gender: "m" },
		"goblin-mage": { one: "goblin mago", many: "goblins magos", gender: "m" },
		"skeleton-mage": { one: "esqueleto mago", many: "esqueletos magos", gender: "m" },
		"giant-rat": { one: "rata gigante", many: "ratas gigantes", gender: "f" },
	},
} satisfies PackTexts<"caves">;
