/**
 * The creatures of the forge of the deep: a golem with fire in its cracks, a salamander, an imp, the
 * shade of a smith and a bronze head that spits lightning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { flip } from "../sprite";

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, choose, curve, Figure, flat, limb, pixels, reach, rod } from "./figure";
import { drawEyes } from "./human";

/** Fire from its heart to its edge. */
const FIRE = { w: "#fff8d0", y: "#ffd048", r: "#f07828", R: "#b83020" };

/** A tongue of fire from its foot, leaning as it climbs. */
export function drawFlame(figure: Figure, [x, y]: Point, size: number, leaning: number): void {
	let tip = (share: number): Point => [x + leaning * share, y - size * 2.1 * share];
	figure.draw(limb([[x, y], tip(0.5), tip(1)], size, 0.4, "r"), ball(x, y, size, size * 0.9, "r"));
	figure.mark(limb([[x, y + size * 0.2], tip(0.6)], size * 0.62, 0.4, "y"));
	figure.mark(ball(x, y + size * 0.2, size * 0.36, size * 0.42, "w"));
}

const GOLEM: Biped = {
	x: 29,
	feet: 42,
	leg: { length: 7, width: 3.4, apart: 4.6, tones: "bc", foot: "bc" },
	torso: { width: 9.5, height: 8, tones: "abc" },
	arm: { length: 11, width: 3, tones: "abc", hand: "abc" },
	shoulders: 10.5,
	neck: 4.6,
	style: "claw",
	clothes: (figure, [x, y], { isBare, thrust, view }) => {
		figure.mark(pixels(["cc..", ".cc.", "..c."], x - 7, y - 1), pixels(["aa"], x + 3, y - 6));
		if (view === "up") {
			figure.mark(
				limb(
					[
						[x - 3, y - 4],
						[x, y],
						[x - 2, y + 4],
					],
					0.7,
					0.7,
					"r",
				),
			);
			return;
		}
		let heart = x + (view === "side" ? 4 : 0);
		let glow = 2 + Math.abs(thrust) * 1.2 + (isBare ? 1.4 : 0);
		if (isBare)
			figure.draw(
				flat(
					[
						[heart - 6, y - 4],
						[heart - 1, y - 5],
						[heart + 5, y - 3],
						[heart + 6, y + 3],
						[heart + 1, y + 6],
						[heart - 5, y + 4],
					],
					"R",
				),
			);
		figure.mark(
			limb(
				[
					[heart - 5, y - 3],
					[heart, y + 1],
					[heart - 2, y + 6],
				],
				0.7,
				0.7,
				"r",
			),
			limb(
				[
					[heart, y + 1],
					[heart + 5, y - 2],
				],
				0.7,
				0.7,
				"r",
			),
			ball(heart, y + 1, glow + 0.8, glow + 0.8, "r"),
			ball(heart, y + 1, glow, glow, "y"),
			ball(heart, y + 1, glow * 0.5, glow * 0.5, "w"),
		);
	},
	head: (figure, [x, y], moment) => {
		let { view } = moment;
		figure.draw(
			flat(
				[
					[x - 5, y + 4],
					[x - 6, y - 2],
					[x - 3, y - 6],
					[x + 3, y - 6],
					[x + 6, y - 2],
					[x + 5, y + 4],
				],
				"b",
			),
			flat(
				[
					[x - 5, y - 1],
					[x - 3, y - 5],
					[x + 2, y - 5],
					[x, y - 2],
				],
				"a",
			),
			flat(
				[
					[x + 5, y - 1],
					[x + 4, y + 4],
					[x - 3, y + 4],
				],
				"c",
			),
		);
		if (view === "up") return;
		let at: Point = [x + (view === "side" ? 1 : 0), y - 1];
		drawEyes(figure, at, moment, ["ooo", "oxx"], 1);
	},
	held: (figure, hand) => drawFist(figure, hand),
	other: (figure, hand) => drawFist(figure, hand),
};

/** A fist of stone, with an ember between its stones. */
function drawFist(figure: Figure, [x, y]: Point): void {
	figure.draw(ball(x, y, 4.6, 4.3, "abc"));
	figure.mark(pixels(["r.r"], x - 1.5, y + 1));
}

/** The golem of the forge. */
export const golem: CreatureDrawing = {
	width: 58,
	height: 48,
	feet: [29, 42],
	shadow: 1.8,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(58, 48), GOLEM, moment),
	palettes: coatsOf(
		{ ...FIRE, a: "#a89890", b: "#6c5c60", c: "#403840", x: "#ffd048" },
		{
			strong: { a: "#8890b0", b: "#4c5478", c: "#2c3050" },
			rare: { w: "#ffffff", y: "#ffa8f0", r: "#e058c8", R: "#983098" },
			"rare-strong": { w: "#ffffff", y: "#fff0a0", r: "#ffb040", R: "#a85820" },
		},
	),
};

/** The golem a spell calls: the same body in pale stone, moved by the green light of necromancy. */
export const stoneGolem: CreatureDrawing = {
	...golem,
	palettes: coatsOf({
		w: "#f0fff8",
		y: "#a8ffe0",
		r: "#40d0a8",
		R: "#1c6c68",
		a: "#e0c898",
		b: "#a07c54",
		c: "#5c4434",
		x: "#7dffe0",
	}),
};

/** The salamander: a low, long body with fire along its back and at the end of its tail. */
function drawSalamander(moment: Moment): Figure {
	let { frame, isHurt, sink, step, thrust, view } = moment;
	let figure = new Figure(52, 38);
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let flicker = frame % 2 === 0 ? 1 : -1;
	let leg = (from: Point, to: Point, tones: string): void => {
		figure.draw(limb([from, [(from[0] + to[0]) / 2 + 1, from[1] + 1], to], 2, 1.4, tones));
		figure.draw(ball(to[0] + 0.5, to[1], 2.4, 1.3, "bc"));
	};
	if (view === "side") {
		let head: Point = [37 - gather * 5 + strike * 4 - (isHurt ? 3 : 0), 22 + sink - gather * 4];
		leg([17, 26], [14 + step * 3, 31], "cc");
		leg([30, 26], [33 - step * 3, 31], "cc");
		drawFlame(figure, [5, 19 + sink - gather * 3], 3 + gather, flicker * 1.5);
		for (let [index, x] of [15, 21, 27].entries()) {
			drawFlame(
				figure,
				[x, 20 + sink - gather],
				2.2 + gather * 1.2,
				(index % 2 === 0 ? 1 : -1) * flicker - 2,
			);
		}
		figure.draw(
			limb(
				curve([
					[5, 20 + sink],
					[10, 26 + sink],
					[18, 25 + sink],
					[28, 24 + sink - gather * 2],
					head,
				]),
				1.6,
				5,
				"abc",
			),
			ball(20, 25 + sink, 7, 4.2, "abc"),
		);
		figure.mark(
			limb(
				[
					[14, 28 + sink],
					[28, 28 + sink - gather],
				],
				1,
				1.3,
				"d",
			),
		);
		figure.mark(pixels(["f.", "ff"], 17, 23), pixels(["f"], 24, 23));
		leg([20, 27], [22 - step * 3, 32], "abc");
		leg([31, 26 - gather], [36 + step * 3 + strike * 3, 32 - strike], "abc");
		figure.head([head[0] - 4, head[1] + 3], () => {
			let jaw = strike * 4 + gather * 1;
			if (jaw > 0) {
				figure.draw(
					limb(
						[
							[head[0], head[1] + 3],
							[head[0] + 6, head[1] + 3 + jaw],
						],
						2,
						1.2,
						"d",
					),
				);
				figure.mark(ball(head[0] + 6, head[1] + 3, 2, 1 + jaw * 0.35, strike > 0 ? "y" : "r"));
			}
			figure.draw(
				ball(head[0], head[1], 6, 5, "abc"),
				limb(
					[
						[head[0] + 3, head[1] + 1],
						[head[0] + 8, head[1] + 1],
					],
					3,
					2.4,
					"ab",
				),
			);
			figure.mark(pixels(["o"], head[0] + 9, Math.round(head[1])));
			drawEyes(figure, [head[0], head[1] - 3], moment, ["ooo", "oxo", "oxo"], 1);
		});
		return figure;
	}
	let isUp = view === "up";
	let x = 26;
	let sway = step * 2;
	let headY = isUp ? 11 + sink + gather * 3 - strike * 3 : 25 + sink - gather * 5 + strike * 3;
	let tailY = isUp ? 31 : 13;
	for (let side of [-1, 1]) {
		for (let isFront of [true, false]) {
			let y = isFront === isUp ? 15 : 24;
			let stride = side * step * (isFront ? 1 : -1) * 1.5;
			figure.draw(
				limb(
					[
						[x, y],
						[x + side * 9, y],
						[x + side * 11, y + 5 + stride],
					],
					2,
					1.5,
					"abc",
				),
			);
			figure.draw(ball(x + side * 11, y + 5.6 + stride, 2.5, 1.5, "bc"));
		}
	}
	let body = (): void => {
		let spine = curve([
			[x - 14 + sway, tailY],
			[x - 7, isUp ? 30 : 11],
			[x, isUp ? 25 : 14],
			[x, 19],
			[x, headY],
		]);
		figure.draw(limb(spine, 1.8, 5.4, "abc"), ball(x, 19 + sink, 6, 6.6, "abc"));
	};
	if (!isUp) drawFlame(figure, [x - 14 + sway, tailY - 1], 3.4 + gather, flicker * 1.5);
	body();
	let flames = [14, 19, 24].filter((y) => (isUp ? y > headY + 3 : y < headY - 4));
	for (let y of flames) drawFlame(figure, [x, y + sink], 2.2 + gather, flicker);
	if (isUp) drawFlame(figure, [x - 14 + sway, tailY - 1], 3.4 + gather, flicker * 1.5);
	figure.head([x, headY + (isUp ? 5 : -3)], () => {
		figure.draw(ball(x, headY, 7.8, 5.6, "abc"), ball(x, headY + (isUp ? -3 : 3), 5.4, 3.4, "abc"));
		if (isUp) {
			figure.mark(pixels(["f..f", ".ff."], x - 2, Math.round(headY - 1)));
			return;
		}
		if (strike > 0)
			figure.mark(
				ball(x, headY + 4, 3.4, 2.6, "o"),
				ball(x, headY + 4, 2.6, 1.9, "y"),
				ball(x, headY + 4, 1.2, 1, "w"),
			);
		else
			figure.mark(
				pixels(
					gather > 0 ? ["oooooo", "ryyyyr"] : ["o....o", ".oooo."],
					x - 3,
					Math.round(headY + 3),
				),
			);
		drawEyes(figure, [x, headY - 3], moment, ["ooo", "oxo", "oxo"], 2);
	});
	return figure;
}

/** The salamander of the forge. */
export const salamander: CreatureDrawing = {
	width: 52,
	height: 38,
	feet: [26, 33],
	shadow: 1.4,
	rest: "back",
	draw: drawSalamander,
	palettes: coatsOf(
		{
			...FIRE,
			a: "#e87050",
			b: "#a83038",
			c: "#601c34",
			d: "#ffc888",
			e: "#d88850",
			f: "#501830",
			x: "#fff070",
		},
		{
			rare: { w: "#ffffff", y: "#ffa8f0", r: "#e058c8", f: "#2c7088" },
			"rare-strong": { w: "#ffffff", y: "#ffc0ff", r: "#e070e0", f: "#583088" },
		},
	),
};

const IMP: Biped = {
	x: 22,
	feet: 34,
	leg: { length: 5, width: 1.5, apart: 2.4, tones: "bc", foot: "eF" },
	torso: { width: 4.6, height: 4.2, tones: "abc" },
	arm: { length: 6.4, width: 1.3, tones: "abc", hand: "ab" },
	neck: 5.4,
	style: "claw",
	back: (figure, [x, y], { frame, isHurt, step, view }) => {
		let lift = choose(2, [isHurt, 5], [frame % 2 === 0, 0]);
		let isSide = view === "side";
		let way = isSide ? -1 : 1;
		figure.draw(
			limb(
				curve([
					[x, y + 3],
					[x + way * 6, y + 5],
					[x + way * 9, y + 1 + step],
					[x + way * 10, y - 1 + step],
				]),
				0.8,
				0.8,
				"b",
			),
		);
		figure.draw(
			flat(
				[
					[x + way * 8, y - 1 + step],
					[x + way * 10, y - 5 + step],
					[x + way * 12.5, y - 1 + step],
				],
				"e",
			),
		);
		for (let side of isSide ? [-1] : [-1, 1]) {
			figure.draw(
				flat(
					[
						[x + side * 2, y - 2],
						[x + side * 8, y - 9 + lift],
						[x + side * 13, y - 7 + lift],
						[x + side * 12, y - 1 + lift],
						[x + side * 9.5, y - 2 + lift],
						[x + side * 8, y + 2 + lift * 0.5],
						[x + side * 5.5, y - 0.5],
					],
					"e",
				),
			);
			figure.mark(
				limb(
					[
						[x + side * 3, y - 2],
						[x + side * 8, y - 8 + lift],
						[x + side * 12, y - 6 + lift],
					],
					0.6,
					0.6,
					"f",
				),
			);
		}
	},
	head: (figure, [x, y], moment) => {
		let { isHurt, thrust, view } = moment;
		let isSide = view === "side";
		for (let side of [-1, 1]) {
			let at = isSide ? x - 1 + side * 2 : x + side * 4.5;
			let out = isSide ? -3 : side * 4;
			figure.draw(
				limb(
					curve([
						[at, y - 3],
						[at + out, y - 6],
						[at + out * 0.8, y - 10],
					]),
					1.5,
					0.5,
					"dF",
				),
			);
		}
		if (!isSide) {
			for (let side of [-1, 1])
				figure.draw(
					flat(
						[
							[x + side * 5, y - 2],
							[x + side * 11, y - 3],
							[x + side * 5, y + 3],
						],
						"b",
					),
				);
		}
		figure.draw(ball(x, y, 6.8, 5.8, "abc"));
		if (isSide)
			figure.draw(
				flat(
					[
						[x - 1, y - 2],
						[x - 8, y - 4],
						[x - 1, y + 3],
					],
					"a",
				),
			);
		if (view === "up") return;
		drawEyes(figure, [x + (isSide ? 2 : 0), y - 2], moment, ["oo.", "xxo", "xx."], 1);
		let mouth = thrust === 0 && !isHurt ? ["o.....", "wowowo"] : ["oooooo", "wowowo", ".oooo."];
		figure.mark(
			pixels(
				isSide ? mouth.map((row) => row.slice(0, 4)) : mouth,
				x - (isSide ? -2 : 3),
				Math.round(y + 2),
			),
		);
	},
	held: (figure, [x, y], _angle, { frame, thrust, view }) => {
		if (thrust === 0 || (view === "up" && thrust > 0)) return;
		let size = thrust < 0 ? 1.6 - thrust * 1.6 : 2;
		drawFlame(figure, [x, y - (thrust < 0 ? 2 : -1)], size, frame % 2 === 0 ? 1 : -1);
	},
};

/** The imp of the forge. */
export const imp: CreatureDrawing = {
	width: 44,
	height: 40,
	feet: [22, 34],
	shadow: 0.8,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(44, 40), IMP, moment),
	palettes: coatsOf({
		...FIRE,
		a: "#ff9060",
		b: "#d84030",
		c: "#881c30",
		d: "#fff0c8",
		e: "#6c2c58",
		f: "#a05088",
		F: "#a89878",
		x: "#fff070",
	}),
};

const SHADE: Biped = {
	x: 30,
	feet: 36,
	leg: { length: 0, width: 0, apart: 0, tones: "a", foot: "a" },
	torso: { width: 7, height: 5.6, tones: "abc" },
	arm: { length: 8, width: 2.3, tones: "abc", hand: "abc" },
	neck: 6.6,
	style: "swing",
	back: (figure, [x, y], { frame, step, view }) => {
		let wave = (frame % 2 === 0 ? 1.5 : -1.5) + step;
		let way = view === "side" ? -1 : 1;
		figure.draw(
			limb(
				curve([
					[x, y],
					[x - way * 1, y + 6],
					[x + way * (3 + wave * 0.5), y + 9],
					[x + way * (7 + wave), y + 11],
				]),
				6,
				0.8,
				"abc",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		if (view === "up") {
			figure.mark(
				limb(
					[
						[x - 6, y + 1],
						[x + 6, y + 1],
					],
					0.8,
					0.8,
					"e",
				),
				limb(
					[
						[x - 4, y - 4],
						[x + 4, y - 1],
					],
					0.7,
					0.7,
					"e",
				),
			);
			return;
		}
		let side = view === "side" ? 2 : 0;
		figure.draw(
			flat(
				[
					[x - 4 + side, y - 3],
					[x + 4 + side, y - 3],
					[x + 5 + side * 0.5, y + 8],
					[x - 5 + side, y + 8],
				],
				"e",
			),
		);
		figure.mark(
			limb(
				[
					[x - 3 + side, y - 2],
					[x - 4 + side, y + 7],
				],
				0.6,
				0.6,
				"d",
			),
			pixels(["ff", "ff"], x + side, y + 2),
		);
	},
	head: (figure, [x, y], moment) => {
		let { view } = moment;
		let isSide = view === "side";
		figure.draw(ball(x, y, 6.6, 6, "abc"));
		if (view === "up") {
			figure.mark(
				limb(
					[
						[x - 6, y + 1],
						[x + 6, y + 1],
					],
					1,
					1,
					"e",
				),
			);
			return;
		}
		let front = isSide ? 2 : 0;
		figure.draw(
			ball(x - 3.4 + front * 1.6, y + 4, 3.4, 3, "ghH"),
			ball(x + 3.4 + front * 0.6, y + 4, 3.4, 3, "ghH"),
			limb(
				[
					[x + front, y + 4],
					[x + front, y + 9],
				],
				3.8,
				1.6,
				"ghH",
			),
		);
		figure.mark(
			limb(
				[
					[x - 6, y - 3],
					[x + 6, y - 3],
				],
				0.9,
				0.9,
				"e",
			),
		);
		drawEyes(figure, [x + front, y - 1], moment, ["oo.", "xxo"], 1);
	},
	held: (figure, hand, angle) => {
		figure.draw(rod(hand, angle, -3, 9, 1, "kK"));
		let [x, y] = reach(hand, angle, 10);
		figure.draw(rod([x, y], angle + 90, -3.6, 3.6, 2.8, "nmM"));
		let [ex, ey] = reach([x, y], angle + 90, 4);
		figure.mark(ball(ex, ey, 1.6, 1.8, "r"));
	},
};

/** The shade of a smith, who still works. */
export const smithShade: CreatureDrawing = {
	width: 60,
	height: 54,
	feet: [30, 45],
	shadow: 1,
	lift: 2,
	rest: "flat",
	draw: (moment) => drawBiped(new Figure(60, 54), SHADE, moment),
	palettes: coatsOf(
		{
			...FIRE,
			a: "#b8d8d8",
			b: "#6890a8",
			c: "#405878",
			d: "#c08058",
			e: "#784030",
			f: "#e88838",
			g: "#f8f8f0",
			h: "#c8d8d8",
			H: "#8098a8",
			k: "#c08850",
			K: "#704424",
			n: "#d8dce8",
			m: "#8890a8",
			M: "#505870",
			x: "#ff8030",
		},
		{ strong: { h: "#8088a0", g: "#b0b8d0", H: "#505870" } },
	),
};

/** The turret: a bronze lion's head on a pedestal, whose mouth sparkles before it spits lightning. */
function drawTurret(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, thrust, view } = moment;
	let figure = new Figure(40, 44);
	let x = 20;
	let isBroken = pose === "fall" && frame === 1;
	let glow = choose(0, [thrust < 0, -thrust], [thrust > 0, 1.4]);
	figure.draw(
		flat(
			[
				[x - 9, 33],
				[x + 9, 33],
				[x + 11, 39],
				[x - 11, 39],
			],
			"h",
		),
		flat(
			[
				[x + 3, 33],
				[x + 9, 33],
				[x + 11, 39],
				[x + 4, 39],
			],
			"H",
		),
	);
	figure.draw(
		flat(
			[
				[x - 7, 26],
				[x + 7, 26],
				[x + 7, 33],
				[x - 7, 33],
			],
			"h",
		),
		flat(
			[
				[x + 2, 26],
				[x + 7, 26],
				[x + 7, 33],
				[x + 2, 33],
			],
			"H",
		),
	);
	figure.mark(
		limb(
			[
				[x - 6, 27.5],
				[x, 27.5],
			],
			0.5,
			0.5,
			"g",
		),
		limb(
			[
				[x - 9, 34.5],
				[x + 1, 34.5],
			],
			0.5,
			0.5,
			"g",
		),
	);
	if (isBroken) {
		figure.draw(
			flat(
				[
					[x - 7, 26],
					[x - 3, 22],
					[x, 27],
					[x + 4, 24],
					[x + 7, 28],
					[x + 7, 30],
					[x - 7, 30],
				],
				"b",
			),
		);
		figure.draw(ball(x + 10, 36, 5, 4, "abc"), ball(x - 11, 37, 3.6, 2.6, "bc"));
		figure.mark(pixels(["o.o", ".o.", "o.o"], x + 8, 34));
		return figure;
	}
	let kick = thrust > 0 ? 2 : 0;
	let y = 16 + choose(0, [isHurt, 1], [isTired, 2]);
	let isSide = view === "side";
	let cx = isSide ? x - 1 - kick + (isHurt ? -1 : 0) : x;
	let cy = view === "up" ? y + kick : y - (isSide ? 0 : kick);
	figure.head([x, 27], () => {
		let petals = Array.from({ length: 10 }, (_, index) => {
			let at = reach([cx - (isSide ? 2 : 0), cy], index * 36 + 18, isSide ? 9 : 10);
			return ball(at[0], at[1], 3.6, 3.6, index % 2 === 0 ? "ef" : "de");
		});
		figure.draw(...petals, ball(cx - (isSide ? 2 : 0), cy, 9, 9.5, "ef"));
		if (view === "up") {
			figure.draw(ball(cx, cy, 7, 7, "abc"));
			figure.mark(ball(cx, cy, 3.4, 3.4, "c"), ball(cx, cy, 2, 2, "b"));
			if (glow > 0)
				figure.mark(ball(cx, cy, 2 + glow, 2 + glow, "r"), ball(cx, cy, 1 + glow, 1 + glow, "y"));
			return;
		}
		for (let side of isSide ? [0] : [-1, 1])
			figure.draw(ball(cx + side * 6, cy - 7, 2.4, 2.4, "ab"));
		figure.draw(ball(cx, cy, 7.4, 7, "abc"));
		if (isSide) {
			figure.draw(
				limb(
					[
						[cx + 3, cy],
						[cx + 9, cy],
					],
					3,
					2.6,
					"ab",
				),
				limb(
					[
						[cx + 3, cy + 6],
						[cx + 9, cy + 6.6],
					],
					1.6,
					1.4,
					"bc",
				),
			);
			figure.mark(ball(cx + 7.5, cy + 3.6, 3, 1.6, "o"));
			if (glow > 0)
				figure.mark(
					ball(cx + 7.5, cy + 3.8, 2.4 + glow, 1 + glow * 0.8, "r"),
					ball(cx + 8, cy + 3.8, 1.4 + glow, 0.6 + glow * 0.6, "y"),
				);
			figure.mark(pixels(["oo"], cx + 9, cy - 2));
		} else {
			figure.draw(ball(cx, cy + 3, 5, 4.4, "abc"));
			figure.mark(ball(cx, cy + 4, 3, 2.6, "o"));
			if (glow > 0)
				figure.mark(
					ball(cx, cy + 4, 2 + glow, 1.6 + glow, "r"),
					ball(cx, cy + 4, 1.2 + glow, 1 + glow, "y"),
					ball(cx, cy + 4, glow, glow, "w"),
				);
			figure.mark(pixels(["oooo", ".oo."], cx - 2, cy - 1));
		}
		let eye = thrust === 0 ? ["ooo", ".x."] : ["oo.", "xxo"];
		drawEyes(figure, [cx + (isSide ? 2 : 0), cy - 4], moment, isSide ? eye : flip(flip(eye)), 1);
	});
	return figure;
}

/** The bronze head of the forge, fixed to its pedestal. */
export const turret: CreatureDrawing = {
	width: 40,
	height: 44,
	feet: [20, 39],
	shadow: 1.3,
	rest: null,
	draw: (moment) => drawTurret(moment.pose === "walk" ? { ...moment, frame: 0 } : moment),
	palettes: coatsOf({
		...FIRE,
		a: "#ffd888",
		b: "#c88838",
		c: "#784420",
		d: "#e0a050",
		e: "#a06028",
		f: "#603818",
		g: "#a8a0b0",
		h: "#6c6478",
		H: "#443c50",
		x: "#ff6030",
		w: "#ffffff",
		y: "#fff078",
		r: "#9878ff",
	}),
};
