/**
 * A foe that rose again. Its figure is the one it had, so only its face for the status and its light are here:
 * a skull with the pale fire that holds it up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyLook } from "./look";

/** How a raised foe looks. */
export const RAISED_LOOK = {
	light: "#58f0c0",
	face: {
		palette: { o: "#0e2228", s: "#58f0c0", S: "#1c9c80", b: "#e4e8d0", B: "#98a890" },
		grid: ["s..ss..s", ".sSoSSs.", "SobbbbSs", "obsbbsBo", "obbooBBo", ".obbbBo.", ".obobBo."],
	},
} as const satisfies AllyLook;
