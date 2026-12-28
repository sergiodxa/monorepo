/**
 * The traps. Each goes off under one adventurer and then takes a while to be ready again, so a large group
 * uses it up and those behind walk past.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { State, Visitor } from "./state";

import { SPIKES, STICKY } from "./balance";
import { placeOf, wound } from "./combat";
import { steps, tileOf } from "./state";

/** Passes one step for the traps that are not ready. */
export function rearmTraps(state: State): void {
	for (let index of state.traps) {
		let piece = state.world.tiles[index]?.piece;
		if (piece && piece.rearm > 0) piece.rearm -= 1;
	}
}

/** Whether a tile has a trap that would go off now. */
export function isReady(state: State, tile: number): boolean {
	let piece = state.world.tiles[tile]?.piece;
	return piece?.rearm === 0 && (piece.id === "spikes" || piece.id === "sticky");
}

/** Sets off the trap an adventurer has just stepped on. A thief sees it and steps around it. */
export function springTrap(state: State, visitor: Visitor): void {
	let tile = tileOf(state, visitor);
	let piece = state.world.tiles[tile]?.piece;
	if (!piece || visitor.class === "thief" || !isReady(state, tile)) return;
	state.events.push({ type: "sprung", piece: piece.id, at: placeOf(visitor), victim: visitor.id });
	if (piece.id === "sticky") {
		piece.rearm = steps(STICKY.rearm);
		visitor.held = steps(STICKY.hold * (visitor.class === "warrior" ? STICKY.warrior : 1));
		return;
	}
	piece.rearm = steps(SPIKES.rearm);
	wound(state, visitor, SPIKES.damage * (visitor.class === "mage" ? SPIKES.mage : 1), null);
}
