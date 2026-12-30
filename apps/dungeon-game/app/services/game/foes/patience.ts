/**
 * The longer warning a player can ask for. A foe that has settled where its attack goes holds still for a moment
 * before it strikes, so every attack gives the same time more to step away, whatever its own length.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Foe, FoeAction } from "../types";

import { AIDS } from "../balance";

import { moveOf } from "./state";

/** The share of a signal from which its aim is settled, and that of a dive, whose mark is its warning. */
const SETTLED = { windup: 0.6, act: 0.55 } as const;

/** The seconds each attack has been held for so far. */
const HELD = new WeakMap<FoeAction, number>();

/** The seconds an attack will still be held before it goes on: none for whatever warns of nothing. */
export function holdLeft(game: Game, foe: Foe): number {
	let { action } = foe;
	if (!game.aids.warnings || (action.kind !== "windup" && action.kind !== "act")) return 0;
	if (action.move === "roar") return 0;
	let isDive = moveOf(game, foe, action.move).kind === "dive";
	if ((action.kind === "act") !== isDive) return 0;
	return Math.max(0, AIDS.warning - (HELD.get(action) ?? 0));
}

/** Whether a foe is holding its attack now, with its aim settled. */
export function isHolding(game: Game, foe: Foe): boolean {
	let { action } = foe;
	if (holdLeft(game, foe) <= 0) return false;
	if (action.kind === "act") return action.time >= action.length * SETTLED.act;
	if (action.kind !== "windup") return false;
	return action.time >= moveOf(game, foe, action.move).windup * SETTLED.windup;
}

/**
 * Holds the attack of a foe through a step, answering whether it did. Its marks on the floor wait with it, since they
 * land with the attack.
 */
export function holdAttack(game: Game, foe: Foe, step: number): boolean {
	if (!isHolding(game, foe)) return false;
	HELD.set(foe.action, (HELD.get(foe.action) ?? 0) + step);
	return true;
}
