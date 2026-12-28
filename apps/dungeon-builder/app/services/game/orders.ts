/**
 * What the player asks for: what it costs, why it may be refused, and how it is done. The same check answers
 * the screen before a click and guards the order itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { State } from "./state";
import type { Order, Refusal } from "./types";

import { BELONGINGS, CHEST, DIG_COST, PIECE_COST, REMOVE_SHARE, SPECIES } from "./balance";
import { deepen, depthCost, isCoreInDanger, isEnd } from "./depth";
import { isOccupied, isStoodOn, refreshFloor, wouldBlock } from "./floor";
import { summon } from "./monsters";
import { isWalkable } from "./paths";
import { gainEther, tileOf } from "./state";
import { floorAt } from "./types";

/** The éter belongings melt into. */
function meltsInto(worth: number): number {
	return Math.max(1, Math.round(worth * BELONGINGS.melts));
}

/** Finds the tile an order is about, or null outside the floors and in the rock between two. */
function tileFor(state: State, order: { x: number; y: number }): number | null {
	let { width, height } = state.world;
	let { x, y } = order;
	if (!Number.isInteger(x) || !Number.isInteger(y)) return null;
	if (x < 0 || y < 0 || x >= width || y >= height) return null;
	let floor = state.world.floors[floorAt(state.world, order)];
	if (!floor || y >= floor.top + floor.size) return null;
	return y * width + x;
}

/** The éter an order takes; negative when it gives some back, and zero when it is about nothing. */
export function costOf(state: State, order: Order): number {
	switch (order.do) {
		case "dig":
			return DIG_COST;
		case "fill":
		case "store":
			return 0;
		case "deepen":
			return depthCost(state);
		case "place":
			return PIECE_COST[order.piece];
		case "summon":
			return SPECIES[order.species].cost;
		case "melt": {
			let left = state.world.belongings.find((one) => one.id === order.belongings);
			return left ? -meltsInto(left.worth) : 0;
		}
		case "remove": {
			let piece = state.world.tiles[tileFor(state, order) ?? -1]?.piece;
			if (!piece) return 0;
			let whole = piece.id === "chest" ? Math.min(1, piece.gold / CHEST.gold) : 1;
			let back = Math.floor(PIECE_COST[piece.id] * REMOVE_SHARE * whole);
			return back === 0 ? 0 : -back;
		}
	}
}

/** Why the place or the thing itself does not allow an order, leaving its cost aside. */
function objection(state: State, order: Order): Refusal | null {
	let { world } = state;
	if (order.do === "deepen") {
		if (!world.floors.at(-1)?.joined) return "not-open";
		return isCoreInDanger(state) ? "core-in-danger" : null;
	}
	if (order.do === "store" || order.do === "melt") {
		if (!world.belongings.some((left) => left.id === order.belongings)) return "nothing-there";
		return order.do === "store" && state.chests.length === 0 ? "no-chest" : null;
	}

	let index = tileFor(state, order);
	let tile = index === null ? undefined : world.tiles[index];
	if (index === null || !tile) return "outside";
	let isClear = isEnd(state, index);

	switch (order.do) {
		case "dig":
			if (tile.ground === "floor") return "not-rock";
			return state.paths.beside(index).some((beside) => world.tiles[beside]?.ground === "floor")
				? null
				: "not-joined";
		case "fill":
			if (tile.ground === "rock") return "not-floor";
			if (isClear) return "blocks-the-way";
			if (tile.piece || isOccupied(state, index)) return "occupied";
			return wouldBlock(state, index) ? "blocks-the-way" : null;
		case "place":
			if (tile.ground === "rock") return "not-floor";
			if (tile.piece || isClear) return "occupied";
			if (order.piece === "spikes" || order.piece === "sticky") return null;
			if (isOccupied(state, index)) return "occupied";
			return wouldBlock(state, index) ? "blocks-the-way" : null;
		case "remove":
			return tile.piece ? null : "nothing-there";
		case "summon":
			if (tile.ground === "rock") return "not-floor";
			return isClear || !isWalkable(tile) || isStoodOn(state, index) ? "occupied" : null;
	}
}

/** Why an order cannot be followed now, or null when it can. It changes nothing. */
export function checkOrder(state: State, order: Order): Refusal | null {
	let refusal = objection(state, order);
	if (refusal) return refusal;
	let cost = costOf(state, order);
	return cost > 0 && cost > state.world.ether ? "too-dear" : null;
}

/** Follows an order and pays for it, or answers why not and leaves everything as it was. */
export function followOrder(state: State, order: Order): Refusal | null {
	let refusal = checkOrder(state, order);
	if (refusal) return refusal;
	let { world } = state;
	let cost = costOf(state, order);
	if (cost > 0) world.ether -= cost;
	else gainEther(state, -cost);

	if (order.do === "store" || order.do === "melt") {
		let left = world.belongings.find((one) => one.id === order.belongings);
		if (!left) return null;
		if (order.do === "store") {
			let from = tileOf(state, left);
			let distances = state.paths.to(from);
			let far = (chest: number) => {
				let steps = distances[chest] ?? -1;
				return steps === -1 ? Number.POSITIVE_INFINITY : steps;
			};
			let [nearest] = state.chests.toSorted((a, b) =>
				far(a) === far(b) ? a - b : far(a) - far(b),
			);
			let piece = world.tiles[nearest ?? -1]?.piece;
			if (piece) piece.gold += left.worth;
		}
		world.belongings = world.belongings.filter((one) => one !== left);
		return null;
	}

	if (order.do === "deepen") {
		deepen(state);
		return null;
	}
	let index = tileFor(state, order) ?? -1;
	let tile = world.tiles[index];
	if (!tile) return null;
	if (order.do === "summon") {
		summon(state, order.species, index);
		return null;
	}
	if (order.do === "dig") tile.ground = "floor";
	if (order.do === "fill") tile.ground = "rock";
	if (order.do === "remove") tile.piece = null;
	if (order.do === "place") {
		tile.piece = {
			id: order.piece,
			gold: order.piece === "chest" ? CHEST.gold : 0,
			rearm: 0,
			space: 0,
			brood: null,
		};
	}
	refreshFloor(state);
	return null;
}
