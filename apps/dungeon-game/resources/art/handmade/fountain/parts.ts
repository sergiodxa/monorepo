/**
 * The materials of the fountain, and the ice over them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Material, Relief } from "../sculpture";

import { grain } from "../../sketch";
import { worked } from "../sculpture";

/** What the fountain is made of. */
export const MATERIALS = {
	marble: ["#33384e", "#545b74", "#7a8299", "#a2aabc", "#cad0da", "#f0f3f6"],
	ice: ["#2a5a86", "#3f82ae", "#62aad0", "#94d0e8", "#c8eef8", "#ffffff"],
	clay: ["#38201e", "#5e342a", "#8a4e38", "#b06e4c", "#d0966c", "#ecc49a"],
	dark: ["#0a0c18", "#0f1220", "#151929", "#1c2133", "#242a3e", "#2e354b"],
} as const satisfies Record<string, Material>;

/** Ice, with the light that goes through it in streaks. */
export function frozen(relief: Relief): Relief {
	return worked(
		relief,
		(x, y, light) => light * 0.75 + 0.2 + (grain(x >> 1, y >> 3, 33) > 0.72 ? 0.16 : 0),
	);
}
