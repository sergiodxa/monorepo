/**
 * Where each water source's water comes from and how much of its capacity it can give: this
 * month's share for the hourly flow, and the share a dry month leaves for developers' plans, so
 * the two read the river, the aquifer and the estuary the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building } from "./types";
import type { World } from "./world";

import { DAY, MONTH } from "./calendar";
import { isSea } from "./elevation";
import { rectEdgeNeighbors } from "./geometry";
import { BUENOS_AIRES_RIVER, firmRiverAllowance, wellAquifer, wellYieldShare } from "./hydrology";
import { capabilitiesOf } from "./technology";

/** Where a water producer's water comes from this month, and how much of its capacity it gets. */
export interface SourceShare {
	share: number;
	well: boolean;
}

/**
 * The share of its capacity each water source can be counted on for through a dry month: river
 * intakes share the river's firm allowance, wells yield what the aquifer allows today, and the
 * estuary is unlimited. Developers plan new buildings on these shares.
 */
export function firmWaterShare(world: World): (building: Building) => number {
	let days = MONTH / DAY;
	let firm = firmRiverAllowance(BUENOS_AIRES_RIVER, world.data.config.climate.months, days);
	let sources = waterSources(world, firm);
	return (building) => sources.factor(building).share;
}

/**
 * The month's limits on water sources: wells yield what the aquifer's head allows, the estuary
 * is unlimited, and river intakes share `allowance`, the river's this month unless given, in
 * proportion to their capacity.
 */
export function waterSources(
	world: World,
	allowance = world.data.river.allowance,
): {
	factor: (building: Building) => SourceShare;
	river: { allowance: number; capacity: number };
} {
	let aquifer = wellAquifer(world.data.aquifers);
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let wellShare = aquifer === undefined ? 0 : wellYieldShare(aquifer, tileArea);
	let sourceOf = (building: Building) => world.content.buildings[building.type]?.waterSource;
	let fromRiver = (building: Building) =>
		sourceOf(building) === "intake" &&
		!rectEdgeNeighbors(building).some((tile) => isSea(world, tile));
	let riverCapacity = 0;
	for (let building of world.buildings()) {
		if (building.status !== "operating" || !fromRiver(building)) continue;
		riverCapacity += capabilitiesOf(building, world.content).waterProduction ?? 0;
	}
	let riverShare = riverCapacity > 0 ? Math.min(1, allowance / riverCapacity) : 1;
	return {
		river: { allowance, capacity: riverCapacity },
		factor(building) {
			let source = sourceOf(building);
			if (source === "well") return { share: wellShare, well: true };
			if (source === "intake" && fromRiver(building)) return { share: riverShare, well: false };
			return { share: 1, well: false };
		},
	};
}
