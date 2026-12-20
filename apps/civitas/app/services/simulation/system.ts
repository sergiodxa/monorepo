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

/**
 * The steps of a tick after its scheduled events, in order: systems post requests to owners,
 * owners allocate supply to demand, money moves, systems react to what they were allocated, and
 * the engine publishes what changed. Every due system runs within one phase before the next.
 */
export const PHASES = ["declare", "allocate", "settle", "respond", "publish"] as const;

/** One step of a tick. */
export type Phase = (typeof PHASES)[number];

/** What a phase handler receives. */
export interface SystemContext {
	world: World;
}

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
	/** The system's work in each phase it takes part in, run on the ticks it is due. */
	phases: Partial<Record<Phase, (context: SystemContext) => void>>;
	/**
	 * Promises about the state this system owns, checked after every step of the property
	 * harness; a system lists them here and the harness picks them up with no other wiring.
	 */
	invariants?: ReadonlyArray<Invariant>;
}
