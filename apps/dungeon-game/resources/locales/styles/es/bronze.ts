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
	attacks: {},
	species: {},
} satisfies StyleTexts<"bronze">;
