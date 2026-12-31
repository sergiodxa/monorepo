/**
 * The colors of the icons of what is worn, by its material.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MATERIALS } from "../hero";

import { EDGE } from "../icon-lines";

/** The palette of each material from its lightest color to its darkest, leather being the one a bitmap starts with. */
export function inMaterials(tones: typeof MATERIALS) {
	let of = ([n, m, M, q]: (typeof MATERIALS)[keyof typeof MATERIALS]) => ({ o: EDGE, n, m, M, q });
	return {
		default: of(tones.leather),
		leather: {},
		iron: of(tones.iron),
		steel: of(tones.steel),
		orichalcum: of(tones.orichalcum),
	};
}
