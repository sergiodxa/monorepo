/**
 * A small game saved by the running code: the starter city on a 64×64 map two months in. One is
 * kept per save version, so each later version proves it still loads and runs a real save of
 * every older shape rather than one rebuilt from today's world.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";

import type { WorldState } from "./types";

import { MONTH } from "./calendar";
import { Simulation } from "./engine";
import { buildStarterUtilities, layoutStarterCity } from "./layouts";

/** The same small game on every run of the same code, so a rewritten save changes only with it. */
export function sampleSave(): WorldState {
	let sim = Simulation.create({ seed: "civitas-saves", width: 64, height: 64 });
	let layout = unwrap(layoutStarterCity(sim));
	unwrap(buildStarterUtilities(sim, layout));
	sim.advanceTo(2 * MONTH);
	return sim.snapshot();
}

/** The file a version's sample save is kept in. */
export function sampleSaveName(version: number): string {
	return `v${version}.json.gz`;
}
