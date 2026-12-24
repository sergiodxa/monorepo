/**
 * A river reservoir from above: water inside its earth bank, drawn the same at every zoom because its water
 * level is what the player reads on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "~/app/services/simulation/types";

import type { Box } from "./drawing";

/**
 * A river reservoir as water inside its earth embankment, the water's edge drawn further in the
 * emptier it is, so a drought shows on the map as a widening dry shore.
 */
export function drawBasin(
	context: CanvasRenderingContext2D,
	box: Box,
	building: Building,
	zoom: number,
) {
	let bank = Math.max(1, Math.min(box.width, box.height) * 0.04, zoom * 0.6);
	context.fillStyle = EMBANKMENT;
	context.fillRect(box.x, box.y, box.width, box.height);
	let inner = {
		x: box.x + bank,
		y: box.y + bank,
		width: box.width - bank * 2,
		height: box.height - bank * 2,
	};
	context.fillStyle = DRY_SHORE;
	context.fillRect(inner.x, inner.y, inner.width, inner.height);
	let fill = building.reservoir === undefined ? 1 : fullness(building.reservoir);
	let shore = (Math.min(inner.width, inner.height) / 2) * (1 - Math.sqrt(fill)) * 0.9;
	if (fill <= 0) return;
	context.fillStyle = RESERVOIR_WATER;
	context.fillRect(
		inner.x + shore,
		inner.y + shore,
		inner.width - shore * 2,
		inner.height - shore * 2,
	);
}

/** The share of its capacity a reservoir holds, from 0 to 1; an empty-capacity one reads as full. */
export function fullness(reservoir: { capacity: number; stored: number }): number {
	if (reservoir.capacity <= 0) return 1;
	return Math.min(1, Math.max(0, reservoir.stored / reservoir.capacity));
}

/** The earth bank ringing a reservoir. */
const EMBANKMENT = "#8d8160";

/** The mud a falling reservoir bares inside its bank. */
const DRY_SHORE = "#b8a57c";

/** A reservoir's water, a shade apart from the river's so the work reads as built. */
export const RESERVOIR_WATER = "#3f7fae";
