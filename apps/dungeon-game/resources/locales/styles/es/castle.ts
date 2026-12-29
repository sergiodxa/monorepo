/**
 * The texts of the Cursed Castle in Rioplatense Spanish: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Castillo maldito",
	note: "Las arañas de luces siguen prendidas, y las cadenas son muy viejas.",
	wound: "una araña de luces que se cayó",
	attacks: {
		gauntlet: "Guantelete volador",
		"armor-push": "Empujón",
		"page-of-fire": "Página de fuego",
		"page-of-ice": "Página de hielo",
		"page-of-wind": "Página de viento",
		"vampire-glide": "Vuelo rasante",
		"vampire-mist": "Niebla",
		"dark-bolts": "Dardos oscuros",
		"mage-smoke": "Humo",
		"rider-charge": "Cabalgata",
		"lantern-head": "Cabeza de farol",
		"blind-ride": "Cabalgata a ciegas",
	},
	species: {
		"empty-armor": { one: "armadura vacía", many: "armaduras vacías", gender: "f" },
		"spell-book": { one: "libro de hechizos", many: "libros de hechizos", gender: "m" },
		vampire: { one: "vampiro", many: "vampiros", gender: "m" },
		"dark-mage": { one: "mago oscuro", many: "magos oscuros", gender: "m" },
		"headless-rider": { one: "jinete sin cabeza", many: "jinetes sin cabeza", gender: "m" },
	},
} satisfies StyleTexts<"castle">;
