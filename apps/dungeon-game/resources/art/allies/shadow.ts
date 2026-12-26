/**
 * The shadow, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

/** How the shadow looks. */
export const SHADOW_LOOK = {
	light: "#d890f8",
	face: {
		palette: { o: "#1c0c30", P: "#8c5cc8", V: "#50308c", K: "#2e1854", x: "#f0b0ff" },
		grid: ["o......o", "Vo....oV", "oVooooVo", "oPVVVVKo", "oVxVVxKo", "oVVxxVKo", ".oVKKKo."],
	},
	creature: "shadow",
} as const satisfies AllyLook;
