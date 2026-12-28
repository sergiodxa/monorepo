/**
 * Life. Entities keep the wounds they have instead of the life they have left, so a technology that
 * raises the most they can have never heals nor hurts anybody.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Blow } from "../extension";
import type { Entity } from "../types";
import type { World } from "../world";

import { Extension } from "../extension";

import { MOVE } from "./move";

/** The wounds of an entity. */
export interface HealthState {
	wounds: number;
}

export const HEALTH = new Extension({
	id: "health",
	schema: s.object(
		{
			max: s.number(),
			/** What it takes off each class of damage. */
			armor: s.defaulted(s.record(s.string(), s.number()), (): Record<string, number> => ({})),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ armor, max }) => ({ armor, max: Math.round(max) }),
	state: (): HealthState => ({ wounds: 0 }),
});

/** The life an entity has left; 0 for what cannot be hurt. */
export function lifeOf(world: World, entity: Entity): number {
	let config = HEALTH.configOf(world, entity);
	return config === undefined ? 0 : config.max - HEALTH.stateOf(entity)!.wounds;
}

/** Lands a blow, and takes the entity away when it was the last one it could take. */
export function hurt(world: World, blow: Blow): void {
	let { target } = blow;
	let state = HEALTH.stateOf(target);
	if (state === undefined || !world.entities.has(target.id)) return;
	state.wounds += world.soften(blow);
	world.noteAt("struck", target);
	world.tell("struck", (hooks) => hooks.struck?.(world, blow));
	if (lifeOf(world, target) > 0) return;
	world.noteAt("died", target, String(MOVE.stateOf(target)?.heading ?? 0));
	world.remove(target);
}

/** Takes wounds away, never more than there are. */
export function mend(entity: Entity, amount: number): void {
	let state = HEALTH.stateOf(entity);
	if (state !== undefined) state.wounds = Math.max(0, state.wounds - amount);
}
