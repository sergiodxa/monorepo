/**
 * The creatures of the frozen underworld that were people: an adventurer who never came back, an archer
 * in white furs and a crowned wight. With them, the wisp that lights their way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { drawBiped, drawBow } from "./biped";
import { coatsOf } from "./creature";
import { ball, choose, curve, Figure, flat, limb, pixels, reach, rod } from "./figure";
import {
	drawEyes,
	drawHead,
	drawRoundShield,
	drawSip,
	drawSkull,
	drawSword,
	personAt,
} from "./human";

/** Ice from its light to its shade. */
const ICE = { i: "#e8fcff", j: "#88d8f8", J: "#4088c8" };

const FALLEN: Biped = {
	...personAt([24, 36]),
	style: "swing",
	head: (figure, [x, y], moment) => {
		drawHead(figure, [x, y], moment, "cropped");
		figure.draw(
			ball(x, y - 4, 7.6, 4, "nmM"),
			flat(
				[
					[x - 8, y - 3],
					[x + 8, y - 3],
					[x + 8, y - 1],
					[x - 8, y - 1],
				],
				"m",
			),
		);
		for (let side of moment.view === "side" ? [-1] : [-1, 1]) {
			let at = moment.view === "side" ? x : x + side * 7;
			figure.draw(
				limb(
					curve([
						[at, y - 3],
						[at + side * 4, y - 5],
						[at + side * 4, y - 9],
					]),
					1.6,
					0.5,
					"gG",
				),
			);
		}
		figure.draw(
			limb(
				[
					[x - 4, y - 7],
					[x - 5, y - 11],
				],
				1.5,
				0.4,
				"ij",
			),
			limb(
				[
					[x + 1, y - 8],
					[x + 1, y - 13],
				],
				1.7,
				0.4,
				"ij",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		figure.mark(
			limb(
				[
					[x - 4, y + 2],
					[x + 4, y + 2],
				],
				0.7,
				0.7,
				"K",
			),
		);
		if (view !== "up")
			figure.mark(pixels(["i.", "ii", "j."], x + 1, y - 3), pixels(["i", "j"], x - 3, y));
		figure.draw(
			limb(
				[
					[x - 4, y - 4],
					[x - 6, y - 7],
				],
				1.6,
				0.4,
				"ij",
			),
		);
	},
	held: (figure, hand, angle) => drawSword(figure, hand, angle, 14, "iij", "gG"),
	other: (figure, hand, _angle, { isBare, pose, view }) => {
		if (view === "up" || isBare) return;
		let isUp = pose === "guard";
		let lean = choose<Point>(
			[1, -1],
			[view === "side", [isUp ? 7 : 2, isUp ? -4 : -1]],
			[isUp, [-5, -3]],
		);
		let [x, y]: Point = [hand[0] + lean[0], hand[1] + lean[1]];
		drawRoundShield(figure, [x, y], isUp ? "down" : view, "dee");
		figure.mark(
			limb(
				[
					[x - 1, y - 5],
					[x + 1, y - 2],
					[x, y + 2],
				],
				0.5,
				0.5,
				"o",
			),
		);
	},
};

/** The same one with nothing in the hand, which has a bottle to lift. */
const DRINKING: Biped = { ...FALLEN, held: () => {} };

/** Draws the adventurer curled up in a roll, a quarter of a turn in each frame. */
function drawRoll({ frame, isBare, view }: Moment): Figure {
	let figure = new Figure(50, 46);
	let [x, y]: Point = [24, 27];
	let turn = view === "up" ? -frame * 90 : frame * 90;
	let at = (angle: number, far: number): Point => {
		let [px, py] = reach([x, y], angle + turn, far);
		return view === "side" ? [px, py] : [x + (px - x) * 0.35, py];
	};
	figure.draw(
		ball(...at(180, 4), 5.6, 5, "ef"),
		ball(x, y, 7.4, 7.4, "abc"),
		ball(...at(120, 6), 2.6, 2.2, "kK"),
	);
	if (!isBare) figure.draw(ball(...at(255, 5), 4.4, 4.4, "dee"));
	figure.head([x, y], () => {
		figure.draw(ball(...at(0, 4.4), 6.4, 5.4, "nmM"));
		for (let side of [-1, 1])
			figure.draw(limb([at(side * 40, 8), at(side * 28, 13)], 1.5, 0.5, "gG"));
	});
	figure.mark(
		limb(
			[
				[x - 13, 35],
				[x - 17, 35],
			],
			0.6,
			0.4,
			"i",
		),
		limb(
			[
				[x + 12, 36],
				[x + 15, 36],
			],
			0.6,
			0.4,
			"i",
		),
	);
	return figure;
}

/** Draws the adventurer in a moment. */
function drawFallen(moment: Moment): Figure {
	if (moment.pose === "roll") return drawRoll(moment);
	let isDrinking = moment.pose === "drink";
	let figure = drawBiped(new Figure(50, 46), isDrinking ? DRINKING : FALLEN, moment);
	if (isDrinking) {
		let y = 21 + moment.sink;
		let isSide = moment.view === "side";
		drawSip(figure, [isSide ? 24 : 29, y + 5], [isSide ? 30 : 25, y - 1], moment);
	}
	return figure;
}

/** The adventurer who never came back. */
export const fallen: CreatureDrawing = {
	width: 50,
	height: 46,
	feet: [24, 36],
	shadow: 1,
	rest: "side",
	extras: ["roll", "drink", "guard"],
	draw: drawFallen,
	palettes: coatsOf(
		{
			...ICE,
			t: "#d8f4ff",
			v: "#58709c",
			V: "#384468",
			u: "#e84858",
			T: "#a87848",
			a: "#90a8c8",
			b: "#58709c",
			c: "#384468",
			d: "#c05860",
			e: "#803048",
			f: "#482038",
			g: "#f0e0b0",
			G: "#a88858",
			h: "#c0d0e0",
			l: "#f0f8ff",
			H: "#7888a8",
			k: "#806050",
			K: "#4c3838",
			m: "#8898b8",
			M: "#4c5878",
			n: "#d8e8f8",
			s: "#b8d0e8",
			S: "#7898c0",
			x: "#40e8ff",
			y: "#f0e0b0",
		},
		{ strong: { x: "#ff4b4b" } },
	),
};

const FROST_ARCHER: Biped = {
	...personAt([22, 36]),
	style: "shoot",
	arm: { length: 6.2, width: 1.6, tones: "abc", hand: "de" },
	back: (figure, [x, y], { view }) => {
		let way = view === "down" ? 1 : -1;
		figure.draw(rod([x + way * 2, y + 2], way * 28, 0, 11, 2, "kK"));
		let top = reach([x + way * 2, y + 2], way * 28, 11);
		figure.draw(limb([top, reach(top, way * 28, 4)], 1.6, 0.6, "ij"));
	},
	head: (figure, [x, y], moment) => {
		let { view } = moment;
		let isSide = view === "side";
		if (view === "up") {
			figure.draw(ball(x, y, 8.4, 7.6, "def"));
		} else {
			figure.draw(ball(x - (isSide ? 1 : 0), y, 8.4, 7.6, "def"));
			figure.draw(ball(x + (isSide ? 2.5 : 0), y + 1, isSide ? 5 : 5.6, 4.8, "n"));
			drawEyes(figure, [x + (isSide ? 3 : 0), y], moment, ["x.", "xx"], 1);
		}
		let fur: Shape[] = Array.from({ length: 9 }, (_, index) => {
			let at = reach([x + (isSide ? 1 : 0), y + 1], -120 + index * 30, isSide ? 6.6 : 7.4);
			return ball(at[0], at[1], 1.9, 1.9, "dde");
		});
		if (view !== "up") figure.mark(...fur);
		for (let side of isSide ? [-1] : [-1, 1]) {
			figure.draw(
				flat(
					[
						[x + side * 3, y - 6],
						[x + side * 6, y - 12],
						[x + side * 7.5, y - 4],
					],
					"d",
				),
			);
		}
	},
	clothes: (figure, [x, y]) => {
		figure.draw(...[-4, -1.4, 1.4, 4].map((place) => ball(x + place, y + 4, 1.9, 1.6, "de")));
		figure.mark(
			limb(
				[
					[x - 4, y - 3],
					[x + 3, y + 1],
				],
				0.7,
				0.7,
				"K",
			),
		);
	},
	held: (figure, hand, angle, { thrust }) =>
		drawBow(figure, hand, angle, Math.max(0, -thrust), 9, { wood: "jJ", string: "w", arrow: "i" }),
};

/** The archer of the frozen underworld. */
export const frostArcher: CreatureDrawing = {
	width: 44,
	height: 46,
	feet: [22, 36],
	shadow: 1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(44, 46), FROST_ARCHER, moment),
	palettes: coatsOf({
		...ICE,
		a: "#80a0d8",
		b: "#4c60a0",
		c: "#303868",
		d: "#ffffff",
		e: "#c8d8ec",
		f: "#8898c0",
		k: "#a87850",
		K: "#604030",
		n: "#28304c",
		x: "#58f0ff",
	}),
};

const WIGHT: Biped = {
	...personAt([24, 40]),
	leg: { length: 4, width: 2, apart: 2.4, tones: "bc", foot: "sS" },
	torso: { width: 6, height: 6.4, tones: "abc" },
	arm: { length: 7.4, width: 1.8, tones: "abc", hand: "sS" },
	neck: 6.6,
	style: "cast",
	back: (figure, [x, y], { frame, step, view }) => {
		let back = view === "side" ? -4 : 0;
		let wave = frame % 2 === 0 ? 1 : 0;
		figure.draw(
			flat(
				[
					[x - 5, y - 6],
					[x + 5 + back, y - 6],
					[x + 10 + back * 1.6, y + 9 + step],
					[x + 6 + back, y + 7 + wave],
					[x + 3 + back, y + 10],
					[x + back, y + 8 - wave],
					[x - 3 + back * 0.5, y + 10],
					[x - 6 + back * 0.5, y + 7 + wave],
					[x - 10 + back * 0.3, y + 9 - step],
				],
				"e",
			),
			flat(
				[
					[x + 2 + back, y - 5],
					[x + 5 + back, y - 6],
					[x + 10 + back * 1.6, y + 9 + step],
					[x + 6 + back, y + 7],
				],
				"f",
			),
		);
		figure.draw(
			ball(x - 5, y - 6, 2.8, 2.2, "dde"),
			ball(x + 5 + back * 0.5, y - 6, 2.8, 2.2, "dde"),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		figure.draw(
			flat(
				[
					[x - 5, y + 1],
					[x + 5, y + 1],
					[x + 7, y + 9],
					[x + 2, y + 8],
					[x - 2, y + 9],
					[x - 7, y + 8],
				],
				"b",
			),
		);
		figure.mark(
			flat(
				[
					[x + 2, y + 2],
					[x + 5, y + 2],
					[x + 7, y + 9],
					[x + 3, y + 8],
				],
				"c",
			),
		);
		if (view === "up") return;
		figure.mark(
			limb(
				[
					[x - 4, y - 3],
					[x, y],
					[x + 4, y - 3],
				],
				0.7,
				0.7,
				"g",
			),
			pixels(["ggg", "gxg", ".g."], x - 1, y),
			limb(
				[
					[x - 6, y + 7],
					[x + 6, y + 7],
				],
				0.6,
				0.6,
				"G",
			),
		);
	},
	head: (figure, [x, y], moment) => {
		drawSkull(figure, [x, y], moment);
		figure.draw(
			flat(
				[
					[x - 6, y - 3],
					[x - 7.5, y - 10],
					[x - 3.5, y - 6.5],
					[x, y - 12],
					[x + 3.5, y - 6.5],
					[x + 7.5, y - 10],
					[x + 6, y - 3],
				],
				"g",
			),
			flat(
				[
					[x + 2, y - 3],
					[x + 4, y - 6],
					[x + 7.5, y - 10],
					[x + 6, y - 3],
				],
				"G",
			),
		);
		figure.mark(
			pixels(["j"], x - 0.5, y - 6),
			pixels(["j"], x - 5, y - 5),
			pixels(["j"], x + 4, y - 5),
		);
	},
	held: (figure, hand, angle, { thrust }) => {
		figure.draw(rod(hand, angle, -8, 9, 0.9, "kK"));
		let top = reach(hand, angle, 12);
		if (thrust !== 0)
			figure.mark(ball(top[0], top[1], 5.5, 5.5, "J"), ball(top[0], top[1], 4.4, 4.4, "j"));
		figure.draw(
			limb(
				curve([
					[top[0] - 1, top[1] + 4],
					[top[0] - 4, top[1]],
					[top[0] - 1, top[1] - 4],
				]),
				0.8,
				0.6,
				"gG",
			),
		);
		figure.draw(
			flat(
				[
					[top[0], top[1] - 4],
					[top[0] + 3, top[1]],
					[top[0], top[1] + 4],
					[top[0] - 2.4, top[1]],
				],
				"j",
			),
			flat(
				[
					[top[0], top[1] - 4],
					[top[0], top[1]],
					[top[0] - 2.4, top[1]],
				],
				"i",
			),
		);
	},
};

/** The crowned wight. */
export const wight: CreatureDrawing = {
	width: 50,
	height: 52,
	feet: [24, 40],
	shadow: 1.1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(50, 52), WIGHT, moment),
	palettes: coatsOf(
		{
			...ICE,
			a: "#8888b8",
			b: "#505084",
			c: "#303058",
			d: "#f0f4ff",
			e: "#385098",
			f: "#243060",
			g: "#ffe080",
			G: "#b87830",
			k: "#887088",
			K: "#504058",
			s: "#e8e8d8",
			S: "#a0a0b0",
			x: "#50e8ff",
		},
		{
			strong: { a: "#807090", b: "#4c3c5c", c: "#2c2440", d: "#c8b0b8" },
			rare: { d: "#ffffff" },
			"rare-strong": { d: "#ffffff" },
		},
	),
};

/** The wisp: a cold flame with a face, whose tongues sway as it moves. */
function drawWisp(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, step, thrust, view } = moment;
	let figure = new Figure(36, 40);
	let gather = Math.max(0, -thrust);
	let burst = Math.max(0, thrust);
	let size = (isHurt ? 6 : 7.5) - gather * 1.5 + burst * 1.6;
	let isOut = pose === "fall" && frame === 1;
	let [x, y] = [18, isTired ? 28 : 26];
	if (isOut) {
		figure.mark(
			ball(x - 1, 35, 4, 1.6, "c"),
			ball(x, 34, 2.4, 1.2, "b"),
			pixels(["b", "a"], x, 27),
			pixels(["b"], x - 3, 24),
		);
		return figure;
	}
	let drift = view === "side" ? -4 - burst * 4 : 0;
	let sway = (frame % 2 === 0 ? 2 : -2) - step;
	let tongues = [
		{ from: -4, tall: 11, bend: -1 + sway * 0.5 },
		{ from: 4, tall: 10, bend: 1 + sway * 0.5 },
		{ from: 0, tall: 19, bend: sway },
	];
	let flame = (scale: number, tones: string): Shape[] => [
		...tongues.map(({ bend, from, tall }) =>
			limb(
				curve([
					[x + from * scale, y],
					[x + from * scale + drift * 0.4, y - tall * scale * 0.55],
					[x + from * scale + bend + drift, y - tall * scale - gather * 3],
				]),
				size * 0.62 * scale,
				0.4,
				tones,
			),
		),
		ball(x, y, size * scale, size * scale * 0.95, tones),
	];
	figure.draw(...flame(1, "c"));
	figure.mark(...flame(0.78, "b"));
	figure.mark(ball(x, y + 1, size * 0.62, size * 0.58, "a"));
	if (view !== "up") {
		let at: Point = [x + (view === "side" ? 1 : 0), y - 2];
		drawEyes(figure, at, moment, thrust === 0 ? ["oo", "oo", "oo"] : ["oo.", "ooo", ".oo"], 1);
		if (thrust !== 0) figure.mark(pixels(["oooo", ".oo."], x - (view === "side" ? -2 : 2), y + 2));
	}
	let spark = (dx: number, dy: number): Shape => pixels(["a"], x + dx, y + dy - (frame % 2) * 2);
	figure.mark(spark(-10, -6), spark(9, -10), spark(-7, -15));
	return figure;
}

/** The wisp of the frozen underworld. */
export const wisp: CreatureDrawing = {
	width: 36,
	height: 40,
	feet: [18, 37],
	shadow: 0.6,
	lift: 5,
	rest: null,
	draw: drawWisp,
	palettes: coatsOf(
		{ a: "#f0ffff", b: "#70d8ff", c: "#3470d0" },
		{
			strong: { a: "#ffe8d8", b: "#ff7888", c: "#a02860" },
			rare: { a: "#ffffff", b: "#90ffc8", c: "#30a080" },
		},
	),
};
