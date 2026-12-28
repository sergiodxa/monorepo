/**
 * Machines that are taken apart to move and set up to fight. They do it by themselves: whoever sends one
 * somewhere or at something only waits for it to be ready.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import { Extension } from "../extension";
import { toTicks } from "../math";

/** Whether it is taken apart, and what is left of the change it is in, in ticks; 0 when it is in none. */
export interface DeployState {
	isPacked: boolean;
	left: number;
}

export const DEPLOY = new Extension({
	id: "deploy",
	schema: s.object(
		{
			/** Seconds it takes, either way. */
			time: s.number(),
		},
		{ unknownKeys: "error" },
	),
	looks: (_, look): string[] => [look, `${look}-packed`],
	compile: ({ time }) => ({ time: toTicks(time) }),
	state: (): DeployState => ({ isPacked: true, left: 0 }),
	hooks: {
		ready(world, entity, need): boolean {
			let state = DEPLOY.stateOf(entity);
			if (state === undefined) return true;
			let isPacking = need === "move";
			if (state.isPacked === isPacking) {
				state.left = 0;
				return true;
			}
			if (state.left === 0) state.left = DEPLOY.configOf(world, entity)!.time;
			state.left -= 1;
			if (state.left === 0) state.isPacked = isPacking;
			return state.left === 0;
		},
	},
});
