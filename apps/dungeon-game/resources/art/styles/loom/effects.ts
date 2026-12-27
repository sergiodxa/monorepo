/**
 * What the Loom draws over its floor: a web that holds, one that catches fire, what is left of either, and the thread
 * that gives away a Spiderling on the ceiling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate, scatter } from "../../spells/effect";

/** The colors of silk, of silk on fire and of its ashes. */
const SILKEN: Palette = {
	o: "#11142a",
	a: "#f4f4ff",
	b: "#bcc0e0",
	c: "#7c80ac",
	f: "#fff0a0",
	g: "#ffa038",
	h: "#e04820",
	k: "#2c2830",
	s: "#8488b440",
	x: "#f03850",
};

/** The place of a web on its drawing. */
const WEB = { width: 48, height: 48, anchor: [24, 24] } as const;

/** How many threads leave the middle of a web. */
const SPOKES = 8;

/** The end of a thread of a web, by its number and the share of the way out; no two reach equally far. */
function threadEnd(index: number, share: number): Point {
	let turn = ((index % SPOKES) / SPOKES) * Math.PI * 2 + 0.2;
	let far = (19.4 + scatter(index % SPOKES, 3) * 3) * share;
	return [Math.cos(turn) * far, Math.sin(turn) * far];
}

/** The stretch of a ring of a web between two threads, drawn in toward the middle as silk is. */
function ringOf(index: number, share: number): Point[] {
	let [from, to] = [threadEnd(index, share), threadEnd(index + 1, share)];
	return [from, [(from[0] + to[0]) * 0.43, (from[1] + to[1]) * 0.43], to];
}

/** The effects of the Loom. */
export const LOOM_EFFECTS: StyleEffects = {
	/** One that waits, with a light that runs along its threads. */
	"loom/web": animate({ ...WEB, frames: 8, rate: 3, loops: true }, SILKEN, (effect, frame) => {
		effect.mark(ball(0, 0, 18, 18, "s"));
		for (let share of [0.3, 0.58, 0.86])
			for (let index = 0; index < SPOKES; index++)
				effect.mark(limb(ringOf(index, share), 0.6, 0.6, index === frame ? "a" : "b"));
		for (let index = 0; index < SPOKES; index++)
			effect.mark(
				limb([[0, 0], threadEnd(index, 1)], 0.6, 0.6, index === frame ? "a" : "c"),
				ball(...threadEnd(index, 1), 1, 1, "a"),
			);
	}),
	/** One on fire, from its middle outward. */
	"loom/web-lit": animate(
		{ ...WEB, frames: 6, rate: 14, loops: false },
		SILKEN,
		(effect, frame) => {
			let burnt = (frame + 1) / 6;
			for (let index = 0; index < SPOKES; index++) {
				effect.mark(limb([threadEnd(index, burnt), threadEnd(index, 1)], 0.6, 0.6, "b"));
				let [x, y] = threadEnd(index, burnt);
				let tall = 3 + scatter(index, frame) * 3;
				effect.mark(
					ball(x, y - tall * 0.4, 2.6, tall, "h"),
					ball(x, y - tall * 0.2, 1.8, tall * 0.7, "g"),
				);
				effect.mark(ball(x, y, 1, tall * 0.4, "f"));
			}
			for (let share of [0.58, 0.86])
				if (share > burnt)
					for (let index = 0; index < SPOKES; index++)
						effect.mark(limb(ringOf(index, share), 0.6, 0.6, "g"));
		},
	),
	/** What is left of one until the next trip: the ends of its threads. */
	"loom/web-cut": animate({ ...WEB, frames: 1, rate: 1, loops: true }, SILKEN, (effect) => {
		for (let index = 0; index < SPOKES; index++) {
			let share = 0.62 + scatter(index, 5) * 0.2;
			let [x, y] = threadEnd(index, share);
			effect.mark(
				limb([[x + 1.4 - (index % 3), y + 1.6], [x, y], threadEnd(index, 1)], 0.6, 0.6, "c"),
				ball(...threadEnd(index, 1), 1, 1, "b"),
			);
		}
	}),
	/** The thread a Spiderling hangs from, swaying, with a drop of silk at its end and its shadow under it. */
	"loom/thread": animate(
		{ width: 20, height: 44, anchor: [10, 38], frames: 6, rate: 4, loops: true },
		SILKEN,
		(effect, frame) => {
			let sway = Math.sin((frame / 6) * Math.PI * 2) * 1.8;
			effect.mark(ball(0, 1, 5, 2, "k"));
			effect.mark(
				limb(
					[
						[0, -37],
						[sway * 0.3, -24],
						[sway, -11],
					],
					0.6,
					0.6,
					"b",
				),
				ball(sway, -10, 1.6, 2, "a"),
			);
		},
	),
};
