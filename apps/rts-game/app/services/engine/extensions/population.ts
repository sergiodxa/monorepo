/**
 * How many units a side can have: what its buildings give room for, up to the most the pack allows.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { World } from "../world";

import { Extension } from "../extension";

import { CARRY } from "./carry";
import { isStanding } from "./structure";

export const POPULATION = new Extension({
	id: "population",
	schema: s.object(
		{ uses: s.defaulted(s.number(), 0), gives: s.defaulted(s.number(), 0) },
		{ unknownKeys: "error" },
	),
});

/** The room a side uses and the room it has. */
export function populationOf(world: World, player: number): { used: number; room: number } {
	let used = 0;
	let room = 0;
	for (let entity of world.entities.values()) {
		if (entity.owner !== player) continue;
		for (let unit of CARRY.stateOf(entity)?.held ?? []) {
			used += POPULATION.configOf(world, unit)?.uses ?? 0;
		}
		let config = POPULATION.configOf(world, entity);
		if (config === undefined) continue;
		used += config.uses;
		if (isStanding(entity)) room += config.gives;
	}
	return { used, room: Math.min(room, world.pack.data.rules.population) };
}
