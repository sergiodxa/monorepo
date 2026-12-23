/**
 * How much traffic a city's peak hour holds and how roads slow under it, by the `traffic`
 * setting: `calibrated` counts errands, school runs and vans besides commutes, queues past
 * capacity and drives longer trips; `light` keeps the commute-only model older saves played.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

/** The share of commuters who drive under the light model, at any distance. */
export const LIGHT_CAR_SHARE = 0.6;

/** Errands, school runs and business trips in the morning peak, over the commutes alone. */
export const OTHER_PEAK_TRIPS = 1.3;

/** The share of the morning peak's passenger-car units that vans and trucks make. */
export const FREIGHT_PEAK_SHARE = 0.12;

/**
 * Extra free-flow times per unit of traffic over capacity: a road loaded past what it carries
 * queues, so its time grows steadily with the excess, at twice capacity about three free times.
 */
export const QUEUE_SLOPE = 2;

/**
 * The distance, in km, over which walking and cycling fade: past a few km most people who could
 * walk or cycle a short commute take the car.
 */
export const ACTIVE_RANGE_KM = 4;

/** Whether `world` runs the calibrated model. */
export function calibrated(world: World): boolean {
	return world.data.config.settings.traffic === "calibrated";
}

/** Peak-hour cars per commuter car: other trips and vans on top of commutes when calibrated. */
export function peakFactor(world: World): number {
	return calibrated(world) ? OTHER_PEAK_TRIPS / (1 - FREIGHT_PEAK_SHARE) : 1;
}

/** The slope of delay past capacity for `world`'s roads; 0 keeps the plain BPR curve. */
export function queueSlope(world: World): number {
	return calibrated(world) ? QUEUE_SLOPE : 0;
}

/**
 * The share of commuters on a trip of `km` who drive: a fixed share under the light model; when
 * calibrated, short trips keep that share and longer ones drive more as walking and cycling fade.
 */
export function carShareAt(world: World, km: number): number {
	if (!calibrated(world) || !Number.isFinite(km)) return LIGHT_CAR_SHARE;
	return 1 - (1 - LIGHT_CAR_SHARE) * Math.exp(-Math.max(0, km) / ACTIVE_RANGE_KM);
}
