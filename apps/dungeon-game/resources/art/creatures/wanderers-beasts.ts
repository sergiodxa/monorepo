/**
 * The wanderers that go on four legs or on wings, all of stone and crystal: a mole split open like a
 * geode, a heron cut out of a prism, and a tortoise that carries a sundial on its shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "./creature";
import type { Point } from "./figure";

import { coatsOf } from "./creature";
import { ball, curve, Figure, flat, limb, pixels } from "./figure";

/** An eye of light, crossed out in pain and half shut without breath. */
function drawEye(figure: Figure, [x, y]: Point, { isHurt, isTired }: Moment): void {
	let open = isTired ? ["xx"] : ["xw", "xx"];
	let grid = isHurt ? ["x.x", ".x.", "x.x"] : open;
	figure.mark(pixels(grid, Math.round(x - 1), Math.round(y - 1)));
}

/** A crystal that grows from a place, leaning to a side, lit on its left face. */
function drawCrystal(figure: Figure, [x, y]: Point, size: number, lean: number): void {
	let wide = size * 0.3 + 0.9;
	let tip: Point = [x + lean, y - size];
	figure.draw(
		flat([[x - wide, y + 1], [x - wide + lean * 0.6, y - size * 0.6], tip, [x, y + 1]], "d"),
		flat([[x, y + 1], tip, [x + wide + lean * 0.6, y - size * 0.55], [x + wide, y + 1]], "e"),
	);
}

/** A digging claw: a thick arm and three nails of crystal, toward a side. */
function drawClaw(figure: Figure, from: Point, to: Point, side: number): void {
	figure.draw(limb([from, to], 3.4, 3.8, "abc"));
	for (let nail of [-1, 0, 1]) {
		let base: Point = [to[0] + side * 2.4, to[1] + nail * 2.2];
		figure.draw(limb([base, [base[0] + side * 4, base[1] + 1.4 + nail * 0.5]], 1.2, 0.5, "de"));
	}
}

/** The mole from the side: its back split open, and the claws that go down first. */
function drawMoleSide(figure: Figure, moment: Moment): void {
	let { isHurt, sink, step, thrust } = moment;
	let gather = Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let y = 28 + sink - (isHurt ? 1 : 0);
	let x = 25 + rush * 2 - gather * 2;
	drawClaw(figure, [x + 9, y + 6], [x + 16 + rush * 3 - step * 2, 37 - gather * 9 - rush * 3], 1);
	figure.draw(
		limb(
			[
				[x - 14, y + 6],
				[x - 20, y + 3 - step],
			],
			2,
			0.8,
			"bc",
		),
		ball(x - 9, 39, 4.6, 2.6, "bc"),
		ball(x, y, 17, 12.5, "abc"),
	);
	let open: Point = [x - 4, y - 7];
	figure.mark(ball(open[0], open[1] + 1, 11, 5, "F"), ball(open[0], open[1] + 2, 9, 3.4, "f"));
	let grow = 1 + gather * 0.35;
	drawCrystal(figure, [open[0] - 7, open[1] + 3], 7 * grow, -2.5);
	drawCrystal(figure, [open[0] + 6, open[1] + 3], 8 * grow, 2.5);
	drawCrystal(figure, [open[0] - 1, open[1] + 4], 11 * grow, 0);
	let nose: Point = [x + 23 + rush * 2, y + 4 - gather * 6 + rush];
	figure.head([x + 11, y + 3], () => {
		figure.draw(
			ball(x + 13, y + 2 - gather * 3, 7.4, 7, "abc"),
			limb([[x + 14, y + 3 - gather * 3], nose], 5, 2.4, "abc"),
		);
		figure.draw(ball(nose[0] + 1, nose[1], 2.4, 2.4, "de"));
		drawEye(figure, [x + 15, y - gather * 3], moment);
	});
	drawClaw(figure, [x + 5, y + 7], [x + 11 + rush * 6 + step * 2, 38 - gather * 11 - rush], 1);
}

/** The mole from the front, or from behind with its whole back open. */
function drawMoleFront(figure: Figure, moment: Moment): void {
	let { sink, step, thrust, view } = moment;
	let gather = Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let isUp = view === "up";
	let [x, y]: Point = [28, 27 + sink];
	figure.draw(ball(x - 9, 39, 4, 2.6, "bc"), ball(x + 9, 39, 4, 2.6, "bc"));
	figure.draw(ball(x, y, 15.5, 13, "abc"));
	let grow = 1 + gather * 0.35;
	let open: Point = [x, y - (isUp ? 4 : 9)];
	figure.mark(ball(open[0], open[1], 10, isUp ? 7 : 3.6, "F"));
	drawCrystal(figure, [x - 6, open[1] + 2], 7 * grow, -2.5);
	drawCrystal(figure, [x + 6, open[1] + 2], 7 * grow, 2.5);
	drawCrystal(figure, [x, open[1] + 3], 10 * grow, 0);
	for (let side of [-1, 1]) {
		let hand: Point = [
			x + side * (17 - rush * 7),
			35 - gather * 14 + rush * 3 + step * side * 1.5 - (isUp ? rush * 12 : 0),
		];
		drawClaw(figure, [x + side * 12, y + 4], hand, side);
	}
	if (isUp) {
		figure.draw(
			limb(
				[
					[x, y + 11],
					[x + step * 2, y + 16],
				],
				1.8,
				0.8,
				"bc",
			),
		);
		figure.head([x, y - 8], () => figure.mark(ball(x, y + 2, 4, 2, "e")));
		return;
	}
	figure.head([x, y + 6], () => {
		let face = y + 3 - gather * 4 + rush * 2;
		figure.draw(ball(x, face, 7.6, 7, "abc"), ball(x, face + 4, 4.4, 4, "ab"));
		figure.draw(ball(x, face + 5, 2.4, 2.2, "de"));
		drawEye(figure, [x - 4, face - 1], moment);
		drawEye(figure, [x + 4, face - 1], moment);
	});
}

/** The geode mole. */
export const geodeMole: CreatureDrawing = {
	width: 56,
	height: 44,
	feet: [28, 41],
	shadow: 1.7,
	rest: "flat",
	draw: (moment) => {
		let figure = new Figure(56, 44);
		if (moment.view === "side") drawMoleSide(figure, moment);
		else drawMoleFront(figure, moment);
		return figure;
	},
	palettes: coatsOf({
		a: "#a89c94",
		b: "#746a70",
		c: "#463e4c",
		d: "#e8b8ff",
		e: "#a45ce0",
		f: "#5c2c90",
		F: "#2e1a48",
		x: "#ffe070",
	}),
};

/** A wing of glass blades from a shoulder, as far open as a number from 0 to 1 says. */
function drawWing(figure: Figure, [x, y]: Point, side: number, open: number): void {
	let blades = ["c", "e", "b", "d"];
	for (let [index, key] of blades.entries()) {
		let far = 11 + open * 7 - index * 1.6;
		let rise = open * (13 - index * 5) - 6 - index * 2;
		let tip: Point = [x + side * far, y - rise];
		figure.draw(flat([[x, y - 3 + index], tip, [x + side * 3, y + 4 + index]], key));
	}
}

/** The heron's head, a wedge of glass with its crest and its beak, toward a direction. */
function drawBeak(figure: Figure, [x, y]: Point, tip: Point, moment: Moment): void {
	figure.draw(
		flat(
			[
				[x - 3, y - 2],
				[x - 10, y - 5],
				[x - 2, y + 1],
			],
			"e",
		),
		ball(x, y, 4.4, 3.8, "abc"),
	);
	figure.draw(limb([[x + 2.5, y + 0.5], tip], 1.9, 0.6, "gG"));
	drawEye(figure, [x + 1, y - 1], moment);
}

/** The faces a body of glass is cut in, which split the light in colors. */
function cutFacets(figure: Figure, [x, y]: Point): void {
	figure.mark(
		flat(
			[
				[x - 5, y - 3],
				[x, y - 5],
				[x - 1, y + 1],
			],
			"w",
		),
		flat(
			[
				[x, y - 5],
				[x + 5, y - 2],
				[x - 1, y + 1],
			],
			"d",
		),
		flat(
			[
				[x + 5, y - 2],
				[x + 3, y + 4],
				[x - 1, y + 1],
			],
			"e",
		),
		flat(
			[
				[x - 5, y - 3],
				[x - 1, y + 1],
				[x - 4, y + 4],
			],
			"f",
		),
	);
}

/** The bands of color along a neck of glass. */
function bandNeck(figure: Figure, joints: ReadonlyArray<Point>): void {
	for (let [index, key] of ["f", "e", "d"].entries()) {
		let at = joints[2 + index * 3];
		if (at !== undefined) figure.mark(ball(at[0], at[1], 1.8, 1.2, key));
	}
}

/** The heron from the side: its neck folds back before the thrust, and goes all the way out in it. */
function drawHeronSide(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust } = moment;
	let gather = Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let y = 34 + sink;
	for (let side of [-1, 1]) {
		let foot = 24 + side * 2 + step * side * 5;
		let lifted = Math.max(0, step * side) * 3;
		figure.draw(
			limb(
				[
					[24 + side, y + 5],
					[23 + side * 2, 48],
					[foot, 58 - lifted],
				],
				1.1,
				0.8,
				"gG",
			),
		);
		figure.draw(
			limb(
				[
					[foot - 1, 59 - lifted],
					[foot + 4, 59 - lifted],
				],
				0.8,
				0.6,
				"G",
			),
		);
	}
	figure.draw(
		flat(
			[
				[14, y - 2],
				[4, y + 5],
				[8, y + 7],
				[18, y + 5],
			],
			"c",
		),
	);
	figure.draw(ball(22, y, 10.5, 7, "abc"));
	let head: Point = [
		27 - gather * 3 + rush * 8 - (isHurt ? 4 : 0),
		11 + sink + rush * 13 - gather + (isTired ? 5 : 0),
	];
	let neck = curve([[29, y - 2], [32 + rush * 3, y - 8], [24 + rush * 9, y - 14 + rush * 4], head]);
	figure.draw(limb(neck, 3, 2, "abc"));
	bandNeck(figure, neck);
	cutFacets(figure, [26, y]);
	figure.head([head[0], head[1] + 3], () => {
		let tip: Point = [head[0] + 14, head[1] + 2 + rush * 2 + (isTired ? 4 : 0)];
		drawBeak(figure, head, tip, moment);
	});
	drawWing(figure, [23, y], -1, Math.max(gather, isHurt ? 0.6 : 0));
}

/** The heron from the front or from behind, its wings half open while it splits the light. */
function drawHeronFront(figure: Figure, moment: Moment): void {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let gather = Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let isUp = view === "up";
	let y = 34 + sink;
	for (let side of [-1, 1]) {
		let lifted = Math.max(0, step * side) * 3;
		figure.draw(
			limb(
				[
					[24 + side * 3, y + 5],
					[24 + side * 3.5, 58 - lifted],
				],
				1.1,
				0.8,
				"gG",
			),
		);
		figure.draw(
			limb(
				[
					[22 + side * 4, 59 - lifted],
					[26 + side * 4, 59 - lifted],
				],
				0.8,
				0.8,
				"G",
			),
		);
	}
	let open = Math.max(gather, rush * 0.7, isHurt ? 0.5 : 0);
	if (!isUp) for (let side of [-1, 1]) drawWing(figure, [24 + side * 5, y], side, open);
	figure.draw(ball(24, y, 8, 8, "abc"));
	let way = isUp ? -1 : 1;
	let head: Point = [24, 12 + sink + (isTired ? 5 : 0) + rush * (isUp ? 0 : 10) - gather * 2];
	let bend = isTired ? 4 : 2;
	let neck = curve([[24, y - 4], [24 + bend, y - 11], head]);
	figure.draw(limb(neck, 3, 2.1, "abc"));
	bandNeck(figure, neck);
	if (!isUp) cutFacets(figure, [24, y + 1]);
	if (isUp) for (let side of [-1, 1]) drawWing(figure, [24 + side * 4, y - 1], side, open);
	figure.head([24, head[1] + 3], () => {
		let [x, top] = head;
		figure.draw(
			flat(
				[
					[x - 2, top - 2],
					[x, top - 8],
					[x + 2, top - 2],
				],
				"e",
			),
		);
		if (isUp)
			figure.draw(
				limb(
					[
						[x, top],
						[x, top + way * (4 + rush * 6)],
					],
					1.7,
					0.6,
					"gG",
				),
			);
		figure.draw(ball(x, top, 4.4, 4, "abc"));
		if (isUp) return;
		drawEye(figure, [x - 2, top - 1], moment);
		drawEye(figure, [x + 3, top - 1], moment);
		figure.draw(
			limb(
				[
					[x, top + 2],
					[x, top + 9 + rush * 4],
				],
				1.9,
				0.6,
				"gG",
			),
		);
	});
}

/** The prism heron. */
export const prismHeron: CreatureDrawing = {
	width: 48,
	height: 62,
	feet: [24, 59],
	shadow: 1,
	rest: "side",
	draw: (moment) => {
		let figure = new Figure(48, 62);
		if (moment.view === "side") drawHeronSide(figure, moment);
		else drawHeronFront(figure, moment);
		return figure;
	},
	palettes: coatsOf({
		a: "#f0ffff",
		b: "#98dcf0",
		c: "#4c88c0",
		d: "#fff0a0",
		e: "#f088b8",
		f: "#9858c0",
		g: "#f8d078",
		G: "#a87038",
		x: "#403070",
	}),
};

/** The dial on the shell: its face, the marks of the hours, and the blade that gives the shadow. */
function drawDial(figure: Figure, [x, y]: Point, { frame, isTired, thrust, view }: Moment): void {
	let lit = thrust !== 0 && !isTired;
	figure.draw(ball(x, y + 1.5, 12.5, 5, "K"), ball(x, y, 12.5, 5, "g"));
	figure.mark(ball(x, y, 9.6, 3.4, lit ? "h" : "G"));
	for (let hour of [0, 1, 2, 3, 4, 5, 6, 7]) {
		let angle = (hour / 8) * Math.PI * 2;
		let at: Point = [x + Math.cos(angle) * 11, y + Math.sin(angle) * 4.1];
		figure.mark(pixels(["K"], Math.round(at[0] - 0.5), Math.round(at[1] - 0.5)));
	}
	let turn = thrust * 7 + (frame % 2) - 5;
	figure.mark(
		flat(
			[
				[x - 1, y],
				[x + turn, y + 3.2],
				[x + turn + 2, y + 2.4],
				[x + 1, y],
			],
			"K",
		),
	);
	let blade: Point[] =
		view === "side"
			? [
					[x - 5, y + 1],
					[x + 4, y - 10],
					[x + 4, y + 1],
				]
			: [
					[x - 2, y + 1],
					[x, y - 10],
					[x + 2, y + 1],
				];
	figure.draw(flat(blade, lit ? "d" : "e"));
}

/** The tortoise: a slab of a shell, legs like pillars, and a head that hides before it strikes. */
function drawTortoise(moment: Moment): Figure {
	let { isHurt, isTired, sink, step, thrust, view } = moment;
	let figure = new Figure(64, 48);
	let hides = isHurt ? 1 : Math.max(0, -thrust);
	let rush = Math.max(0, thrust);
	let isSide = view === "side";
	let isUp = view === "up";
	let x = 32;
	let y = 30 + sink - rush * 2;
	let legs = isSide ? [-12, -7, 8, 13] : [-14, 14];
	for (let [index, at] of legs.entries()) {
		let stride = (index % 2 === 0 ? 1 : -1) * step;
		let lifted = Math.max(0, stride) * 2;
		let foot = x + at + (isSide ? stride * 2 : 0) + Math.sign(at) * rush * 2;
		figure.draw(
			limb(
				[
					[x + at, y + 4],
					[foot, 42 - lifted],
				],
				4,
				3.6,
				"sS",
			),
		);
	}
	let drawHead = (): void => {
		let out = 1 - hides * 0.75;
		let at: Point = isSide
			? [x + 15 + out * 9 + rush * 2, y + 3 + (isTired ? 5 : 0)]
			: [x, y + 5 + out * 6 + rush + (isTired ? 1 : 0)];
		figure.head([isSide ? x + 14 : x, y + 5], () => {
			figure.draw(limb([[isSide ? x + 13 : x, y + 5], at], 4, 4.2, "sS"));
			figure.draw(ball(at[0], at[1], 5.4, 4.6, "sS"));
			if (isSide)
				figure.mark(
					limb(
						[
							[at[0] + 2, at[1] + 2],
							[at[0] + 5, at[1] + 1.6],
						],
						0.5,
						0.5,
						"K",
					),
				);
			let eyes = isSide ? [2] : [-3, 3];
			for (let eye of eyes) drawEye(figure, [at[0] + eye, at[1] - 1], moment);
		});
	};
	if (isUp) {
		figure.head([x, y], () => {
			let top = y - 6 - (1 - hides) * 5;
			figure.draw(
				limb(
					[
						[x + 12, y - 2],
						[x + 16, top],
					],
					3.6,
					3.8,
					"sS",
				),
			);
		});
		figure.draw(
			limb(
				[
					[x, y + 9],
					[x + step, y + 14],
				],
				1.8,
				0.7,
				"sS",
			),
		);
	}
	if (isSide) {
		drawHead();
		figure.draw(
			limb(
				[
					[x - 17, y + 5],
					[x - 23, y + 7 + step],
				],
				2,
				0.7,
				"sS",
			),
		);
	}
	figure.draw(
		ball(x, y + 5, isSide ? 20 : 18, 4.4, "de"),
		ball(x, y - 2, isSide ? 19 : 17, 10, "abc"),
	);
	for (let side of [-1, 0, 1]) {
		let plate = x + side * 10;
		figure.mark(
			limb(
				[
					[plate - 4, y + 3],
					[plate - 3, y - 2],
					[plate + 3, y - 2],
					[plate + 4, y + 3],
				],
				0.6,
				0.6,
				"c",
			),
		);
	}
	drawDial(figure, [x, y - 10 - rush * 2], moment);
	if (!isSide && !isUp) drawHead();
	return figure;
}

/** The dial tortoise. */
export const dialTortoise: CreatureDrawing = {
	width: 64,
	height: 48,
	feet: [32, 44],
	shadow: 1.9,
	rest: "back",
	draw: drawTortoise,
	palettes: coatsOf({
		a: "#b8c890",
		b: "#789068",
		c: "#465c50",
		d: "#ffd868",
		e: "#c08840",
		f: "#785030",
		g: "#e8dcc0",
		G: "#b8a888",
		h: "#fff4b8",
		K: "#4c4048",
		s: "#8c8478",
		S: "#585058",
		x: "#ffb838",
	}),
};
