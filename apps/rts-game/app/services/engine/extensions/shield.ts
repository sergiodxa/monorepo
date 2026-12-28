/**
 * Shields: a second life that takes the blows first and comes back by itself after a while in peace.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import { Extension } from "../extension";
import { TICKS, toTicks } from "../math";

export const SHIELD = new Extension({
	id: "shield",
	schema: s.object(
		{
			max: s.number(),
			/** Points it recovers each second. */
			recharge: s.number(),
			/** Seconds without a blow before it starts. */
			delay: s.defaulted(s.number(), 4),
		},
		{ unknownKeys: "error" },
	),
	compile: ({ delay, max, recharge }) => ({
		max: Math.round(max),
		every: Math.max(1, Math.round(TICKS / recharge)),
		delay: toTicks(delay),
	}),
	state: (): { spent: number; hitAt: number } => ({ spent: 0, hitAt: 0 }),
	systems: [
		{
			phase: "upkeep",
			run(world) {
				for (let entity of world.entities.values()) {
					let state = SHIELD.stateOf(entity);
					if (state === undefined || state.spent === 0) continue;
					let { delay, every } = SHIELD.configOf(world, entity)!;
					let isCalm = world.tick - state.hitAt >= delay;
					if (isCalm && world.tick % every === 0) state.spent -= 1;
				}
			},
		},
	],
	hooks: {
		soften(world, { amount, target }) {
			let state = SHIELD.stateOf(target);
			if (state === undefined) return amount;
			let left = Math.max(0, SHIELD.configOf(world, target)!.max - state.spent);
			let taken = Math.min(left, amount);
			state.spent += taken;
			state.hitAt = world.tick;
			return amount - taken;
		},
	},
});
