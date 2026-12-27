/**
 * What the Labyrinth does step by step: its statues stand in the way, a gargoyle struck while it waits falls off its
 * feet, and a young bull runs over its own side.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";

import { trapFoe } from "../../below";
import { directionTo } from "../../combat";
import { mindOf } from "../../foes/mind";
import { move } from "../../movement";
import { trapPower } from "../../world/traps";
import { figuresOn } from "../detail";

import type { Maze } from "./maze";

import { TOPPLED } from "./gargoyle";
import { MAZE } from "./maze";
import { TRAMPLE } from "./young-bull";

/** Whom each run of a bull has already gone over. */
const TRAMPLED = new WeakMap<object, Set<Foe>>();

/** Whether a gargoyle is still one more statue. */
export function isPosing(foe: Foe): boolean {
	let { kind } = foe.action;
	return foe.species === "gargoyle" && mindOf(foe).hidden && (kind === "idle" || kind === "hunt");
}

/** What the style does. */
export const LABYRINTH_CRAFT: StyleCraft<Maze> = {
	/** Keeps everybody on foot out of the statues, with a step to the side so that nobody gets stuck. */
	step(game, { laid }) {
		let posing = game.room.foes.filter(isPosing);
		for (let statue of [...laid.statues, ...posing]) {
			for (let one of figuresOn(game)) {
				let left = MAZE.solid - Math.hypot(one.x - statue.x, one.y - statue.y);
				if (left <= 0) continue;
				let away = directionTo(statue, one);
				let by = { x: away.x * left - away.y * 0.6, y: away.y * left + away.x * 0.6 };
				move(game.room, one, by, { foe: one !== game.hero });
			}
		}
	},
	/** Wakes a gargoyle that somebody found out, before it is ready. */
	touch(game, _detail, { covers, isFoe }) {
		if (isFoe) return;
		for (let foe of game.room.foes) {
			if (!isPosing(foe) || !covers(foe)) continue;
			mindOf(foe).hidden = false;
			foe.action = { kind: "stagger", time: 0, length: TOPPLED, push: { x: 0, y: 0 } };
			game.emit("emerged", foe);
			game.alert();
		}
	},
	monsters: {
		"young-bull": {
			/** Runs over the foes in its way, each once a run. */
			step(game, foe) {
				let { action } = foe;
				if (action.kind !== "charge") return false;
				let gone = TRAMPLED.get(action) ?? new Set([foe]);
				TRAMPLED.set(action, gone);
				let trampled = game.room.foes.filter(
					(other) =>
						!gone.has(other) &&
						!mindOf(other).hidden &&
						Math.hypot(other.x - foe.x, other.y - foe.y) <= TRAMPLE.reach,
				);
				for (let other of trampled) {
					gone.add(other);
					trapFoe(game, other, {
						power: trapPower(game.floor, TRAMPLE.power),
						direction: action.aim,
						damage: "blunt",
						effects: { push: 0.6, stun: TRAMPLE.stun },
					});
				}
				return false;
			},
		},
	},
};
