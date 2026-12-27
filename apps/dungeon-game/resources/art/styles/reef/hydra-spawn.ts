/**
 * The Hydra Spawn: a round body with a shell of egg still on it, and three necks that open like the fingers of a
 * hand, each with a head that looks its own way. The bare skull caps are what the nest left on it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, curve, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The size of its picture. */
const SIZE = { width: 68, height: 60 } as const;

/** Where its body rests. */
const MIDDLE = 34;
const FEET = 47;

/** One of its heads: a wedge of jaws with a crest behind, seen from the side it looks to. */
function drawHead(figure: Figure, [x, y]: Point, way: -1 | 0 | 1, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isOpen = thrust !== 0;
	if (view === "up" && way === 0) {
		figure.draw(
			ball(x, y - 1, 4.4, 4, "bc"),
			flat(
				[
					[x - 2.4, y + 4],
					[x - 8.4, y + 1],
					[x - 5, y - 1.4],
					[x - 7, y - 7],
					[x - 2.4, y - 4.6],
					[x, y - 9],
					[x + 2.4, y - 4.6],
					[x + 7, y - 7],
					[x + 5, y - 1.4],
					[x + 8.4, y + 1],
					[x + 2.4, y + 4],
				],
				"e",
			),
		);
		for (let across of [-4.6, 0, 4.6])
			figure.mark(
				limb(
					[
						[x, y + 1],
						[x + across, y - 4.6 - (across === 0 ? 1.6 : 0)],
					],
					0.5,
					0.5,
					"f",
				),
			);
		return;
	}
	if (way === 0) {
		figure.draw(
			flat(
				[
					[x - 4, y],
					[x - 7.6, y - 5],
					[x - 2, y - 4],
					[x, y - 7.6],
					[x + 2, y - 4],
					[x + 7.6, y - 5],
					[x + 4, y],
				],
				"e",
			),
			ball(x, y, 4.8, 4.2, "abc"),
			ball(x, y + 3, 3.6, 2.8, "ab"),
		);
		if (isOpen) {
			figure.mark(ball(x, y + 4, 2.8, 2, "r"));
			figure.mark(pixels(["w..w"], Math.round(x - 2), Math.round(y + 3)));
		}
		let eyes = isHurt || isTired ? "o...o" : "x...x";
		figure.mark(pixels([eyes], Math.round(x - 2.5), Math.round(y - 1)));
		return;
	}
	let gape = isOpen ? 2.6 : 0.6;
	figure.draw(
		flat(
			[
				[x - way, y - 3],
				[x - way * 7, y - 6],
				[x - way * 5, y - 1],
				[x - way * 7.4, y + 2],
				[x - way * 2, y + 3],
			],
			"e",
		),
		limb(
			[
				[x, y + 1],
				[x + way * 6, y + 2 + gape],
			],
			2.6,
			1.2,
			"bc",
		),
		limb(
			[
				[x, y - 1],
				[x + way * 7, y - gape * 0.4],
			],
			3.8,
			1.7,
			"abc",
		),
	);
	if (isOpen) {
		figure.mark(
			limb(
				[
					[x + way * 2, y + 1.6],
					[x + way * 6, y + 1.4],
				],
				0.8,
				0.6,
				"r",
			),
		);
		for (let far of [4, 6]) figure.mark(ball(x + way * far, y + 1, 0.6, 0.9, "w"));
	}
	figure.mark(ball(x + way, y - 1.6, 1, 0.9, isHurt || isTired ? "o" : "x"));
}

/** A neck from the body to its head, with the paler scales of its throat. */
function drawNeck(figure: Figure, places: ReadonlyArray<Point>, view: Moment["view"]): void {
	let line = curve(places);
	figure.draw(limb(line, 3.6, 2.6, "abc"));
	if (view === "up") return;
	for (let [index, [x, y]] of line.entries())
		if (index % 2 === 1) figure.mark(ball(x + 0.6, y + 0.4, 1.3, 0.7, "y"));
}

/** Its body with the legs, the tail and the piece of egg it still wears. */
function drawBody(figure: Figure, { sink, step, view }: Moment): void {
	let y = FEET - 9 + sink;
	let isSide = view === "side";
	if (isSide)
		figure.draw(
			limb(
				curve([
					[MIDDLE - 8, y + 2],
					[MIDDLE - 16, y + 5],
					[MIDDLE - 22, y - 1 - step],
				]),
				3.6,
				0.8,
				"abc",
			),
		);
	if (view === "up")
		figure.draw(
			limb(
				curve([
					[MIDDLE, y + 3],
					[MIDDLE + 5, y + 9],
					[MIDDLE + 12 + step, y + 9],
				]),
				3.4,
				0.8,
				"abc",
			),
		);
	for (let side of [-1, 1]) {
		let lift = side === step ? 1.6 : 0;
		let x = MIDDLE + side * (isSide ? 5 : 7.4);
		figure.draw(ball(x + (isSide ? step * side * 1.6 : 0), FEET - 2.4 - lift, 3.8, 3, "bc"));
	}
	figure.draw(ball(MIDDLE, y, isSide ? 11 : 11.6, 8, "abc"));
	if (view !== "up") figure.mark(ball(MIDDLE + (isSide ? 4 : 0), y + 3, 6, 3.6, "yY"));
	let shell = isSide ? -5 : 0;
	if (view === "down") return;
	figure.draw(
		flat(
			[
				[MIDDLE + shell - 7, y - 4],
				[MIDDLE + shell - 4, y - 8.6],
				[MIDDLE + shell + 1, y - 9.6],
				[MIDDLE + shell + 6, y - 6.6],
				[MIDDLE + shell + 7, y - 1],
				[MIDDLE + shell + 4, y - 3],
				[MIDDLE + shell + 1.4, y + 1],
				[MIDDLE + shell - 1.4, y - 2],
				[MIDDLE + shell - 4, y],
			],
			"w",
		),
	);
	figure.mark(ball(MIDDLE + shell + 2, y - 5, 2, 1.4, "W"));
}

/** It on its feet, with its necks as high or as far as the moment asks. */
function drawStanding(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	let { frame, isTired, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	let base = FEET - 13 + sink;
	let droop = isTired ? 7 : 0;
	let sway = (index: number) => ((frame + index) % 2 === 0 ? 0 : 1.2) + step * (index - 1) * 0.6;
	let reachOut = Math.max(0, thrust);
	let rear = Math.max(0, -thrust);
	let heads: Array<[places: Point[], way: -1 | 0 | 1]> = isSide
		? [
				[
					[
						[MIDDLE + 1, base],
						[MIDDLE - 5 - rear * 3 + reachOut * 8, base - 12 + droop],
						[
							MIDDLE - 1 - rear * 5 + reachOut * 13,
							base - 21 + droop * 1.6 + sway(0) + reachOut * 7,
						],
					],
					1,
				],
				[
					[
						[MIDDLE + 4, base],
						[MIDDLE + 7 - rear * 3 + reachOut * 5, base - 9 + droop],
						[
							MIDDLE + 10 - rear * 6 + reachOut * 9,
							base - 13 + droop * 1.4 + sway(1) + reachOut * 4,
						],
					],
					1,
				],
				[
					[
						[MIDDLE + 6, base + 3],
						[MIDDLE + 12 - rear * 3 + reachOut * 3, base + 2],
						[MIDDLE + 17 - rear * 5 + reachOut * 5, base - 2 + droop * 0.6 + sway(2)],
					],
					1,
				],
			]
		: [
				[
					[
						[MIDDLE - 5, base],
						[MIDDLE - 14 - rear * 2 + reachOut * 3, base - 5 + droop],
						[
							MIDDLE - 18 - rear * 2 + reachOut * 5,
							base - 12 + droop * 1.2 + sway(0) + reachOut * 8,
						],
					],
					-1,
				],
				[
					[
						[MIDDLE + 5, base],
						[MIDDLE + 14 + rear * 2 - reachOut * 3, base - 5 + droop],
						[
							MIDDLE + 18 + rear * 2 - reachOut * 5,
							base - 12 + droop * 1.2 + sway(2) + reachOut * 8,
						],
					],
					1,
				],
				[
					[
						[MIDDLE, base],
						[MIDDLE - 3, base - 11 + droop + reachOut * 8],
						[MIDDLE + 1, base - 19 - rear * 2 + droop * 1.4 + sway(1) + reachOut * 13],
					],
					0,
				],
			];
	let drawHeads = () =>
		heads.map(([places, way]) => {
			drawNeck(figure, places, view);
			return () => drawHead(figure, places.at(-1)!, way, moment);
		});
	if (view === "up") {
		let draws = drawHeads();
		for (let draw of draws) figure.head([MIDDLE, base], draw);
		drawBody(figure, moment);
		return figure;
	}
	drawBody(figure, moment);
	for (let draw of drawHeads()) figure.head([MIDDLE, base], draw);
	return figure;
}

/** It on the floor: the body on its side, and every neck where it fell. */
function drawFallen(moment: Moment): Figure {
	let figure = new Figure(SIZE.width, SIZE.height);
	let way = choose<-1 | 1>(1, [moment.view === "up", -1]);
	let at = (x: number, y: number): Point => [MIDDLE + x * way, y];
	let closed: Moment = { ...moment, view: "side", thrust: 0, isHurt: true };
	let necks: Array<[Point[], -1 | 1]> = [
		[[at(2, 40), at(9, 33), at(18, 34)], way],
		[[at(3, 43), at(12, 45), at(21, 43)], way],
		[[at(-1, 41), at(-8, 34), at(-16, 37)], way === 1 ? -1 : 1],
	];
	if (moment.view !== "side") necks[1] = [[at(1, 44), at(5, 50), at(14, 51)], way];
	figure.draw(ball(MIDDLE, 42, 11, 6.4, "abc"));
	figure.mark(ball(MIDDLE - 2 * way, 43.6, 6, 3, "yY"));
	for (let [places, side] of necks) {
		drawNeck(figure, places, "side");
		figure.head([MIDDLE, 42], () => drawHead(figure, places.at(-1)!, side, closed));
	}
	figure.draw(
		flat([at(-8, 47), at(-12, 43), at(-15, 47), at(-12, 49)], "w"),
		flat([at(-3, 49), at(0, 46), at(2, 50)], "w"),
	);
	return figure;
}

/** The Hydra Spawn. */
export const HYDRA_SPAWN: StyleCreature = {
	head: 36,
	drawing: {
		width: SIZE.width,
		height: SIZE.height,
		feet: [MIDDLE, FEET],
		shadow: 1.2,
		rest: null,
		draw: (moment) =>
			moment.pose === "fall" && moment.frame === 1 ? drawFallen(moment) : drawStanding(moment),
		palettes: coatsOf({
			a: "#b8a0f0",
			b: "#8060c0",
			c: "#483478",
			d: "#ffa060",
			e: "#f07850",
			f: "#a03c40",
			y: "#f0dca0",
			Y: "#c49868",
			w: "#f8f4e4",
			W: "#c8bca8",
			r: "#a82848",
			x: "#e0ff60",
		}),
	},
};
