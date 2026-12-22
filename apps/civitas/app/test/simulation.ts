/**
 * Shared setup for the simulation's tests: a small seeded world and the starter city laid out
 * off its highway, so every behavioural test grows the same town and a failure in one reads
 * against the same map as the others. A refused setup command fails the test that ran it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";

import type { SimulationOptions } from "~/app/services/simulation/engine";
import type { StarterLayout } from "~/app/services/simulation/layouts";
import type { Scenario } from "~/app/services/simulation/scenario";
import type { WorldConfig } from "~/app/services/simulation/types";

import { Simulation } from "~/app/services/simulation/engine";
import * as layouts from "~/app/services/simulation/layouts";
import { DEFAULT_CONFIG } from "~/app/services/simulation/world";

/** A 48 by 32 map: small enough to run years in a test, large enough for the starter city. */
export const SMALL_WORLD: Partial<WorldConfig> = { seed: "civitas-tests", width: 48, height: 32 };

/** Settings a test overrides; a regional link, price or migration rule left out keeps its default. */
export interface WorldOverrides extends Omit<
	Partial<WorldConfig>,
	"connections" | "prices" | "migration"
> {
	connections?: Partial<WorldConfig["connections"]>;
	prices?: Partial<WorldConfig["prices"]>;
	migration?: Partial<WorldConfig["migration"]>;
}

/** A simulation on `SMALL_WORLD`, with any setting overridden. */
export function createSmallWorld(
	config: WorldOverrides = {},
	options: SimulationOptions & { scenario?: Scenario } = {},
): Simulation {
	return Simulation.create(
		{
			...SMALL_WORLD,
			...config,
			connections: { ...DEFAULT_CONFIG.connections, ...config.connections },
			prices: { ...DEFAULT_CONFIG.prices, ...config.prices },
			migration: { ...DEFAULT_CONFIG.migration, ...config.migration },
		},
		options,
	);
}

/** Lays out the starter city's streets and zones. */
export function layoutStarterCity(sim: Simulation): StarterLayout {
	return unwrap(layouts.layoutStarterCity(sim));
}

/** Places the starter city's generator and water pump beside the highway. */
export function buildStarterUtilities(sim: Simulation, layout = layouts.starterLayout(sim)) {
	unwrap(layouts.buildStarterUtilities(sim, layout));
}

/** Sum of every account's balance; constant, since money only moves between accounts. */
export function moneySupply(sim: Simulation): number {
	return Object.values(sim.world.data.accounts).reduce((sum, account) => sum + account.balance, 0);
}
