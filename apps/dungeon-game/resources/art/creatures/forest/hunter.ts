/**
 * The hunter, who waits among the leaves. Part of the creatures of the forest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels, reach, rod } from "../figure";
import { drawHead, personAt } from "../human";

/** A hunter's hood over the character's head, with only the eyes in sight. */
function drawHood(figure: Figure, [x, y]: Point, moment: Moment): void {
	drawHead(figure, [x, y], moment, "cropped");
	let { view } = moment;
	if (view === "up") {
		figure.draw(
			ball(x, y - 0.5, 8, 7.6, "def"),
			flat(
				[
					[x - 4, y + 4],
					[x + 4, y + 4],
					[x, y + 11],
				],
				"f",
			),
		);
		return;
	}
	let isSide = view === "side";
	let face = ball(x + (isSide ? 3.5 : 0), y + 3, isSide ? 5 : 5.6, 3.6, "s");
	let cloth = [
		ball(x - (isSide ? 0.5 : 0), y - 0.5, 8, 7.6, "def"),
		flat(
			[
				[x - (isSide ? 7 : 2), y - (isSide ? 1 : 6)],
				[x + (isSide ? -9 : 0), y - (isSide ? 9 : 11)],
				[x + (isSide ? 2 : 5), y - 6],
			],
			"d",
		),
	];
	figure.draw(
		...cloth.map(
			(shape): Shape =>
				(column, row) =>
					face(column, row) === null ? shape(column, row) : null,
		),
	);
	figure.draw(...(isSide ? [ball(x + 4, y + 6, 4, 2, "rR")] : [ball(x, y + 6, 5.4, 2.2, "rR")]));
}

/** A crossbow, with its bolt while it is loaded. */
function drawCrossbow(figure: Figure, hand: Point, angle: number, { thrust }: Moment): void {
	let isLoaded = thrust <= 0;
	let nose = reach(hand, angle, 5);
	let tips = [-90, 90].map((side) => reach(reach(nose, angle + side, 6), angle + 180, 2.5));
	let string = isLoaded ? reach(hand, angle, -1) : reach(hand, angle, 2.5);
	figure.draw(rod(hand, angle, -3, 6, 1.2, "kK"));
	figure.draw(limb([tips[0]!, nose, tips[1]!], 1, 1, "mM"));
	figure.mark(limb([tips[0]!, string, tips[1]!], 0.55, 0.55, "w"));
	if (isLoaded) figure.mark(rod(hand, angle, 0, 8, 0.6, "y"));
}

const HUNTER: Biped = {
	...personAt([22, 34]),
	style: "shoot",
	head: drawHood,
	back: (figure, [x, y], { step, view }) => {
		let back = view === "side" ? -3 : 0;
		figure.draw(
			flat(
				[
					[x - 4, y - 5],
					[x + 4 + back, y - 5],
					[x + 7 + back * 2, y + 6 + step * 0.5],
					[x + back, y + 7],
					[x - 7 + back * 0.5, y + 6 - step * 0.5],
				],
				"e",
			),
			flat(
				[
					[x + 1 + back, y - 4],
					[x + 4 + back, y - 5],
					[x + 7 + back * 2, y + 6],
				],
				"f",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x - 4, y - 3],
					[x + 3, y + 2],
				],
				0.8,
				0.8,
				"K",
			),
		);
		figure.mark(pixels(["yy"], x - 1, Math.floor(y)));
	},
	held: drawCrossbow,
};

/** The hunter, who waits among the leaves. */
export const hunter: CreatureDrawing = {
	width: 44,
	height: 42,
	feet: [22, 34],
	shadow: 1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(44, 42), HUNTER, moment),
	palettes: coatsOf({
		a: "#c09870",
		b: "#886040",
		c: "#54382c",
		d: "#78b060",
		e: "#3c7848",
		f: "#234c38",
		h: "#403440",
		l: "#786878",
		H: "#2c2430",
		s: "#e8b888",
		S: "#b07850",
		k: "#c08850",
		K: "#704424",
		m: "#c8d0dc",
		M: "#707c94",
		r: "#d84840",
		R: "#902838",
		y: "#f8d050",
		x: "#403020",
	}),
};
