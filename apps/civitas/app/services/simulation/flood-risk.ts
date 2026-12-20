/**
 * The flood-risk map: for each tile, the water depth a 10-year and a 100-year storm or surge
 * would leave there, the deeper of the two. It is derived from the map and the hazard table,
 * never saved, and rebuilt only when the world's tiles or buildings changed since the last read.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FloodedTile } from "./flood";
import type { HazardKind, HazardProfile } from "./hazards";
import type { World } from "./world";

import { BUENOS_AIRES_HAZARDS, returnLevel } from "./hazards";
import { floodOf } from "./systems/hazards";

/** Depths in metres by tile index (`y × width + x`), 0 where the water would not reach. */
export interface FloodRisk {
	width: number;
	height: number;
	/** The deepest water a hazard seen once a decade on average would leave. */
	tenYear: Float32Array;
	/** The deepest water a hazard seen once a century on average would leave. */
	hundredYear: Float32Array;
}

/** The return periods the map shows, in years. */
export const RISK_PERIODS = { tenYear: 10, hundredYear: 100 } as const;

/** The hazard kinds that flood, and so the ones the map covers. */
const FLOODING: ReadonlyArray<HazardKind> = ["storm", "surge"];

/** The last map built for each world, with the world revision it was built at. */
const CACHE = new WeakMap<World, { revision: number; risk: FloodRisk }>();

/**
 * The world's flood-risk map, all zeros when the game's hazards are off. Repeated reads with no
 * tile or building change in between return the same object.
 */
export function floodRisk(world: World): FloodRisk {
	let cached = CACHE.get(world);
	if (cached !== undefined && cached.revision === world.revision) return cached.risk;
	let { width, height, settings } = world.data.config;
	let risk: FloodRisk = {
		width,
		height,
		tenYear: new Float32Array(width * height),
		hundredYear: new Float32Array(width * height),
	};
	if (settings.hazards !== "off") {
		for (let profile of BUENOS_AIRES_HAZARDS) {
			if (!FLOODING.includes(profile.kind)) continue;
			deepen(risk.tenYear, width, designFlood(world, profile, RISK_PERIODS.tenYear));
			deepen(risk.hundredYear, width, designFlood(world, profile, RISK_PERIODS.hundredYear));
		}
	}
	CACHE.set(world, { revision: world.revision, risk });
	return risk;
}

/** The flood of the hazard whose magnitude returns once every `years`, at its mean duration. */
function designFlood(world: World, profile: HazardProfile, years: number): FloodedTile[] {
	let magnitude = returnLevel(profile, years);
	let duration = (profile.duration.min + profile.duration.max) / 2;
	return floodOf(world, { kind: profile.kind, start: 0, magnitude, duration });
}

/** Raises each flooded tile's depth in `depths` to the new flood's where it is deeper. */
function deepen(depths: Float32Array, width: number, flooded: ReadonlyArray<FloodedTile>) {
	for (let tile of flooded) {
		let index = tile.y * width + tile.x;
		depths[index] = Math.max(depths[index] ?? 0, tile.depth);
	}
}
