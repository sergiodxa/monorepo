/**
 * The overlays whose maps the engine draws on request: flood depths and land value. A city that
 * arrives with one of them already on, resumed or loaded, needs its own map asked for at once,
 * since the map of the city shown before belongs to another world.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Overlays } from "./renderer";

/** An overlay drawn from a map the engine sends, named by the feature that answers it. */
export type OverlayMap = "flood-risk" | "land-value";

/** The engine maps the overlays on show need, among those this engine version can answer. */
export function overlayMaps(overlays: Overlays, features: ReadonlySet<string>): OverlayMap[] {
	let maps: OverlayMap[] = [];
	if (overlays.flood === true && features.has("flood-risk")) maps.push("flood-risk");
	if (overlays.landValue === true && features.has("land-value")) maps.push("land-value");
	return maps;
}
