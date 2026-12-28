/**
 * What each side sees. A side has seen a tile once, or sees it now; only what it sees now can be a
 * target.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { tileOf } from "../math";

import { isStanding } from "./structure";

/** Ticks between two looks around. */
const EVERY = 4;

/** What one side sees of each tile: 0 never, 1 before, 2 now. */
export const NEVER = 0;
export const BEFORE = 1;
export const NOW = 2;

export const SIGHT = new Extension({
	id: "sight",
	/** How far it sees, in tiles. */
	schema: s.number(),
	shared: (world: World) =>
		world.players.map(() => new Uint8Array(world.grid.width * world.grid.height)),
	systems: [{ phase: "think", every: EVERY, run: look }],
});

/** Looks again at the whole map for everybody. */
function look(world: World): void {
	let { grid } = world;
	let views = SIGHT.sharedOf(world);
	for (let view of views) {
		for (let tile = 0; tile < view.length; tile++) if (view[tile] === NOW) view[tile] = BEFORE;
	}
	for (let entity of world.entities.values()) {
		let range = SIGHT.configOf(world, entity);
		if (entity.owner === 0 || range === undefined) continue;
		let view = views[entity.owner]!;
		let reach = isStanding(entity) ? range : 2;
		let [x, y] = [tileOf(entity.x), tileOf(entity.y)];
		for (let dy = -Math.floor(reach); dy <= reach; dy++) {
			if (y + dy < 0 || y + dy >= grid.height) continue;
			for (let dx = -Math.floor(reach); dx <= reach; dx++) {
				if (x + dx < 0 || x + dx >= grid.width || dx * dx + dy * dy > reach * reach + 1) continue;
				view[(y + dy) * grid.width + x + dx] = NOW;
			}
		}
	}
}

/** What a side sees of the tile of a place. */
export function viewAt(world: World, player: number, x: number, y: number): number {
	return SIGHT.sharedOf(world)[player]![tileOf(y) * world.grid.width + tileOf(x)] ?? NEVER;
}

/** Whether a side sees an entity now. */
export function sees(world: World, player: number, entity: Entity): boolean {
	return entity.owner === player || viewAt(world, player, entity.x, entity.y) === NOW;
}
