/**
 * The companions on the status: the face of each one over what is left of their life, in a row under the
 * character's own bars. Somebody on one knee blinks, and their bar is the time left to reach them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Artwork } from "~/resources/art/artwork";

import { headDrop } from "~/resources/art/people";
import { sizeOf, snap } from "~/resources/art/sprite";

import type { Fellow } from "./company-view";
import type { Area, HudLayout } from "./hud-layout";

import { BAR } from "./hud-layout";

/** The part of somebody's picture that is their face, in units. */
const FACE = { x: 5, y: 6, width: 14, height: 12 } as const;

/** The mark of somebody: its size with its edge and its bar, and the step to the next one. */
export const MARK = { width: 16, height: 18, bar: 3, step: 19 } as const;

/** How far under the mana the row goes, clear of the spells and of the allies they called. */
const UNDER = 13;

/** Where the row starts across on a phone held sideways, past the button that pauses. */
const BESIDE = 26;

/** How far under the life of a boss the row goes when both start at the left. */
const APART = 3;

/** The colors of the marks: their edge, what is behind a face, and each state of their bar. */
const PAINT = {
	edge: "#1a1624",
	back: "#39426e",
	alarm: "#b8283c",
	empty: "#332c42",
	full: "#58e8c0",
	low: "#f0b050",
	help: "#fff6c0",
} as const;

/** The share of life under which it shows as low. */
const LOW = 0.35;

/** Where the row goes, or null while the character is alone. */
export function companyArea(
	count: number,
	layout: HudLayout,
	{ boss, hasMagic }: { boss: Area | null; hasMagic: boolean },
): Area | null {
	if (count === 0) return null;
	let left = layout.isBeside ? BESIDE : BAR.x;
	let right = left + MARK.step * (count - 1) + MARK.width;
	let top = layout.mana + (hasMagic ? UNDER : 0);
	if (boss !== null && boss.left < right && boss.bottom > top)
		top = Math.max(top, boss.bottom + APART);
	return { left, top, right, bottom: top + MARK.height };
}

/** What the bar of somebody shows: their life, the time left on one knee, or the help they are getting. */
export function barOf({ kneel, life }: Pick<Fellow, "kneel" | "life">): {
	share: number;
	paint: string;
} {
	if (kneel === null) return { share: life, paint: life < LOW ? PAINT.low : PAINT.full };
	if (kneel.help > 0) return { share: kneel.help, paint: PAINT.help };
	return { share: kneel.left / kneel.lasts, paint: PAINT.alarm };
}

/** Draws the row. */
export function drawFellows(
	context: CanvasRenderingContext2D,
	fellows: ReadonlyArray<Fellow>,
	{ area, people, time }: { area: Area; people: Artwork["people"]; time: number },
): void {
	for (let [index, fellow] of fellows.entries()) {
		let [x, y] = [area.left + index * MARK.step, area.top];
		let isAlarm = fellow.kneel !== null && Math.sin(time * 7) > 0;
		context.fillStyle = PAINT.edge;
		context.fillRect(x, y, MARK.width, MARK.height);
		context.fillStyle = isAlarm ? PAINT.alarm : PAINT.back;
		context.fillRect(x + 1, y + 1, FACE.width, FACE.height);
		let picture = people[fellow.who].down[0]!;
		let scale = picture.width / sizeOf(picture).width;
		context.drawImage(
			picture,
			FACE.x * scale,
			(FACE.y + headDrop(fellow.who)) * scale,
			FACE.width * scale,
			FACE.height * scale,
			x + 1,
			y + 1,
			FACE.width,
			FACE.height,
		);
		let { paint, share } = barOf(fellow);
		let top = y + MARK.height - 1 - MARK.bar;
		context.fillStyle = PAINT.empty;
		context.fillRect(x + 1, top, FACE.width, MARK.bar);
		context.fillStyle = paint;
		context.fillRect(x + 1, top, Math.max(0.5, snap(FACE.width * Math.min(1, share))), MARK.bar);
	}
}
