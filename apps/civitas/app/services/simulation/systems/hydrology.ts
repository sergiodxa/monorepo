/**
 * The hydrology system: as each month ends it moves water through the aquifers under the map,
 * rain soaking into open ground, mains leaking, wells drawing and the aquifers draining to the
 * river and estuary, and sets the river flow intakes share in the month ahead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Aquifer } from "../hydrology";
import type { System } from "../system";
import type { World } from "../world";

import { DAY, MONTH } from "../calendar";
import { isWater } from "../elevation";
import {
	BUENOS_AIRES_RIVER,
	headOf,
	MAINS_LEAKAGE_SHARE,
	rainRecharge,
	riverMonth,
	stepAquifer,
} from "../hydrology";
import { soilClass } from "../soil";

/**
 * Runs monthly in `declare`, before the climate draws the new month, so recharge and the river
 * follow the month that just ended. Wells' draw is the last closed meter month, a month behind.
 */
export const hydrology: System = {
	name: "hydrology",
	interval: MONTH,
	owns: ["aquifers", "river"],
	phases: {
		declare({ world }) {
			let { weather } = world.data;
			let days = MONTH / DAY;
			world.data.aquifers = stepAquifers(world, days);
			world.data.river = riverMonth(BUENOS_AIRES_RIVER, weather.rainfall, days);
			world.changes.push({
				type: "groundwater",
				aquifers: structuredClone(world.data.aquifers),
				river: { ...world.data.river },
			});
		},
	},
};

/**
 * Steps every aquifer, top first: the unconfined one takes the rain on open ground and the
 * mains' leaks, and each passes what leaks down, with the nitrate it carries, to the next.
 */
export function stepAquifers(world: World, days: number): Aquifer[] {
	let { aquifers, weather, meter, config } = world.data;
	let tileArea = config.tileSizeMeters ** 2;
	let heads = new Map(aquifers.map((aquifer) => [aquifer.id, headOf(aquifer, tileArea)]));
	let delivered = Object.values(meter.closed.waterByAccount).reduce((sum, m3) => sum + m3, 0);
	let leakIn = new Map<string, { water: number; nitrate: number }>();
	return aquifers.map((aquifer) => {
		let unconfined = aquifer.kind === "unconfined";
		let incoming = leakIn.get(aquifer.id) ?? { water: 0, nitrate: 0 };
		let flows = {
			rainRecharge: unconfined
				? rainRecharge(weather.rainfall, soakingTiles(world), tileArea, 1) / days
				: 0,
			urbanRecharge: unconfined ? (delivered * MAINS_LEAKAGE_SHARE) / days : 0,
			abstraction: (meter.closed.abstraction?.[aquifer.id] ?? 0) / days,
			leakageIn: incoming.water / days,
		};
		let lower = aquifer.leaksTo === undefined ? undefined : heads.get(aquifer.leaksTo.aquifer);
		let { aquifer: next, balance } = stepAquifer(
			aquifer,
			flows,
			days,
			tileArea,
			lower,
			incoming.nitrate,
		);
		if (aquifer.leaksTo !== undefined && balance.leakageOut > 0) {
			let concentration = next.storage > 0 ? next.nitrate / next.storage : 0;
			leakIn.set(aquifer.leaksTo.aquifer, {
				water: balance.leakageOut,
				nitrate: balance.leakageOut * concentration,
			});
		}
		return next;
	});
}

/**
 * Open land weighted by how much rain its soil lets through: a tile of loess counts 0.12, of
 * sand 0.3, so recharge follows the ground the city leaves open.
 */
export function soakingTiles(world: World): number {
	let { width, height } = world.data.config;
	let soaking = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let point = { x, y };
			if (isWater(world, point) || world.layers.transport.get(point) !== 0) continue;
			if (world.buildingAt(point) !== undefined) continue;
			soaking += soilClass(world.layers.soil.get(point)).infiltration;
		}
	}
	return soaking;
}

/** Tiles of land with neither a road nor a building on them, where rain can soak in. */
export function openTiles(world: World): number {
	let { width, height } = world.data.config;
	let open = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let point = { x, y };
			if (isWater(world, point) || world.layers.transport.get(point) !== 0) continue;
			if (world.buildingAt(point) === undefined) open++;
		}
	}
	return open;
}
