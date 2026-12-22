/**
 * What a car costs to drive one km in the city, the number every system that prices a commute
 * reads, so land rents, households' choices and fuel spending agree on one figure. It is the
 * running cost plus the repairs the city's worn pavement adds on average.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { networkPotholeCostPerKm } from "./road-wear";

/** A car's running cost per km on sound pavement, in currency units. */
export const CAR_RUNNING_COST_PER_KM = 0.25;

/** A car's cost per km in `world` today, in currency units: running cost plus pothole repairs. */
export function carCostPerKm(world: World): number {
	return CAR_RUNNING_COST_PER_KM + networkPotholeCostPerKm(world);
}
