/**
 * The traps of a room, in the stone of its stratum: a plate with spikes that come up from it, and the
 * slits that arrows fly out of, each one with a moment that warns before it strikes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../sprite";
import type { Tiles } from "../tileset";

import { join } from "../tileset";

import { ironIn } from "./hazards/iron";
import { drawSlits } from "./hazards/slits";
import { drawSpikes } from "./hazards/spikes";

/** Draws the traps with the colors of a stratum's floor. */
export function drawHazards(palette: Palette): Tiles {
	let colors = ironIn(palette);
	return join(drawSpikes(colors), drawSlits(colors));
}

export { SLITS } from "./hazards/slits";
export { SPIKES } from "./hazards/spikes";
