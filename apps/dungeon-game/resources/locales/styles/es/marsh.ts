/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "El pantano de hongos",
	note: "Los hongos gordos revientan. Pegales de lejos, cuando te convenga.",
	wound: "un hongo que reventó",
	attacks: {
		"cap-burst": "Estallido de esporas",
		"toad-tongue": "Lengüetazo",
		"toad-hop": "Salto pesado",
		"witch-sprout": "Brote",
		"witch-brew": "Caldo que cura",
		"witch-ladle": "Cucharón de caldo",
	},
	species: {
		"burst-cap": { one: "hongo explosivo", many: "hongos explosivos", gender: "m" },
		toad: { one: "sapo gigante", many: "sapos gigantes", gender: "m" },
		"marsh-witch": { one: "bruja del pantano", many: "brujas del pantano", gender: "f" },
	},
} satisfies StyleTexts<"marsh">;
