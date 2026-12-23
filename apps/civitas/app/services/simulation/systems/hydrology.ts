/**
 * The hydrology system: as each month ends it moves water through the aquifers under the map,
 * rain soaking into open ground, mains leaking, wells drawing and the aquifers draining to the
 * river and estuary, and sets the river flow intakes share in the month ahead, raised by what
 * the reservoirs release in a dry month and lowered by none, since they fill from what is left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GroundwaterQualityReport } from "../diagnostics";
import type { Point } from "../geometry";
import type { Aquifer } from "../hydrology";
import type { System } from "../system";
import type { GroundwaterStats } from "../types";
import type { World } from "../world";

import { DAY, MONTH } from "../calendar";
import { isWater } from "../elevation";
import { rectTiles } from "../geometry";
import { nitrateLoads, wellQuality } from "../groundwater";
import {
	BUENOS_AIRES_RIVER,
	headOf,
	MAINS_LEAKAGE_SHARE,
	rainRecharge,
	riverMonth,
	fullYieldHead,
	naturalHead,
	nitrateConcentration,
	stepAquifer,
	wellAquifer,
	withFallRate,
	yieldShareAtHead,
} from "../hydrology";
import { stepReservoirs } from "../reservoirs";
import { soilClass } from "../soil";
import { waterSources } from "../water-sources";

/**
 * Runs monthly in `declare`, before the climate draws the new month, so recharge and the river
 * follow the month that just ended. Wells' draw is the last closed meter month, a month behind.
 */
export const hydrology: System = {
	name: "hydrology",
	interval: MONTH,
	owns: ["aquifers", "river", "buildings.*.reservoir", "stats.groundwater", "groundwaterQuality"],
	phases: {
		declare({ world }) {
			let { weather } = world.data;
			let days = MONTH / DAY;
			world.data.aquifers = stepAquifers(world, days);
			let outlook = groundwaterOutlook(world);
			if (outlook === undefined) delete world.data.stats.groundwater;
			else world.data.stats.groundwater = outlook;
			world.report("groundwaterQuality", groundwaterReport(world));
			let river = riverMonth(BUENOS_AIRES_RIVER, weather.rainfall, days);
			let pumped = waterSources(world, river.allowance).river.capacity;
			world.data.river = stepReservoirs(world, river, pumped, days);
			world.changes.push({
				type: "groundwater",
				aquifers: structuredClone(world.data.aquifers),
				river: { ...world.data.river },
			});
		},
	},
};

/**
 * The water the wells draw after the month: its nitrate, where that comes from, and each well's
 * treatment card; null in a game whose groundwater is even.
 */
export function groundwaterReport(world: World): GroundwaterQualityReport | null {
	if (world.data.config.groundwater !== true) return null;
	let aquifer = wellAquifer(world.data.aquifers);
	if (aquifer === undefined) return null;
	let wells: GroundwaterQualityReport["wells"] = {};
	for (let building of world.buildings()) {
		let quality = wellQuality(world, building);
		if (quality !== null) wells[building.id] = quality;
	}
	return {
		nitrate: nitrateConcentration(aquifer),
		sources: aquifer.nitrateSources ?? { cesspits: 0, dumps: 0 },
		wells,
	};
}

/** Fall rates below this, metres a year, count as holding steady. */
const STEADY_RATE = 0.05;

/**
 * How the wells' aquifer stands after the month: its fall below its natural head, how fast, and
 * the years until wells yield less at that pace; undefined while the city has no wells.
 */
export function groundwaterOutlook(world: World): GroundwaterStats | undefined {
	let aquifer = wellAquifer(world.data.aquifers);
	if (aquifer === undefined) return undefined;
	let wells = world
		.buildings()
		.filter(
			(building) =>
				building.status === "operating" &&
				world.content.buildings[building.type]?.waterSource === "well",
		).length;
	if (wells === 0) return undefined;
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let head = headOf(aquifer, tileArea);
	let rate = aquifer.fallRate ?? 0;
	let room = head - fullYieldHead(aquifer);
	return {
		wells,
		fall: Math.max(0, naturalHead(aquifer, tileArea) - head),
		rate,
		years: rate > STEADY_RATE ? Math.max(0, room / rate) : null,
		share: yieldShareAtHead(aquifer, head),
	};
}

/**
 * Steps every aquifer, top first: the unconfined one takes the rain on open ground and the
 * mains' leaks, and each passes what leaks down, with the nitrate it carries, to the next. In a
 * game whose groundwater is fouled, the unconfined one also takes the nitrate cesspits and dumps
 * send down, and every aquifer below records those sources as its own.
 */
export function stepAquifers(world: World, days: number): Aquifer[] {
	let { aquifers, weather, meter, config } = world.data;
	let tileArea = config.tileSizeMeters ** 2;
	let heads = new Map(aquifers.map((aquifer) => [aquifer.id, headOf(aquifer, tileArea)]));
	let delivered = Object.values(meter.closed.waterByAccount).reduce((sum, m3) => sum + m3, 0);
	let leakIn = new Map<string, { water: number; nitrate: number }>();
	let surface = config.groundwater === true ? nitrateLoads(world) : undefined;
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
		let { aquifer: stepped, balance } = stepAquifer(
			aquifer,
			flows,
			days,
			tileArea,
			lower,
			incoming.nitrate +
				(unconfined && surface !== undefined ? (surface.cesspits + surface.dumps) * days : 0),
		);
		let head = heads.get(aquifer.id) ?? headOf(aquifer, tileArea);
		let next = withFallRate(stepped, head, headOf(stepped, tileArea), days);
		if (surface !== undefined) next.nitrateSources = { ...surface };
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
	let soaking = landSoaking(world);
	for (let { point } of world.layers.transport.nonFill()) {
		if (!isWater(world, point)) soaking -= soakingOf(world, point);
	}
	for (let building of world.buildings()) {
		for (let point of rectTiles(building)) {
			if (isWater(world, point) || world.layers.transport.get(point) !== 0) continue;
			soaking -= soakingOf(world, point);
		}
	}
	return soaking / INFILTRATION_SCALE;
}

/** Infiltration is summed in thousandths, so subtracting sealed tiles from the cached total is exact. */
const INFILTRATION_SCALE = 1_000;

/** Each world's soaking over all its land, with the ground revision it was summed at. */
const LAND_SOAKING = new WeakMap<World, { ground: number; soaking: number }>();

/**
 * Every land tile's infiltration in thousandths, summed once per change to the ground, so the
 * monthly figure costs the city's roads and buildings rather than the map's area.
 */
function landSoaking(world: World): number {
	let cached = LAND_SOAKING.get(world);
	if (cached?.ground === world.groundRevision) return cached.soaking;
	let { width, height } = world.data.config;
	let soaking = 0;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let point = { x, y };
			if (!isWater(world, point)) soaking += soakingOf(world, point);
		}
	}
	LAND_SOAKING.set(world, { ground: world.groundRevision, soaking });
	return soaking;
}

/** A tile's soil infiltration in thousandths. */
function soakingOf(world: World, point: Point): number {
	return Math.round(soilClass(world.layers.soil.get(point)).infiltration * INFILTRATION_SCALE);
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
