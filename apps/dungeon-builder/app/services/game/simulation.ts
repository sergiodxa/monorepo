/**
 * The dungeon and everything that happens in it. The same seed and the same orders always play the same
 * dungeon, so it runs in a test, in a worker or behind a screen alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { SavedGame } from "./saved-game";
import type { State } from "./state";
import type { GameEvent, Order, Refusal, World } from "./types";

import { moveAnimas, runCore } from "./animas";
import { awaitGroups } from "./arrivals";
import { raiseBroods } from "./brood";
import { endVisits, playBand } from "./groups";
import { playGuard } from "./monsters";
import { checkOrder, costOf, followOrder } from "./orders";
import { loadState, saveState } from "./saved-game";
import { spread } from "./spacing";
import { createState } from "./state";
import { rearmTraps } from "./traps";
import { playVisitor } from "./visitors";

/** One floor, played a step at a time. */
export class Simulation {
	readonly seed: string;
	/** What the rules remember, for a test that sets a scene up by hand. */
	protected readonly state: State;

	/** Starts a new dungeon, or takes up one whose memory was already restored. */
	constructor(seed: string, state: State = createState(seed)) {
		this.seed = seed;
		this.state = state;
	}

	/**
	 * Opens a saved game, which goes on exactly as the one it came from. It fails for data that is broken,
	 * that the rules could not have left like that, or that belongs to another version.
	 */
	static load(saved: unknown): Result<Simulation, Error> {
		let loaded = loadState(saved);
		if (isFailure(loaded)) return loaded;
		return success(new Simulation(loaded.data.seed, loaded.data.state));
	}

	/**
	 * The whole game as plain JSON, which can be asked for between any two steps and leaves it as it was.
	 * Events still to be taken are left out, so take them first.
	 */
	save(): SavedGame {
		return saveState(this.seed, this.state);
	}

	/** The dungeon as it is now. It is always the same object, so it can be kept and read after each step. */
	get world(): World {
		return this.state.world;
	}

	/** Says why an order cannot be followed now, or null when it can. It changes nothing. */
	check(order: Order): Refusal | null {
		return checkOrder(this.state, order);
	}

	/** Follows an order and pays for it, or answers why not and leaves everything as it was. */
	order(order: Order): Refusal | null {
		return followOrder(this.state, order);
	}

	/** What an order costs in éter; negative when it gives some back. */
	cost(order: Order): number {
		return costOf(this.state, order);
	}

	/** Advances the dungeon one step. */
	step(): void {
		let { state } = this;
		state.world.step += 1;
		rearmTraps(state);
		raiseBroods(state);
		awaitGroups(state);
		for (let band of state.world.groups) playBand(state, band);
		for (let visitor of state.world.adventurers)
			if (visitor.health > 0) playVisitor(state, visitor);
		for (let guard of state.world.monsters) if (guard.health > 0) playGuard(state, guard);
		spread(state);
		moveAnimas(state);
		runCore(state);
		endVisits(state);
	}

	/** Hands over what happened since the last call, in order. */
	takeEvents(): GameEvent[] {
		return this.state.events.splice(0);
	}
}
