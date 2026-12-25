/**
 * The words over the foes that were just hit with something that does better or worse than usual. They
 * rise from the head and fade, over the dark, each in the color of its verdict.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { snap } from "~/resources/art/sprite";

import { BUBBLE, headOf } from "../bubbles";
import { WORD_TIME } from "../effects";
import { widthOf, writeEdged } from "../lettering";
import { VERDICT_COLORS } from "../verdicts";

import type { Brush, Scene } from "./scene";

/**
 * Pixels a word starts over the head, which leave room for the bubble of a foe that has just noticed the
 * character, and climbs; how near the edges of the screen it gets, and the share of its time it fades in.
 */
const RISE = {
	from: BUBBLE.height + BUBBLE.tail + 2,
	height: 9,
	edge: 3,
	top: 10,
	fades: 0.3,
} as const;

/** Writes the words, from where the room is on the screen. */
export function drawVerdicts({ context, size }: Brush, scene: Scene, origin: Vector): void {
	for (let { species, time, verdict, x, y } of scene.effects.words) {
		let word = scene.verdicts[verdict];
		let share = time / WORD_TIME;
		let wide = widthOf(word);
		let left = snap(origin.x + x - wide / 2);
		let climbed = RISE.height * (1 - (1 - share) ** 3);
		let baseline = snap(origin.y + y - headOf(species) - RISE.from - climbed);
		context.globalAlpha = Math.min(1, (1 - share) / RISE.fades);
		writeEdged(
			context,
			word,
			{
				x: Math.max(RISE.edge, Math.min(size.visible - RISE.edge - wide, left)),
				y: Math.max(RISE.top, baseline),
			},
			VERDICT_COLORS[verdict],
		);
	}
	context.globalAlpha = 1;
}
