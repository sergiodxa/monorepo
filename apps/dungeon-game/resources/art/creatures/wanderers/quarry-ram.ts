/**
 * The quarry ram. Part of those who wander the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { coatsOf } from "../creature";
import { Figure, ball, flat, limb, pixels } from "../figure";

/** A horn that curls around itself beside a head, toward a side. */
function hornOf([x, y]: Point, side: number, size: number): Shape {
	let turns = Array.from({ length: 9 }, (_, index): Point => {
		let angle = -Math.PI / 2 + (index / 8) * Math.PI * 1.75;
		let far = size * (1 - index * 0.075);
		return [x + side * Math.cos(angle) * far, y + Math.sin(angle) * far];
	});
	return limb(turns, size * 0.44, size * 0.14, "deF");
}

/** The blocks of rock over the ram's back, which stand up while it gathers strength. */
function rocksOf(blocks: ReadonlyArray<readonly [x: number, y: number, size: number]>): Shape[] {
	return blocks.map(([x, y, size]) =>
		flat(
			[
				[x - size, y + size * 0.7],
				[x - size * 0.8, y - size * 0.6],
				[x, y - size],
				[x + size * 0.9, y - size * 0.5],
				[x + size, y + size * 0.7],
			],
			"b",
		),
	);
}

/** Lights the top of each block, and opens a crack in it. */
function dressRocks(
	figure: Figure,
	blocks: ReadonlyArray<readonly [x: number, y: number, size: number]>,
): void {
	for (let [x, y, size] of blocks) {
		figure.mark(
			flat(
				[
					[x - size * 0.7, y - size * 0.4],
					[x, y - size * 0.8],
					[x + size * 0.6, y - size * 0.4],
					[x, y - size * 0.1],
				],
				"a",
			),
			flat(
				[
					[x + size * 0.2, y + size * 0.6],
					[x + size * 0.8, y - size * 0.2],
					[x + size * 0.9, y + size * 0.6],
				],
				"c",
			),
		);
	}
}

/** The ram's eye, shut in pain. */
function ramEye({ isHurt, thrust }: Moment): string[] {
	if (isHurt) return ["o.o", ".o.", "o.o"];
	return thrust < 0 ? ["ooo", "xxo"] : ["oo.", "xxo"];
}

/** The ram from the side, its head down to its knees when it runs. */
function drawRamSide(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust } = moment;
	let rush = Math.max(0, thrust);
	let gather = Math.max(0, -thrust);
	let back = 25 + sink;
	let head: Point = [41 + rush * 4 - gather * 4 - (isHurt ? 3 : 0), 24 + sink + rush * 6 - gather];
	let leg = (hip: number, stride: number, tones: string): void => {
		let foot = hip + stride * 3;
		let lifted = Math.max(0, stride) * 2;
		figure.draw(
			limb(
				[
					[hip, back + 6],
					[foot, 40 - lifted],
				],
				2.8,
				2,
				tones,
			),
			ball(foot + 0.5, 41 - lifted, 2.6, 1.7, "K"),
		);
	};
	let run = rush > 0 ? rush * 2 : step;
	leg(18, -run, "ss");
	leg(35, run - gather * 0.8, "ss");
	figure.draw(ball(17, back + 1, 8, 8, "bbc"), ball(26, back, 11, 9.5, "bbc"));
	let blocks = [
		[14, back - 5 - gather * 2, 5.5],
		[32, back - 6 - gather * 2, 6],
		[23, back - 8 - gather * 3, 7],
		[18, back + 2, 5],
		[29, back + 2, 5.5],
	] as const;
	figure.draw(...rocksOf(blocks));
	dressRocks(figure, blocks);
	leg(15, run, "sS");
	leg(31, -run - gather * 0.8, "sS");
	figure.head([head[0] - 5, head[1] + 4], () => {
		let [x, y] = head;
		figure.draw(
			ball(x, y, 5.6, 5.4, "sS"),
			limb(
				[
					[x + 1, y + 1],
					[x + 6, y + 5],
				],
				4,
				2.9,
				"sS",
			),
		);
		figure.draw(hornOf([x - 5, y + 0.5], 1, 6.4));
		figure.mark(
			pixels(["oo"], Math.round(x + 7), Math.round(y + 4)),
			pixels(ramEye(moment), Math.round(x + 2), Math.round(y - 1)),
		);
	});
}

/** The ram looking at whoever plays, or away from them. */
function drawRamFront(figure: Figure, moment: Moment): void {
	let { sink, step, thrust, view } = moment;
	let rush = Math.max(0, thrust);
	let gather = Math.max(0, -thrust);
	let isUp = view === "up";
	let back = 22 + sink;
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 2;
		figure.draw(
			limb(
				[
					[28 + side * 6, back + 8],
					[28 + side * (6.5 + rush * 2), 40 - lifted],
				],
				3,
				2.2,
				"sS",
			),
			ball(28 + side * (6.5 + rush * 2), 41 - lifted, 2.9, 1.7, "K"),
		);
	}
	let drawHead = (): void => {
		let y = isUp ? 13 + sink - rush * 4 + gather * 2 : 25 + sink + rush * 6 - gather * 3;
		figure.head([28, y + 5], () => {
			figure.draw(ball(28, y, 6.4, 6, "sS"));
			if (!isUp) {
				figure.draw(ball(28, y + 5, 4.2, 4, "sS"));
				let eye = ramEye(moment);
				figure.mark(
					pixels(["o..o"], 26, Math.round(y + 6)),
					pixels(eye, 30, Math.round(y - 1)),
					pixels(
						eye.map((row) => Array.from(row).reverse().join("")),
						23,
						Math.round(y - 1),
					),
				);
			}
			figure.draw(hornOf([18.5, y], -1, 6.2));
			figure.draw(hornOf([37.5, y], 1, 6.2));
		});
	};
	if (isUp) drawHead();
	figure.draw(ball(28, back + 1, 11.5, 11, "bbc"));
	let blocks = [
		[21, back - 5 - gather * 2, 5.5],
		[35, back - 5 - gather * 2, 5.5],
		[28, back - 8 - gather * 3, 6.5],
		...(isUp
			? ([
					[23, back + 4, 5.5],
					[33, back + 4, 5.5],
				] as const)
			: []),
	] as const;
	figure.draw(...rocksOf(blocks));
	dressRocks(figure, blocks);
	if (!isUp) drawHead();
	else figure.draw(ball(28 + step, back + 11, 2.4, 3, "ab"));
}

/** The quarry ram. */
export const quarryRam: CreatureDrawing = {
	width: 58,
	height: 46,
	feet: [28, 42],
	shadow: 1.6,
	rest: "back",
	draw: (moment) => {
		let figure = new Figure(58, 46);
		if (moment.view === "side") drawRamSide(figure, moment);
		else drawRamFront(figure, moment);
		return figure;
	},
	palettes: coatsOf({
		a: "#d0c8c0",
		b: "#948c90",
		c: "#5c5464",
		d: "#f8e0a8",
		e: "#d0a060",
		f: "#885838",
		F: "#805030",
		s: "#705860",
		S: "#483840",
		K: "#30262e",
		x: "#ff9838",
	}),
};
