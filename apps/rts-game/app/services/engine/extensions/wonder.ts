/**
 * Another way to win: a building that, once it has stood long enough, ends the match for its side. Losing
 * it starts the count over with the next one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import { Extension } from "../extension";
import { toTicks } from "../math";

import { win } from "./conquest";
import { isStanding } from "./structure";

export const WONDER = new Extension({
	id: "wonder",
	schema: s.object(
		{
			/** The seconds it has to stand. */
			time: s.number(),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ time }) => ({ time: toTicks(time) }),
	state: (): { stood: number } => ({ stood: 0 }),
	systems: [
		{
			phase: "upkeep",
			run(world) {
				for (let entity of world.entities.values()) {
					let state = WONDER.stateOf(entity);
					if (state === undefined || !isStanding(entity)) continue;
					state.stood += 1;
					if (state.stood === WONDER.configOf(world, entity)!.time) win(world, entity.owner);
				}
			},
		},
	],
});
