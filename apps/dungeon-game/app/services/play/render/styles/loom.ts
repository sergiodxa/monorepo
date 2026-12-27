/**
 * The webs of the Loom in a room as they hold, burn and lie cut, and the silk a Weaver has put around a foe.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Webs } from "~/app/services/game/styles/loom/webs";
import type { Foe, Room, Vector } from "~/app/services/game/types";

import { silkOn } from "~/app/services/game/styles/loom/silk";
import { isCreature } from "~/app/services/play/render/studio";
import { HEADS } from "~/resources/art/creatures/heads";
import { snap } from "~/resources/art/sprite";

import type { Brush } from "../scene";

import { nearness } from "../../event-sounds";
import { scaleOf } from "../creatures";
import { drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** The fire of a web, as a share of the light of a common one. */
const BLAZE = 0.5;

/** The silk around a foe: the height of each turn, how much of the foe shows between two, and its colors. */
const SILK = {
	turn: 4,
	gap: 1,
	wide: 0.36,
	lit: "#f4f4ff",
	plain: "#bcc0e0",
	shade: "#7c80ac",
	edge: "#11142a",
} as const;

/** How many webs had been cut the last time a room was heard, so each cut sounds once. */
const HEARD = new WeakMap<Webs, number>();

/** The fire of a web that is about to flare up, or undefined when it is whole or already ash. */
function fireAt({ bursts = [] }: Room, { x, y }: Vector) {
	return bursts.find((burst) => burst.x === x && burst.y === y && burst.time < burst.lands);
}

/** Draws silk in turns around a foe, from its feet up; the turns that were cut are missing from the top. */
function drawSilk({ context }: Brush, foe: Foe, left: number): void {
	let tall = isCreature(foe.species) ? HEADS[foe.species] * scaleOf(foe) : 24;
	let half = Math.max(8, tall * SILK.wide);
	context.save();
	for (let up = 0; up < tall * left; up++) {
		if (up % SILK.turn >= SILK.turn - SILK.gap) continue;
		let along = up / tall;
		let wide = Math.round(half * Math.sin(Math.PI * (0.14 + along * 0.8)) ** 0.7);
		let slant = (up % SILK.turn) * 0.5;
		let y = snap(foe.y - up);
		let x = snap(foe.x);
		context.fillStyle = SILK.edge;
		context.fillRect(x - wide - 1, y, wide * 2 + 2, 1);
		context.fillStyle = SILK.plain;
		context.fillRect(x - wide, y, wide * 2, 1);
		context.fillStyle = SILK.lit;
		context.fillRect(x - wide + slant, y, Math.round(wide * 0.7), 1);
		context.fillStyle = SILK.shade;
		context.fillRect(x + Math.round(wide * 0.5) + slant, y, Math.round(wide * 0.5) - slant, 1);
	}
	context.restore();
}

/** The detail in a room. */
export const LOOM_STAGE: StyleStage<Webs> = {
	sounds: ["loom-cut", "loom-flare"],
	/** The webs, flat on the floor. */
	ground(brush, { clock, laid, room, spent }) {
		for (let [index, at] of laid.things.entries()) {
			if (!spent.includes(index)) {
				drawEffectAt(brush, "loom/web", at, { time: clock + index * 0.7 });
				continue;
			}
			let fire = fireAt(room, at);
			if (fire === undefined) drawEffectAt(brush, "loom/web-cut", at, { time: 0 });
			else drawEffectAt(brush, "loom/web-lit", at, { time: fire.time });
		}
	},
	/** The silk around whoever a Weaver has wrapped. */
	over(brush, { game }, foe) {
		let left = silkOn(game, foe);
		if (left > 0) drawSilk(brush, foe, left);
	},
	/** The fire of the ones that burn. */
	lights({ laid, room }) {
		return laid.things.flatMap(({ x, y }) =>
			fireAt(room, { x, y }) === undefined ? [] : [{ glow: "fire", x, y, size: BLAZE }],
		);
	},
	/** Each web once, as it is torn or as it catches fire. */
	hear({ hero, room }, { laid, spent }) {
		let known = HEARD.get(laid) ?? spent.length;
		HEARD.set(laid, spent.length);
		return spent.slice(known).flatMap((index) => {
			let at = laid.things[index];
			if (at === undefined) return [];
			let name = fireAt(room, at) === undefined ? ("loom-cut" as const) : ("loom-flare" as const);
			return [[name, 0.6 * nearness(hero, at)]];
		});
	},
};
