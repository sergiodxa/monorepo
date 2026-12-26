/**
 * The being of air, drawn as a creature of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

/** How the being of air looks. */
export const AIR_ELEMENTAL_LOOK = {
	light: "#b8ffd8",
	face: {
		palette: { o: "#1c4a44", a: "#e0fff0", b: "#98e8c4", c: "#4ca890", x: "#e8ffb0" },
		grid: ["oo..o...", "oaoobo.o", ".oabbobo", "oabbbbco", "obxooxco", "obooooco", ".obbcco."],
	},
	creature: "air-elemental",
} as const satisfies AllyLook;
