/**
 * How the forge is drawn in a room: the embers of an enchanted weapon, the shield that turns around the
 * character, and the swords that come down and stay in the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellFall, SpellZone } from "~/app/services/game/magic/field";

import { boonOf } from "~/app/services/game/magic/boons";
import { SHIELD_FRAMES } from "~/resources/art/spells/forge/shield";

import type { Brush, Scene, Standing } from "../scene";

import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { BranchDrawing, SpellLight } from "./drawing";

import { playOf } from "./drawing";

/** How high a sword starts, in units. */
const SKY = 130;

/** The way of a floating shield: how far from the character, how flat, how high, and the turns of each second. */
const ORBIT = { radius: 17, flatness: 0.42, height: 10, turns: 0.55 } as const;

/** The seconds before its end that something on the character blinks, and how fast. */
const ENDING = { time: 3, rate: 7 } as const;

/** The seconds the light of an enchanted weapon takes to open. */
const FORGING = 0.4;

/** How much something that is about to end shows. */
function presence(left: number, { effects, time }: Scene): number {
	if (left > ENDING.time) return 1;
	if (effects.calm) return 0.55;
	return Math.floor(time * ENDING.rate) % 2 === 0 ? 0.4 : 0.9;
}

/** The embers of an enchanted weapon, after the star that opens as the spell is cast. */
function edgeOf(brush: Brush, scene: Scene): Standing[] {
	let { hero } = scene.game;
	let boon = boonOf(hero, "enchanted-edge");
	if (boon === null) return [];
	let since = boon.length - boon.left;
	let opacity = presence(boon.left, scene);
	let draw = () => {
		if (since < FORGING) drawEffectAt(brush, "enchanted-edge/forging", hero, { time: since });
		drawEffectAt(brush, "enchanted-edge/embers", hero, { time: scene.time, opacity });
	};
	return [{ y: hero.y + 0.5, draw }];
}

/** Each shield that turns around the character, behind them and in front of them by turns. */
function shieldsOf(brush: Brush, scene: Scene): Standing[] {
	let { effects, game, time } = scene;
	let { hero } = game;
	let boon = boonOf(hero, "floating-shield");
	if (boon === null) return [];
	let turned = effects.calm ? 0.12 : time * ORBIT.turns;
	return Array.from({ length: boon.uses }, (_, index) => {
		let turn = (turned + index / boon.uses) % 1;
		let angle = turn * Math.PI * 2;
		let y = hero.y + Math.sin(angle) * ORBIT.radius * ORBIT.flatness;
		let at = { x: hero.x + Math.cos(angle) * ORBIT.radius, y: y - ORBIT.height };
		let frame = Math.floor(turn * SHIELD_FRAMES + 0.5) % SHIELD_FRAMES;
		let play = { time: (frame + 0.5) / SHIELD_FRAMES, opacity: presence(boon.left, scene) };
		return { y, draw: () => void drawEffectAt(brush, "floating-shield/shield", at, play) };
	});
}

/** The light of what the character carries. */
function lightsOf({ game }: Scene): SpellLight[] {
	let { hero } = game;
	return (["enchanted-edge", "floating-shield"] as const).flatMap((spell) =>
		boonOf(hero, spell) === null
			? []
			: [{ glow: "forge" as const, x: hero.x, y: hero.y - 10, size: 0.4 }],
	);
}

/** A sword on its way down, which falls faster as it goes, and the light where it will land. */
function swordOf(brush: Brush, { length, radius, time, x, y }: SpellFall): Standing[] {
	let left = Math.max(0, (length - time) / 0.32);
	let up = Math.min(1, left) * SKY;
	return [
		{ y: FLOOR, draw: () => void drawEffectAt(brush, "sword-rain/sign", { x, y }, { time }) },
		{
			y: y + radius,
			draw: () => {
				if (left < 1) drawEffectAt(brush, "sword-rain/flight", { x, y: y - up }, { time });
			},
		},
	];
}

/** A sword that stays in the floor, among what stands. */
function plantedOf(brush: Brush, zone: SpellZone): Standing[] {
	let { x, y } = zone;
	let draw = () => void drawEffectAt(brush, "sword-rain/planted", { x, y }, playOf(zone));
	return [{ y, draw }];
}

/** How the forge draws what its spells do in a room. */
export const FORGE_DRAWING: BranchDrawing<"forge"> = {
	zones: {
		planted: { draw: plantedOf, light: ({ x, y }) => ({ x, y: y - 8, size: 0.35 }) },
	},
	falls: { sword: { draw: swordOf, light: ({ x, y }) => ({ x, y, size: 0.35 }) } },
	standing: { "sword-rain/impact": "standing" },
	carried: {
		draw: (brush, scene) => [...edgeOf(brush, scene), ...shieldsOf(brush, scene)],
		lights: lightsOf,
	},
};
