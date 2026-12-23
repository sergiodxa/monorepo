/**
 * How far below the ground the water wells draw stands, from the aquifer the engine's wells pump
 * and the tile's height, for the groundwater overlay and the inspector. The engine owns the
 * aquifer; the page only reads its head, which every tile under the aquifer shares.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aquifer } from "~/app/services/simulation/hydrology";

import { rectContains } from "~/app/services/simulation/geometry";
import { headOf, wellAquifer } from "~/app/services/simulation/hydrology";

import type { WorldView } from "./view";

import { elevationAt } from "./relief";

/** The aquifer whose water a well on the surface reaches, with the height its water stands at. */
export interface WaterTable {
	aquifer: Aquifer;
	head: number;
}

/** The aquifer wells pump and the height its water rises to in them, or null on a map with none. */
export function waterTable(view: WorldView): WaterTable | null {
	let aquifer = wellAquifer(view.aquifers);
	if (aquifer === undefined) return null;
	return { aquifer, head: headOf(aquifer, view.tileSizeMeters ** 2) };
}

/**
 * Metres from the ground down to the water table at `tile`; zero or less where the water stands
 * at the surface. Null off the aquifer.
 */
export function depthToWater(
	view: WorldView,
	table: WaterTable,
	x: number,
	y: number,
): number | null {
	if (!table.aquifer.extent.some((rect) => rectContains(rect, { x, y }))) return null;
	return elevationAt(view, x, y) - table.head;
}
