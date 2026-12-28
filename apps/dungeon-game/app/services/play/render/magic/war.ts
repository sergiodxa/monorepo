/**
 * How a room draws the spells of war: the strength a cry leaves on the character, a banner with the ground it
 * covers, whoever carries one, and the fright over the foes that run.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellZone } from "~/app/services/game/magic/field";

import { isUnseen } from "~/app/services/game/foes/state";
import { boonOf } from "~/app/services/game/magic/boons";
import { BANNER, CRY, TERROR } from "~/app/services/game/magic/branches/war/balance";
import { flownBy } from "~/app/services/game/magic/branches/war/fight";

import type { Brush, Scene, Standing } from "../scene";

import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { BranchDrawing, SpellLight } from "./drawing";

import { areaOf, burstAt, playOf } from "./drawing";

/** How high over the feet of a foe its fright hangs. */
const OVER = 27;

/** How much the ground around a standard shows while somebody carries it. */
const CARRIED = 0.55;

/** The ground a banner covers. */
const GROUND = areaOf({
	name: "banner/area",
	radius: BANNER.radius,
	wide: { name: "banner/wide", radius: BANNER.wider },
	isFlat: true,
});

/** A banner in the floor, among what stands, over the ground it covers. */
function plantedOf(brush: Brush, zone: SpellZone): Standing[] {
	let { x, y } = zone;
	let draw = () => void drawEffectAt(brush, "banner/flag", { x, y }, playOf(zone));
	return [...GROUND.draw(brush, zone), { y, draw }];
}

/** The ground around everybody who carries a standard. */
function carriedOf(brush: Brush, { game, time }: Scene): Standing[] {
	return game.allies.flatMap((ally): Standing[] => {
		let radius = ally.mate === null && ally.action.kind !== "rise" ? flownBy(ally) : 0;
		if (radius === 0) return [];
		let play = { time, opacity: CARRIED, size: radius / BANNER.wider };
		return [{ y: FLOOR, draw: () => void drawEffectAt(brush, "banner/wide", ally, play) }];
	});
}

/** The strength a cry leaves on the character until its blows are spent. */
function rousedOf(brush: Brush, { game: { hero }, time }: Scene): Standing[] {
	let cry = boonOf(hero, "battle-cry");
	if (cry === null || cry.uses <= 0) return [];
	let play = { time, opacity: cry.left < 1.5 ? 0.6 : 1 };
	return [
		{ y: hero.y + 0.5, draw: () => void drawEffectAt(brush, "battle-cry/roused", hero, play) },
	];
}

/** The light of that strength. */
function lightsOf({ game: { hero } }: Scene): SpellLight[] {
	let cry = boonOf(hero, "battle-cry");
	return cry === null || cry.uses <= 0
		? []
		: [{ glow: "war", x: hero.x, y: hero.y - 10, size: 0.35 }];
}

/** Draws the fright over every foe that runs. */
function drawFright(brush: Brush, { game, time }: Scene): void {
	for (let foe of game.room.foes) {
		if ((foe.mind?.afraid ?? null) === null || isUnseen(foe)) continue;
		drawEffectAt(brush, "terror/sign", { x: foe.x, y: foe.y - OVER }, { time });
	}
}

/** How war draws what its spells do in a room. */
export const WAR_DRAWING: BranchDrawing<"war"> = {
	zones: {
		banner: { draw: plantedOf, light: ({ x, y }) => ({ x, y: y - 14, size: 0.7 }) },
	},
	falls: {},
	explosions: {
		"battle-cry": (event) => [
			burstAt("battle-cry/impact", event, (event.radius ?? CRY.radius) / CRY.radius),
		],
		terror: (event) => [
			burstAt("terror/impact", event, (event.radius ?? TERROR.radius) / TERROR.radius),
		],
	},
	standing: { "banner/impact": "floor" },
	carried: {
		draw: (brush, scene) => [...carriedOf(brush, scene), ...rousedOf(brush, scene)],
		lights: lightsOf,
	},
	over: drawFright,
};
