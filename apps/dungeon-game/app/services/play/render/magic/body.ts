/**
 * How the body is drawn in a room: the plates that glint on a hard skin and the trails of a frenzy, both around
 * the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "~/app/services/game/magic/spells";

import { boonOf } from "~/app/services/game/magic/boons";

import type { Brush, Scene, Standing } from "../scene";

import { drawEffectAt } from "../studio";

import type { BranchDrawing, SpellLight } from "./drawing";

/** The seconds before its end that a spell on the character blinks, and how fast. */
const ENDING = { time: 3, rate: 7 } as const;

/** What each spell on the character shows: how it starts, for how long, and what stays. */
const CARRIED = [
	{ spell: "hard-skin", opens: "closing", time: 0.44, stays: "plates" },
	{ spell: "frenzy", opens: "beating", time: 0.5, stays: "trails" },
] as const satisfies ReadonlyArray<{ spell: SpellId; opens: string; time: number; stays: string }>;

/** How much a spell shows with the seconds it has left. */
function presence(left: number, { effects, time }: Scene): number {
	if (left > ENDING.time) return 1;
	if (effects.calm) return 0.55;
	return Math.floor(time * ENDING.rate) % 2 === 0 ? 0.35 : 0.9;
}

/** What the spells of the body leave around the character. */
function carriedOf(brush: Brush, scene: Scene): Standing[] {
	let { effects, game, time } = scene;
	let { hero } = game;
	return CARRIED.flatMap(({ opens, spell, stays, time: opening }) => {
		let boon = boonOf(hero, spell);
		if (boon === null) return [];
		let since = boon.length - boon.left;
		let draw = () => {
			if (since < opening) drawEffectAt(brush, `${spell}/${opens}`, hero, { time: since });
			let play = { time: effects.calm ? 0 : time, opacity: presence(boon.left, scene) };
			drawEffectAt(brush, `${spell}/${stays}`, hero, play);
		};
		return [{ y: hero.y + 0.5, draw }];
	});
}

/** The light of what the character carries. */
function lightsOf({ game }: Scene): SpellLight[] {
	let { hero } = game;
	return CARRIED.flatMap(({ spell }) =>
		boonOf(hero, spell) === null
			? []
			: [{ glow: "body" as const, x: hero.x, y: hero.y - 10, size: 0.4 }],
	);
}

/** How the body draws what its spells do in a room. */
export const BODY_DRAWING: BranchDrawing<"body"> = {
	zones: { jab: { draw: () => [], light: ({ x, y }) => ({ x, y, size: 0 }) } },
	falls: {},
	carried: { draw: carriedOf, lights: lightsOf },
};
