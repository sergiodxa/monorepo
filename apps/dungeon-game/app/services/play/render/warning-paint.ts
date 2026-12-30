/**
 * The colors of what warns of a blow. Each warning has one of its own until the player picks one color for all
 * of them, which stays apart from the floor for whoever finds the usual ones hard to tell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WarningColor } from "../options";

/** The two moments of a warning in each color a player can pick, far apart in brightness as well. */
const PAINTS: Readonly<Record<Exclude<WarningColor, "usual">, { coming: string; late: string }>> = {
	blue: { coming: "#e0f0ff", late: "#24c4ff" },
	white: { coming: "#a8a8bc", late: "#ffffff" },
};

/** The paint of a warning in the color the player picked, or its usual one. A late one is about to hit. */
export function warningPaint(
	picked: WarningColor | undefined,
	usual: string,
	isLate = true,
): string {
	if (picked === undefined || picked === "usual") return usual;
	return PAINTS[picked][isLate ? "late" : "coming"];
}
