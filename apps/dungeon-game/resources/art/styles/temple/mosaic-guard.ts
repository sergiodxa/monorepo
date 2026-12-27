/**
 * The Mosaic Guard: a square soldier with a round shield and a spear, all of it made of small stones, under a crest
 * of loose ones. Beaten, it is a heap of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, reach, rod } from "../../creatures/figure";
import { drawEyes } from "../../creatures/human";

/** The side of a stone of its body with the joint beside it, in pixels. */
const STONE = 3;

/** A volume cut in square stones, whose joints show between them and where some are missing. */
function laid(shape: Shape, missing = 0): Shape {
	let joints: Shape = (x, y) => {
		if (shape(x, y) === null) return null;
		let [column, row] = [Math.floor(x + 90), Math.floor(y + 90)];
		let isJoint = column % STONE === 0 || row % STONE === 0;
		if (isJoint) return "k";
		let stone = Math.floor(column / STONE) * 7 + Math.floor(row / STONE) * 11;
		return stone % 13 < missing ? "o" : null;
	};
	return Object.assign(joints, shape.box === undefined ? {} : { box: shape.box });
}

/** One square stone, by its middle and half of its side. */
function stone([x, y]: Point, half: number, key: string): Shape {
	return flat(
		[
			[x - half, y - half],
			[x + half, y - half],
			[x + half, y + half],
			[x - half, y + half],
		],
		key,
	);
}

/** The head: a square helmet with a dark slit, under a crest of loose stones that hang in the air. */
function drawHelmet(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { view } = moment;
	let isSide = view === "side";
	for (let turn of isSide ? [20, -14, -48, -82, -116] : [-64, -32, 0, 32, 64]) {
		let [across, up] = reach([x, y - 1], turn, isSide ? 11.4 : 11);
		figure.draw(stone([across, up], 2.2, "e"));
		figure.mark(stone([across - 0.6, up - 0.6], 0.9, "d"));
	}
	let helmet = flat(
		[
			[x - 6.6, y - 6],
			[x + 6.6, y - 6],
			[x + 6.6, y + 5],
			[x + 3, y + 7],
			[x - 3, y + 7],
			[x - 6.6, y + 5],
		],
		"b",
	);
	figure.draw(helmet);
	figure.mark(laid(helmet, 1));
	if (view === "up") {
		figure.mark(
			flat(
				[
					[x - 2, y - 7],
					[x + 2, y - 7],
					[x + 1.6, y + 4],
					[x - 1.6, y + 4],
				],
				"e",
			),
		);
		return;
	}
	let front = isSide ? 3 : 0;
	figure.mark(
		flat(
			[
				[x - (isSide ? 1 : 5) + front, y - 2],
				[x + (isSide ? 3.4 : 5) + front, y - 2],
				[x + (isSide ? 3.4 : 5) + front, y + 1],
				[x + 1 + front, y + 1],
				[x + 1 + front, y + 7],
				[x - 1 + front, y + 7],
				[x - 1 + front, y + 1],
				[x - (isSide ? 1 : 5) + front, y + 1],
			],
			"o",
		),
	);
	drawEyes(figure, [x + front, y - 1.4], moment, ["xx", "xx"], 1);
}

/** The spear, as long as the body is tall. */
function drawSpear(figure: Figure, hand: Point, angle: number): void {
	figure.draw(rod(hand, angle, -9, 13, 0.9, "yY"));
	let [tip, neck] = [reach(hand, angle, 20), reach(hand, angle, 12)];
	figure.draw(flat([reach(neck, angle + 90, 2.6), tip, reach(neck, angle - 90, 2.6)], "w"));
}

/** The round shield, with a wave in the middle. */
function drawShield(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let [wide, tall] = view === "side" ? [4.4, 7] : [6.8, 6.8];
	let disc = ball(x, y, wide, tall, "de");
	figure.draw(disc);
	figure.mark(laid(disc));
	figure.mark(ball(x, y, wide * 0.42, tall * 0.42, "a"));
}

const BUILD: Biped = {
	x: 32,
	feet: 44,
	leg: { length: 6, width: 2.1, apart: 3.6, tones: "bc", foot: "c" },
	torso: { width: 6, height: 5.8, tones: "abc" },
	shoulders: 7.4,
	arm: { length: 7, width: 1.9, tones: "bc", hand: "b" },
	neck: 7,
	style: "swing",
	clothes: (figure, [x, y], { view }) => {
		let body = flat(
			[
				[x - (view === "side" ? 5 : 8.4), y - 6],
				[x + (view === "side" ? 5 : 8.4), y - 6],
				[x + (view === "side" ? 5 : 8.4), y - 1],
				[x + 5, y + 2],
				[x + 6.4, y + 7],
				[x - 6.4, y + 7],
				[x - 5, y + 2],
				[x - (view === "side" ? 5 : 8.4), y - 1],
			],
			"b",
		);
		let belt = flat(
			[
				[x - 6, y + 2],
				[x + 6, y + 2],
				[x + 6, y + 4],
				[x - 6, y + 4],
			],
			"y",
		);
		figure.draw(body, belt);
		figure.mark(laid(body, 2));
	},
	head: drawHelmet,
	held: drawSpear,
	other: (figure, hand, _angle, moment) => {
		if (moment.pose !== "stagger") drawShield(figure, hand, moment);
	},
};

/** The heap it leaves: its stones in no order, with the shield and the helmet on top. */
function drawHeap(figure: Figure, { view }: Moment): Figure {
	let way = view === "up" ? -1 : 1;
	for (let index = 0; index < 26; index++) {
		let across = ((index * 11) % 27) - 13;
		let row = Math.floor(index / 7);
		let near = 1 - row * 0.22;
		let at: Point = [32 + across * near * 1.2 * way, 46 - row * 3.4 + ((index * 5) % 3)];
		figure.draw(
			stone(
				at,
				1.6 + (index % 2) * 0.5,
				choose("b", [index % 5 === 0, "a"], [index % 3 === 0, "c"], [index % 7 === 0, "e"]),
			),
		);
	}
	let shield = ball(32 + 9 * way, 40, 6.4, 4.4, "de");
	let helmet = flat(
		[
			[27 - 6 * way, 30],
			[37 - 6 * way, 32],
			[36 - 6 * way, 40],
			[26 - 6 * way, 39],
		],
		"b",
	);
	figure.draw(shield, helmet);
	figure.mark(laid(shield), laid(helmet));
	figure.mark(ball(32 + 9 * way, 40, 2.6, 1.8, "a"));
	if (view !== "up")
		figure.mark(
			flat(
				[
					[28 - 6 * way, 34],
					[36 - 6 * way, 35.4],
					[36 - 6 * way, 37],
					[28 - 6 * way, 36],
				],
				"o",
			),
		);
	figure.draw(rod([32, 47], 82 * way, -16, 12, 0.9, "yY"));
	return figure;
}

/** The Mosaic Guard. */
export const MOSAIC_GUARD: StyleCreature = {
	head: 38,
	hint: "temple/picture",
	drawing: {
		width: 64,
		height: 58,
		feet: [32, 44],
		shadow: 1.1,
		rest: null,
		draw: (moment) =>
			moment.pose === "fall" && moment.frame === 1
				? drawHeap(new Figure(64, 58), moment)
				: drawBiped(new Figure(64, 58), BUILD, moment),
		palettes: coatsOf({
			a: "#f8f0dc",
			b: "#6cb8b0",
			c: "#347880",
			d: "#e87850",
			e: "#b83c40",
			f: "#702038",
			k: "#1c3c4c",
			y: "#f0c860",
			Y: "#a87838",
			x: "#ffe070",
		}),
	},
};
