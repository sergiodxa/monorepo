/**
 * The texts of a style of floors in Rioplatense Spanish: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Los ríos de lava",
	note: "Si el piso burbujea, está por escupir fuego.",
	wound: "un chorro de lava",
	attacks: {},
	species: {},
} satisfies StyleTexts<"rivers">;
