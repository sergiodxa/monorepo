/**
 * The necks of Tiamat, each with its head at the end: a long body of three tones with its belly in plates, the crest
 * down its back and a ring of gold. Where they go is told by the rules, which hit a head where it is painted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Emergence, HeadPose, Spot, TiamatView } from "~/app/services/game/tiamat/poses";

import { headSpot, LIFT, necksOf } from "~/app/services/game/tiamat/poses";

import type { Point, Shape } from "../../creatures/figure";
import type { LargeFigure } from "../../creatures/large-figure";

import { alongOf, lengthOf, platesOf } from "../../creatures/bosses/great";
import { curve, flat, limb } from "../../creatures/figure";

import type { Coat } from "./parts";

import { drawHead } from "./heads";
import { between, COATS, drawSparks, onBody, onFloor, SIGNS } from "./parts";

/** One neck in one of its pictures. */
export interface NeckLook {
	phase: Emergence;
	view: TiamatView;
	index: number;
	pose: HeadPose;
	/** Which of the two frames of a head that waits. */
	frame: number;
}

/** How far a head that waits sways, in measures. */
const SWAY = 1.2;

/** How wide the light around a neck that comes out of the circle is, in measures. */
const MOUTH = 14.6;

/** The joints of a neck in the picture, with its head as the last one. */
function jointsOf({ frame, index, phase, pose, view }: NeckLook): [Point, Point, Point, Point] {
	let { base, bend, head, low, mid } = necksOf(phase, view)[index]!;
	let put = onBody(phase);
	let lift = phase === 2 ? LIFT : 0;
	let goal = headSpot({ phase, view }, index, pose);
	let way = (frame + index) % 2 === 0 ? -1 : 1;
	let sway = pose === "rest" ? way * SWAY : 0;
	let end = onFloor(goal[0] + sway, goal[1]);
	if (pose === "tired") {
		let near = between(base, [low[0][0], low[0][1] + 6], 0.55);
		return [put(...base), put(...near), onFloor(low[0][0], low[0][1] + lift / 2), end];
	}
	let shift: Spot = [(goal[0] - head[0]) / 2, (goal[1] - head[1] - lift) / 2];
	return [
		put(...base),
		put(mid[0] + shift[0] * 0.3, mid[1] + shift[1] * 0.3),
		put(bend[0] + shift[0], bend[1] + shift[1]),
		end,
	];
}

/** How thick a neck is at a share of its length: narrower where it grows from her chest. */
function thicknessOf(phase: Emergence): (share: number) => number {
	if (phase === 0) return (share) => 14 - share * 6.4;
	return (share) => 12.6 - Math.min(1, share * 1.7) * 5.2;
}

/** The crest down the back of a neck, which the one in the middle hides from the front. */
function crestOf(line: Point[], { index, view }: NeckLook, coat: Coat): Shape[] {
	if (view === "down" && index === 2) return [];
	let way = view === "side" || index >= 2 ? 1 : -1;
	return alongOf(line, way, (on, share, long) => {
		if (share < 0.2 || share > 0.92) return [];
		return [
			flat([on(-long * 0.5, 5), on(-long * 0.7, 11.5 - share * 2), on(long * 0.4, 5)], coat.frill),
		];
	});
}

/** What shows along a neck by the side it is seen from: the plates of its belly, or the ones down its back. */
function coverOf(line: Point[], { phase, view }: NeckLook, { belly, frill, seam }: Coat): Shape[] {
	if (view === "up")
		return alongOf(line, 1, (on, share, long) =>
			share > 0.92
				? []
				: [flat([on(-long * 0.5, 0), on(0, 3), on(long * 0.6, 0), on(0, -3)], frill)],
		);
	let thick = (share: number): number => {
		if (view === "side") return 4 - share * 1.2;
		return phase === 0 ? 7.4 - share * 3.6 : 6.4 - Math.min(1, share * 1.7) * 2.6;
	};
	return platesOf(line, { aside: view === "side" ? 3.6 : 0, thick, way: 1 }, [belly, seam]);
}

/** Hides where a neck goes on under the floor, with a line of its light and sparks. */
function drawMouth(figure: LargeFigure, [across, up]: Spot, { frame, index }: NeckLook): void {
	let edge = Array.from({ length: 13 }, (_, step) => {
		let turn = Math.PI * (1 - step / 12);
		return onFloor(across + Math.cos(turn) * MOUTH, up + 1 - Math.sin(turn) * 4);
	});
	figure.mark(
		flat(
			[
				...edge,
				onFloor(across + MOUTH + 2, up - 14),
				onFloor(across + MOUTH - 6, up - 16),
				onFloor(across - MOUTH + 6, up - 16),
				onFloor(across - MOUTH - 2, up - 14),
			],
			"p",
		),
		limb(edge, 1.7, 1.7, SIGNS[index]![1]),
		limb(edge, 0.6, 0.6, "q"),
	);
	drawSparks(figure, { at: [across, up + 1], frame: frame + index, wide: MOUTH + 3 });
}

/** The ring of gold a neck wears, bent around it. */
function ringOf(line: Point[], thick: (share: number) => number, isBack: boolean): Point[] {
	let place = Math.floor(line.length * 0.56);
	let [from, to] = [line[place]!, line[place + 1]!];
	let [x, y] = [to[0] - from[0], to[1] - from[1]];
	let long = Math.hypot(x, y) || 1;
	let half = thick(place / line.length) + 0.6;
	return [-1, -0.6, 0, 0.6, 1].map((side) => {
		let bent = (1 - side * side) * (isBack ? 2.6 : -2.6);
		return [
			from[0] + (y / long) * half * side + (x / long) * bent,
			from[1] - (x / long) * half * side + (y / long) * bent,
		];
	});
}

/** Draws one neck with its head. */
export function drawNeck(figure: LargeFigure, look: NeckLook): void {
	let { base, turn } = necksOf(look.phase, look.view)[look.index]!;
	let isOut = look.phase === 0;
	drawAlong(figure, look, {
		joints: jointsOf(look),
		turn,
		mouth: isOut ? () => drawMouth(figure, base, look) : undefined,
	});
}

/** Where a neck goes, with its head as the last joint, and what hides the end it comes out by. */
export interface NeckLine {
	joints: readonly [Point, Point, Point, Point];
	/** How far the head turns seen from a side, in degrees. */
	turn?: number;
	mouth?: () => void;
}

/** Draws a neck and its head along any four joints, which lets a picture show one of them alone. */
export function drawAlong(
	figure: LargeFigure,
	look: NeckLook,
	{ joints, mouth, turn }: NeckLine,
): void {
	let { index, phase, pose, view } = look;
	let coat = COATS[index]!;
	let line = curve(joints).filter((_, place) => place % 2 === 0);
	let thick = thicknessOf(phase);
	figure.draw(...crestOf(line, look, coat));
	figure.draw(...lengthOf(line, thick, coat.tones));
	figure.draw(...coverOf(line, look, coat));
	mouth?.();
	figure.draw(limb(ringOf(line, thick, view === "up"), 1.5, 1.5, "gh"));
	figure.head(joints[2], () => drawHead(figure, { at: joints[3], index, pose, turn, view }));
}
