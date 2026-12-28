/**
 * Winning. A side is out once it can neither build nor make anything, and the last one left wins.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "../world";

import { Extension } from "../extension";
import { TICKS } from "../math";

import { BUILD } from "./build";
import { CARRY } from "./carry";
import { PRODUCE } from "./produce";

export const CONQUEST = new Extension({
	id: "conquest",
	shared: (): { winner: number } => ({ winner: 0 }),
	systems: [{ phase: "upkeep", every: TICKS, run: judge }],
});

/** Takes out the sides that cannot go on. */
function judge(world: World): void {
	let shared = CONQUEST.sharedOf(world);
	if (shared.winner !== 0) return;
	let alive = new Set<number>();
	for (let entity of world.entities.values()) {
		let everybody = [entity, ...(CARRY.stateOf(entity)?.held ?? [])];
		if (everybody.some(({ parts }) => BUILD.id in parts || PRODUCE.id in parts)) {
			alive.add(entity.owner);
		}
	}
	for (let player of world.players.slice(1)) {
		if (player.isDefeated || alive.has(player.id)) continue;
		defeat(world, player.id);
	}
	let left = world.players.slice(1).filter((player) => !player.isDefeated);
	if (left.length !== 1 || world.players.length < 3) return;
	win(world, left[0]!.id);
}

/** Takes a side out, with everything it has. */
export function defeat(world: World, id: number): void {
	let player = world.players[id];
	if (player === undefined || id === 0 || player.isDefeated) return;
	player.isDefeated = true;
	for (let entity of world.entities.values()) {
		if (entity.owner !== id) continue;
		world.noteAt("died", entity, "0");
		world.remove(entity);
	}
}

/** Ends the match for a side, unless another won before. */
export function win(world: World, player: number): void {
	let shared = CONQUEST.sharedOf(world);
	if (shared.winner !== 0) return;
	shared.winner = player;
	world.note({ kind: "over", player, x: 0, y: 0, subject: "" });
}
