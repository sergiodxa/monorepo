/**
 * The contract every simulation system implements: a name, how often it runs, and a step that
 * reads and writes the world. The engine runs systems in a fixed order, each on its own interval,
 * so a monthly budget never pays the cost of an hourly network update.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

/** One periodic rule of the simulation. */
export interface System {
	/** Unique, and the name of the random stream the system draws from. */
	name: string;
	/** Simulated minutes between runs; it runs whenever the clock is a multiple of it. */
	interval: number;
	run(world: World): void;
}
