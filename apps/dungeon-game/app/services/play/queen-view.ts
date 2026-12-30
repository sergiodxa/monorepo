/**
 * Where the view goes while Tiamat is out: far enough toward her that her heads and the crown over them stay in sight,
 * as far as the character does too. The view moves there as she comes out and back as she sinks, so it never jumps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Tiamat } from "~/app/services/game/tiamat/tiamat";
import type { Vector } from "~/app/services/game/types";

/** How far she reaches from the middle of her feet, up to her crown and to each side, in pixels, by how much is out. */
const REACH = { above: [198, 214, 214], side: 128 } as const;

/** The least room the view leaves around the feet of the character, in pixels. */
const KEEPS = { below: 24, side: 40 } as const;

/** Seconds the view takes to go to her once she begins to come out, and to go back before she is gone. */
const EASES = 1;

/** How far the view has gone toward her, from 0 to 1. Between two of her bars she stays out, and so does the view. */
function shareOf({ length, phase, stage, time }: Tiamat): number {
	let share = 1;
	if (stage === "rises" && phase === 0) share = time / EASES;
	if (stage === "sinks" || stage === "falls") share = (length - time) / Math.min(EASES, length);
	let eased = Math.min(1, Math.max(0, share));
	return eased * eased * (3 - 2 * eased);
}

/** A number moved as little as it takes to be between two others, and nearer the first when both cannot be. */
function between(value: number, least: number, most: number): number {
	return Math.max(least, Math.min(most, value));
}

/**
 * The middle of the view for a character at some place while she is out.
 * @param middle Where the middle of the view would be without her.
 */
export function middleWithQueen(
	tiamat: Tiamat,
	{ hero, middle, view }: { hero: Vector; middle: Vector; view: { width: number; height: number } },
): Vector {
	let half = { x: view.width / 2, y: view.height / 2 };
	let { at, phase } = tiamat;
	let isWide = half.x > REACH.side;
	let near = isWide
		? between(middle.x, at.x + REACH.side - half.x, at.x - REACH.side + half.x)
		: at.x;
	let to = {
		x: between(near, hero.x + KEEPS.side - half.x, hero.x - KEEPS.side + half.x),
		y: Math.max(
			hero.y + KEEPS.below - half.y,
			Math.min(middle.y, at.y - REACH.above[phase] + half.y),
		),
	};
	let share = shareOf(tiamat);
	return {
		x: middle.x + (to.x - middle.x) * share,
		y: middle.y + (to.y - middle.y) * share,
	};
}
