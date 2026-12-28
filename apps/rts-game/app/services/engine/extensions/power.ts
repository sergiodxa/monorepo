/**
 * Energy: buildings that only work near a generator of their side. Losing the generator stops them
 * until another one stands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Entity } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";
import { toUnits } from "../math";

import { isStanding } from "./structure";

export const POWER = new Extension({
	id: "power",
	schema: s.object(
		{
			/** How far it gives energy, in tiles; 0 when it gives none. */
			gives: s.defaulted(s.number(), 0),
			isNeeded: s.defaulted(s.boolean(), false),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ gives, isNeeded }) => ({ isNeeded, gives: toUnits(gives) }),
	state: (): { isOn: boolean } => ({ isOn: false }),
	systems: [
		{
			phase: "think",
			every: 10,
			run(world) {
				for (let entity of world.entities.values()) {
					let state = POWER.stateOf(entity);
					if (state !== undefined) state.isOn = isPowered(world, entity);
				}
			},
		},
	],
	hooks: {
		created(world, entity) {
			let state = POWER.stateOf(entity);
			if (state !== undefined) state.isOn = isPowered(world, entity);
		},
		works: (_, entity): boolean => POWER.stateOf(entity)?.isOn ?? true,
	},
});

/** Whether an entity has the energy it needs. */
function isPowered(world: World, entity: Entity): boolean {
	if (!POWER.configOf(world, entity)!.isNeeded) return true;
	return isPowerAt(world, entity.owner, entity);
}

/** Whether a side has energy at a place. */
export function isPowerAt(world: World, owner: number, place: { x: number; y: number }): boolean {
	for (let other of world.entities.values()) {
		if (other.owner !== owner || !isStanding(other)) continue;
		let gives = POWER.configOf(world, other)?.gives ?? 0;
		if (gives === 0) continue;
		if ((other.x - place.x) ** 2 + (other.y - place.y) ** 2 <= gives * gives) return true;
	}
	return false;
}
