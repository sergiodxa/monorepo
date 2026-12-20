/**
 * The contract every simulation system implements: a name, how often it runs, and a step that
 * reads and writes the world. The engine runs systems in a fixed order, each on its own interval,
 * so a monthly budget never pays the cost of an hourly network update.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Invariant } from "./invariants";
import type { World } from "./world";

/** One periodic rule of the simulation. */
export interface System {
	/** Unique, and the name of the random stream the system draws from. */
	name: string;
	/** Simulated minutes between runs; it runs whenever the clock is a multiple of it. */
	interval: number;
	/**
	 * The state the system alone writes, as dotted paths into the saved world where `*` stands for
	 * any record key. Every other part of the engine reads these slices and never writes them.
	 */
	owns: ReadonlyArray<string>;
	run(world: World): void;
	/**
	 * Promises about the state this system owns, checked after every step of the property
	 * harness; a system lists them here and the harness picks them up with no other wiring.
	 */
	invariants?: ReadonlyArray<Invariant>;
}
