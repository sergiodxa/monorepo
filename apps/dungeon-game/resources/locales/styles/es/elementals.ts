/**
 * The names of the elementals that fight on their own and of their attacks in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		sink: "Desde la sombra",
		"shadow-claws": "Garras",
		"stone-row": "Fila de piedras",
		"earth-fists": "Puños",
		mending: "Remiendo",
		flash: "Destello",
		"light-column": "Columna de luz",
		gale: "Vendaval",
		gust: "Ráfagas",
		surge: "Ola",
		undertow: "Desde abajo",
		"ember-run": "Embestida",
		"ember-fists": "Puños de fuego",
		"arc-leap": "Salto",
		"second-leap": "Segundo salto",
		thunderbolt: "Rayo",
		splinters: "Astillas de hielo",
		"ice-fists": "Puños de hielo",
	},
	species: {
		"wild-shadow": { one: "elemental de sombra", many: "elementales de sombra", gender: "m" },
		"wild-earth": { one: "elemental de tierra", many: "elementales de tierra", gender: "m" },
		"wild-light": { one: "elemental de luz", many: "elementales de luz", gender: "m" },
		"wild-air": { one: "elemental de aire", many: "elementales de aire", gender: "m" },
		"wild-water": { one: "elemental de agua", many: "elementales de agua", gender: "m" },
		"wild-fire": { one: "elemental de fuego", many: "elementales de fuego", gender: "m" },
		"wild-thunder": { one: "elemental de trueno", many: "elementales de trueno", gender: "m" },
		"wild-ice": { one: "elemental de hielo", many: "elementales de hielo", gender: "m" },
	},
} satisfies PackTexts<"elementals">;
