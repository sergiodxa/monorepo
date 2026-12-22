/**
 * Starts from a stored world: a saved state checked against every promise the engine keeps
 * before a game begins from it. A scenario editor's capture, or a large city shipped as a file,
 * plays only once it passes, so a hand-edited state can never start a broken game.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { SimulationOptions } from "./engine";
import type { SavedWorldState } from "./types";
import type { World } from "./world";

import { Simulation } from "./engine";
import { allInvariants } from "./invariants";
import { malformedFields } from "./save-shape";
import { migrateState, missingFields, repairState } from "./world";

/** Why a stored world cannot start a game, naming the invariant or reference it breaks. */
export class WorldInvalid extends Error {
	/** The broken invariant's name, or `references` for an id that names nothing. */
	readonly invariant: string;

	constructor(invariant: string, message: string) {
		super(`${invariant}: ${message}`);
		this.name = "WorldInvalid";
		this.invariant = invariant;
	}
}

/**
 * Checks a live world: every registered invariant at this moment, then every id the state
 * refers to. Returns the first problem found, or null for a world a game may start from.
 */
export function checkWorld(world: World): WorldInvalid | null {
	for (let invariant of allInvariants()) {
		let [found] = invariant.watch(world)(world);
		if (found !== undefined) return new WorldInvalid(invariant.name, found);
	}
	let [dangling] = danglingReferences(world);
	return dangling === undefined ? null : new WorldInvalid("references", dangling);
}

/**
 * Restores `state`, migrated to the current shape with what its version promises filled in. A
 * state still lacking a field, or holding one of the wrong kind, is refused as `shape`; the
 * simulation resumes exactly where the state was saved.
 */
export function restoreState(
	state: SavedWorldState,
	options: SimulationOptions = {},
): Result<Simulation, WorldInvalid> {
	let repaired = repairState(migrateState(structuredClone(state)));
	let [missing] = missingFields(repaired);
	if (missing !== undefined) {
		return failure(new WorldInvalid("shape", `the save lacks ${missing}`));
	}
	let [malformed] = malformedFields(repaired);
	if (malformed !== undefined) {
		return failure(new WorldInvalid("shape", `the save's ${malformed}`));
	}
	return success(Simulation.restore(repaired, options));
}

/** Restores `state` as `restoreState` does, then checks it with `checkWorld`. */
export function startFromState(
	state: SavedWorldState,
	options: SimulationOptions = {},
): Result<Simulation, WorldInvalid> {
	let restored = restoreState(state, options);
	if (isFailure(restored)) return restored;
	let sim = restored.data;
	let problem = checkWorld(sim.world);
	return problem === null ? success(sim) : failure(problem);
}

/** Every id the state names that it lacks: owners, scheduled buildings, territories, the player. */
function danglingReferences(world: World): string[] {
	let { data } = world;
	let found: string[] = [];
	if (data.governments[data.player.government] === undefined) {
		found.push(`the player acts as ${data.player.government}, which the state lacks`);
	}
	for (let building of world.buildings()) {
		if (data.accounts[building.owner] === undefined) {
			found.push(`${building.id} is owned by ${building.owner}, which the state lacks`);
		}
	}
	for (let event of data.events) {
		if (data.buildings[event.building] === undefined) {
			found.push(`an event at minute ${event.at} names ${event.building}, which the state lacks`);
		}
	}
	for (let territory of Object.keys(data.population)) {
		if (data.territories[territory] === undefined) {
			found.push(`residents live in ${territory}, which the state lacks`);
		}
	}
	return found;
}
