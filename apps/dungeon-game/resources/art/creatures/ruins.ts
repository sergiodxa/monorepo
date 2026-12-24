/**
 * The creatures of the flooded ruins: an eel that rises from the water, a drowned sailor, a crab with
 * one great claw, a siren and a jellyfish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "./biped";
import type { CreatureDrawing, Moment } from "./creature";
import type { Point, Shape } from "./figure";

import { drawBiped } from "./biped";
import { coatsOf } from "./creature";
import { ball, choose, curve, Figure, flat, limb, pixels, reach, rod } from "./figure";
import { drawEyes, drawHead, personAt } from "./human";

/** The water around what comes out of it. */
const WATER = { u: "#e0fbff", v: "#78c8e8", V: "#3878b0" };

/** Rings of water around a place. */
function drawRipples(figure: Figure, [x, y]: Point, width: number, frame: number): void {
	let ring = (size: number, key: string): Shape => {
		return (column, row) => {
			let distance = Math.hypot((column - x) / size, (row - y) / (size * 0.36));
			return distance <= 1 && distance > 1 - 2 / size ? key : null;
		};
	};
	let grown = width + (frame % 2);
	figure.mark(ball(x, y, grown, grown * 0.36, "V"), ring(grown, "v"), ring(grown * 0.66, "u"));
}

/** The water before the foot of what comes out of it, which hides where it ends. */
function drawLap(figure: Figure, [x, y]: Point, width: number): void {
	figure.mark(
		limb(
			[
				[x - width, y],
				[x, y + 1.6],
				[x + width, y],
			],
			1.3,
			1.3,
			"v",
		),
	);
	figure.mark(
		limb(
			[
				[x - width, y - 1.4],
				[x, y],
				[x + width, y - 1.4],
			],
			0.6,
			0.6,
			"u",
		),
	);
}

/** The eel: a long neck out of the water with a crest, which strikes from above. */
function drawEel(moment: Moment): Figure {
	let { frame, isHurt, pose, sink, step, thrust, view } = moment;
	let figure = new Figure(48, 44);
	let x = 24;
	let gather = Math.max(0, -thrust);
	let bite = Math.max(0, thrust);
	let isDown = pose === "fall" && frame === 1;
	drawRipples(figure, [x, 36], 12, frame);
	if (isDown) {
		figure.draw(
			limb(
				[
					[x - 9, 36],
					[x - 5, 32],
					[x + 1, 34],
				],
				3,
				3.4,
				"abc",
			),
		);
		figure.draw(ball(x + 6, 34, 5, 3.6, "abc"));
		figure.mark(pixels(["o.o", ".o.", "o.o"], x + 6, 32), pixels(["uvvuuvvu"], x - 6, 37));
		return figure;
	}
	let sway = step * 1.5;
	if (view === "side") {
		let head: Point = [
			x + 7 - gather * 5 + bite * 9 - (isHurt ? 4 : 0),
			14 + sink - gather * 3 + bite * 10,
		];
		let bend: Point = [x - 6 - gather * 4 + sway, 24 - bite * 3];
		let neck: Point = [x - 2 - gather * 4 + bite * 7 + sway, 13 + sink - gather * 3 + bite * 2];
		let joints: Point[] = [[x, 36], bend, neck, head];
		figure.draw(
			...[0.2, 0.5, 0.8].map((share) => {
				let [fx, fy]: Point = [
					bend[0] + (neck[0] - bend[0]) * share,
					bend[1] + (neck[1] - bend[1]) * share,
				];
				return flat(
					[
						[fx, fy - 4],
						[fx - 9, fy - 5],
						[fx, fy + 4],
					],
					"e",
				);
			}),
		);
		figure.draw(limb(curve(joints), 5, 3.8, "abc"));
		figure.mark(
			limb(
				curve(joints)
					.map(([jx, jy]): Point => [jx + 2.6, jy + 1.6])
					.slice(0, 9),
				1.3,
				1,
				"d",
			),
		);
		drawLap(figure, [x, 37], 6);
		figure.head([head[0] - 4, head[1] + 2], () => {
			let jaw = bite > 0 || pose === "signal" ? 3 : 0;
			figure.draw(
				...(jaw > 0
					? [
							limb(
								[
									[head[0] + 1, head[1] + 3],
									[head[0] + 7, head[1] + 3 + jaw],
								],
								1.8,
								1,
								"d",
							),
						]
					: []),
				ball(head[0], head[1], 5.4, 4.6, "abc"),
				limb(
					[
						[head[0] + 3, head[1] + 0.5],
						[head[0] + 8.5, head[1] + 1],
					],
					2.8,
					1.8,
					"ab",
				),
			);
			if (jaw > 0) figure.mark(pixels(["w.w.w"], head[0] + 4, Math.round(head[1] + 3)));
			drawEyes(figure, [head[0] + 1, head[1] - 2], moment, [".oo", "oxx"], 1);
		});
		return figure;
	}
	let isUp = view === "up";
	let head: Point = [x + sway, 15 + sink - gather * 4 + (isUp ? -bite * 4 : bite * 13)];
	let joints: Point[] = [
		[x, 36],
		[x - 4 + sway, 27 - gather * 2],
		[x + 2 + sway, 21 - gather * 3 + (isUp ? -bite * 3 : 0)],
		head,
	];
	let fan = (): void => {
		for (let side of [-1, 1]) {
			figure.draw(
				flat(
					[
						[head[0] + side * 3, head[1] - 4],
						[head[0] + side * 11, head[1] - 7],
						[head[0] + side * 9, head[1] - 1],
						[head[0] + side * 10, head[1] + 4],
						[head[0] + side * 3, head[1] + 3],
					],
					"e",
				),
			);
			figure.mark(
				limb(
					[
						[head[0] + side * 4, head[1] - 2],
						[head[0] + side * 9, head[1] - 5],
					],
					0.5,
					0.5,
					"d",
				),
			);
		}
	};
	figure.draw(limb(curve(joints), 5, 4, "abc"));
	if (!isUp) figure.mark(limb(curve(joints).slice(0, 9), 2, 1.6, "d"));
	drawLap(figure, [x, 37], 6);
	figure.head([head[0], head[1] + (isUp ? 5 : 2)], () => {
		fan();
		figure.draw(ball(head[0], head[1], 5.8, 5.4, "abc"));
		if (isUp) {
			figure.mark(
				limb(
					[
						[head[0], head[1] - 4],
						[head[0], head[1] + 5],
					],
					0.9,
					0.9,
					"e",
				),
			);
			return;
		}
		figure.draw(ball(head[0], head[1] + 3, 4.4, 3 + bite, "db"));
		if (thrust !== 0)
			figure.mark(
				pixels(["oooooo", "wrrrrw", ".oooo."], Math.round(head[0] - 3), Math.round(head[1] + 2)),
			);
		else
			figure.mark(pixels(["oooooo", "w....w"], Math.round(head[0] - 3), Math.round(head[1] + 3)));
		drawEyes(figure, [head[0], head[1] - 3], moment, ["oo.", "xxo", ".x."], 1);
	});
	return figure;
}

/** The eel of the flooded ruins. */
export const eel: CreatureDrawing = {
	width: 48,
	height: 44,
	feet: [24, 37],
	shadow: 0,
	rest: null,
	draw: drawEel,
	palettes: coatsOf({
		...WATER,
		a: "#78d0a8",
		b: "#30887c",
		c: "#1c4c58",
		d: "#f0e8a8",
		e: "#e89040",
		f: "#a04828",
		x: "#fff060",
		r: "#c83848",
	}),
};

/** The anchor the drowned one swings, with what is left of its chain around the hand. */
function drawAnchor(figure: Figure, hand: Point, angle: number): void {
	let crown = reach(hand, angle, 14);
	let arms = [-1, 1].map((side) => reach(reach(crown, angle + 90 * side, 6), angle + 180, 4.4));
	figure.draw(
		rod(hand, angle, -1, 14, 1.2, "nm"),
		limb(curve([arms[0]!, reach(crown, angle, 0.4), arms[1]!]), 1.3, 1.3, "nm"),
		...arms.map((at) => ball(at[0], at[1], 2, 2, "n")),
	);
	figure.draw(rod(reach(hand, angle, 3.6), angle + 90, -3, 3, 0.9, "nm"));
	figure.mark(
		ball(...reach(hand, angle + 160, 3.2), 1, 1, "n"),
		ball(...reach(hand, angle + 170, 5.6), 1, 1, "m"),
	);
}

const DROWNED: Biped = {
	...personAt([28, 40]),
	style: "swing",
	leg: { length: 5, width: 1.8, apart: 2.7, tones: "ef", foot: "sS" },
	head: (figure, [x, y], moment) => {
		drawHead(figure, [x, y], moment, "long");
		if (!moment.isBare) drawHat(figure, [x, y], moment);
		if (moment.view === "down" && !moment.isHurt) {
			figure.mark(pixels(["oo", "xo"], x - 4, y + 3), pixels(["oo", "ox"], x + 2, y + 3));
			figure.mark(pixels([thrustMouth(moment)], x - 1, y + 5));
		}
	},
	clothes: (figure, [x, y]) => {
		let shirt = ball(x, y, 5, 4.4, "e");
		figure.mark((column, row) => (Math.floor(row - y + 20) % 3 === 0 ? shirt(column, row) : null));
	},
	held: drawAnchor,
};

/** The hat of a captain with weeds in its brim, which falls once the drowned one has nothing left to stop a blow. */
function drawHat(figure: Figure, [x, y]: Point, moment: Moment): void {
	let brim = moment.view === "side" ? 1 : 0;
	figure.draw(
		ball(x, y - 6, 5.4, 4, "eef"),
		flat(
			[
				[x - 11 + brim, y - 6],
				[x - 6, y - 5],
				[x, y - (moment.view === "up" ? 3 : 6)],
				[x + 6, y - 5],
				[x + 11 + brim, y - 6],
				[x + 7, y - 2],
				[x, y - 1.5],
				[x - 7, y - 2],
			],
			"f",
		),
	);
	figure.mark(
		limb(
			[
				[x - 7, y - 3],
				[x, y - 2.2],
				[x + 7, y - 3],
			],
			0.55,
			0.55,
			"g",
		),
	);
	figure.draw(
		limb(
			[
				[x - 7, y - 2],
				[x - 8, y + 3],
				[x - 7, y + 6],
			],
			0.9,
			0.6,
			"h",
		),
		limb(
			[
				[x + 7 - brim * 3, y - 2],
				[x + 8 - brim * 4, y + 2],
			],
			0.9,
			0.6,
			"h",
		),
	);
	if (moment.view === "down") figure.mark(pixels(["w.w", ".w.", "w.w"], x - 1, y - 8));
}

/** A closed mouth, or one that moans as it attacks. */
function thrustMouth({ thrust }: Moment): string {
	return thrust === 0 ? ".o" : "oo";
}

/** The drowned sailor. */
export const drowned: CreatureDrawing = {
	width: 56,
	height: 50,
	feet: [28, 40],
	shadow: 1,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(56, 50), DROWNED, moment),
	palettes: coatsOf(
		{
			...WATER,
			a: "#e8e4d0",
			b: "#b0b4a8",
			c: "#6c7880",
			d: "#e88878",
			e: "#405c98",
			f: "#28386c",
			g: "#d8a848",
			h: "#3c8048",
			l: "#80b850",
			H: "#24503c",
			s: "#a0d8c8",
			S: "#589898",
			x: "#fff070",
			n: "#b4b8c8",
			m: "#5c6480",
		},
		{ strong: { s: "#8890c0", S: "#505888" }, rare: { s: "#e8fff0", S: "#90c8b8" } },
	),
};

/** The crab: a wide shell, eyes on stalks and one claw larger than the other. */
function drawCrab(moment: Moment): Figure {
	let { isHurt, sink, step, thrust, view } = moment;
	let figure = new Figure(56, 40);
	let isSide = view === "side";
	let isUp = view === "up";
	let x = 28 + (isSide ? -3 + thrust * 2 : 0);
	let y = 22 + sink;
	let wide = isSide ? 10 : 12;
	for (let side of [-1, 1]) {
		for (let leg of [0, 1, 2]) {
			let lifted = Math.max(0, (leg % 2 === 0 ? step : -step) * side) * 2;
			let foot: Point = [x + side * (wide + 5 - leg * 3), 27 + leg * 2.6 - lifted];
			figure.draw(
				limb(
					[[x + side * (wide - 4), y + 2], [x + side * (wide + 3 - leg * 2), y + leg], foot],
					1.4,
					0.8,
					"bc",
				),
			);
		}
	}
	let claw = (at: Point, size: number, angle: number, isOpen: boolean): void => {
		let spread = isOpen ? 34 : 12;
		figure.draw(
			ball(at[0], at[1], size, size * 0.9, "abc"),
			limb([at, reach(at, angle - spread, size * 2)], size * 0.75, 0.7, "ab"),
			limb([at, reach(at, angle + spread, size * 1.8)], size * 0.6, 0.6, "bc"),
		);
		figure.mark(
			limb(
				[reach(at, angle, size * 0.8), reach(at, angle, size * 1.6)],
				0.6,
				isOpen ? 0.9 : 0.5,
				"o",
			),
		);
	};
	let arm = (from: Point, to: Point): void => {
		figure.draw(
			limb([from, [(from[0] + to[0]) / 2, Math.max(from[1], to[1])], to], 1.8, 1.8, "bc"),
		);
	};
	let gather = Math.max(0, -thrust);
	let strike = Math.max(0, thrust);
	let isOpen = gather > 0;
	let claws = (): void => {
		if (isSide) {
			let small: Point = [x + 11, y - 1];
			let large: Point = [x + 11 - gather * 6 + strike * 6, y + 3 - gather * 13 + strike * 1];
			arm([x + 6, y], small);
			claw(small, 3, 60, isOpen);
			arm([x + 6, y + 3], large);
			claw(large, 4.6, 70 - gather * 60 + strike * 20, isOpen);
			return;
		}
		let turn = isUp ? 1 : -1;
		let large: Point = [
			x + turn * (15 - gather * 1 - strike * 9),
			isUp ? y - 7 - gather * 4 - strike * 5 : y - 3 - gather * 11 + strike * 11,
		];
		let small: Point = [x - turn * 14, isUp ? y - 6 : y - 2 - gather * 8];
		arm([x - turn * 9, y], small);
		claw(small, 3, -turn * (isUp ? 10 : 20 - gather * 10), isOpen);
		arm([x + turn * 9, y], large);
		let angle = choose(turn * -(12 - gather * 8), [isUp, -turn * 10 * strike], [strike > 0, 180]);
		claw(large, 4.8, angle, isOpen);
	};
	if (isUp) claws();
	for (let side of [-1, 1]) {
		let at: Point = [x + side * 3.4 + (isSide ? 5 : 0), y - 10 + (isHurt ? 3 : 0)];
		figure.draw(limb([[at[0], y - 3], at], 0.9, 0.9, "b"));
		figure.draw(ball(at[0], at[1], 2, 2.2, "w"));
		if (!isUp)
			figure.mark(
				pixels(
					isHurt ? ["ooo"] : ["o", "o"],
					Math.round(at[0] - choose(0.5, [isHurt, 1.5], [isSide, -0.5])),
					Math.round(at[1] - 0.6),
				),
			);
	}
	figure.draw(
		ball(x, y, wide, 7, "abc"),
		ball(x + (isSide ? 1 : 0), y + 4, wide * 0.75, 3, isUp ? "c" : "d"),
	);
	figure.mark(
		pixels(["dd", "d."], x - 6, y - 4),
		pixels(["dd"], x + 3, y - 5),
		pixels(["d"], x + 6, y - 2),
		pixels(["dd", ".d"], x - 1, y - 3),
	);
	if (!isUp)
		figure.mark(
			pixels(
				thrust === 0 ? ["o....o", ".oooo."] : [".oooo.", ".orro."],
				x - 3 + (isSide ? 4 : 0),
				y + 3,
			),
		);
	if (!isUp) claws();
	return figure;
}

/** The crab of the flooded ruins. */
export const crab: CreatureDrawing = {
	width: 56,
	height: 40,
	feet: [28, 33],
	shadow: 1.6,
	rest: "back",
	draw: drawCrab,
	palettes: coatsOf({
		a: "#ff9870",
		b: "#d84c38",
		c: "#882434",
		d: "#ffd8a8",
		e: "#d89868",
		f: "#985848",
		r: "#701828",
	}),
};

const SIREN: Biped = {
	...personAt([24, 27]),
	leg: { length: 0, width: 0, apart: 0, tones: "a", foot: "a" },
	torso: { width: 4.4, height: 4.6, tones: "sS" },
	arm: { length: 6.6, width: 1.3, tones: "sS", hand: "sS" },
	style: "claw",
	back: (figure, [x, y], { step, view }) => {
		let way = view === "side" ? -1 : 1;
		let end: Point = [x + way * (8 + step), y + 12];
		figure.draw(
			flat(
				[
					[end[0], end[1] - 1],
					[end[0] + way * 7, end[1] - 7],
					[end[0] + way * 5, end[1] - 1],
					[end[0] + way * 8, end[1] + 4],
				],
				"d",
			),
		);
		figure.draw(
			limb([[x, y + 2], [x - way * 1, y + 8], [x + way * 2, y + 12], end], 4.6, 1.6, "abc"),
		);
		figure.mark(pixels(["a.a", ".a.", "a.a"], x - 2, y + 6));
	},
	clothes: (figure, [x, y], { view }) => {
		if (view === "up") {
			figure.draw(
				ball(x, y - 1, 5.6, 6.5, "hhH"),
				flat(
					[
						[x - 5, y],
						[x + 5, y],
						[x + 3, y + 9],
						[x, y + 6],
						[x - 3, y + 9],
					],
					"H",
				),
			);
			return;
		}
		let side = view === "side" ? 1.5 : 0;
		figure.draw(
			ball(x - 2 + side, y - 0.5, 2, 1.8, "de"),
			ball(x + 2 + side, y - 0.5, 2, 1.8, "de"),
		);
	},
	head: (figure, [x, y], moment) => {
		drawHead(figure, [x, y], moment, "long");
		let isSide = moment.view === "side";
		figure.draw(
			flat(
				[
					[x - 3, y - 6],
					[x - 5, y - 11],
					[x - 1, y - 8],
					[x, y - 12],
					[x + 2, y - 8],
					[x + 5, y - 11],
					[x + 4, y - 6],
				],
				"e",
			),
		);
		figure.mark(pixels(["d"], x, y - 8));
		if (moment.view === "up" || moment.thrust === 0 || moment.isHurt) return;
		figure.mark(pixels(["oo", "rr", "oo"], x + (isSide ? 5 : -1), y + 4));
		let size = moment.thrust < 0 ? 0 : 1;
		for (let wave of [0, size]) {
			let far = 10 + wave * 4;
			let arc: Shape = (column, row) => {
				let [dx, dy] = [column - x, row - y - 5];
				let distance = Math.hypot(dx, dy);
				let isAhead = isSide ? dx > Math.abs(dy) * 1.6 : dy > Math.abs(dx) * 0.8;
				return isAhead && Math.abs(distance - far) < 0.7 ? "y" : null;
			};
			figure.mark(arc);
		}
	},
};

/** The siren, whose song reaches from afar. */
export const siren: CreatureDrawing = {
	width: 48,
	height: 42,
	feet: [24, 37],
	shadow: 0.9,
	lift: 3,
	rest: "side",
	draw: (moment) => drawBiped(new Figure(48, 42), SIREN, moment),
	palettes: coatsOf(
		{
			a: "#80f0d0",
			b: "#28a8a0",
			c: "#186070",
			d: "#ffb8d0",
			e: "#e86898",
			f: "#983068",
			h: "#8858c8",
			l: "#d0a0ff",
			H: "#503088",
			s: "#ffe0d8",
			S: "#d898a8",
			x: "#2878a0",
			y: "#fff0a0",
			r: "#d03858",
		},
		{ strong: { s: "#b8c8e8", S: "#7080b0", h: "#404058", l: "#8088a8", H: "#282438" } },
	),
};

/** The jellyfish: a bell that opens and closes over trailing threads. */
function drawJelly(moment: Moment): Figure {
	let { frame, isHurt, isTired, pose, step, thrust, view } = moment;
	let figure = new Figure(36, 40);
	let isOpen = pose === "attack" || (thrust === 0 && frame % 2 === 1);
	let wide = choose(10, [isHurt, 9], [isOpen, 11.5], [thrust < 0, 8.5]);
	let tall = choose(9, [isHurt, 7], [isOpen, 7.5], [thrust < 0, 10.5]);
	let y = 15 + (isOpen ? 1 : 0) + (isTired ? 2 : 0);
	for (let thread of [-2, -1, 0, 1, 2]) {
		let x = 18 + thread * (wide / 3);
		let wave = Math.sin(thread * 2 + frame * 1.6) * 1.8 + step;
		let long = 15 - Math.abs(thread) * 2 - (thrust < 0 ? 5 : 0);
		let spread = Math.max(0, thrust) * thread * 3;
		let joints: Point[] = [
			[x, y + 1],
			[x + wave + spread * 0.5, y + 4 + long * 0.45],
			[x - wave + spread, y + 4 + long],
		];
		figure.draw(limb(joints, thread % 2 === 0 ? 1.5 : 1, 0.7, thread % 2 === 0 ? "de" : "ef"));
	}
	let dome = ball(18, y, wide, tall, "abc");
	let bell: Shape = (x, row) => (row > y + 2 ? null : dome(x, row));
	figure.draw(
		bell,
		...[-1, -0.34, 0.34, 1].map((place) => ball(18 + place * (wide - 2.4), y + 2.2, 2.8, 2, "bc")),
	);
	figure.mark(
		ball(18, y - 1, wide * 0.42, tall * 0.42, "d"),
		pixels(["ww.", "w..", "w.."], 18 - Math.round(wide * 0.66), Math.round(y - tall * 0.55)),
	);
	if (thrust !== 0) {
		let spark = ["y..", ".yy", "y.."];
		figure.mark(
			pixels(spark, 5, y + 9),
			pixels(["..y", "yy.", "..y"], 28, y + 7),
			pixels(["y", "y"], 18, y + 18),
		);
	}
	let look = view === "side" ? 4 : 0;
	drawEyes(
		figure,
		[18 + look - (view === "side" ? 1 : 0), y - 1],
		{ ...moment },
		["oo", "ox", "oo"],
		2,
	);
	return figure;
}

/** The jellyfish of the flooded ruins. */
export const jelly: CreatureDrawing = {
	width: 36,
	height: 40,
	feet: [18, 37],
	shadow: 0.8,
	lift: 4,
	rest: "flat",
	draw: drawJelly,
	palettes: coatsOf({
		a: "#ffd0f0",
		b: "#d878d0",
		c: "#8048a0",
		d: "#ffe8f8",
		e: "#f0a0d8",
		f: "#a860b8",
		x: "#ffffff",
		y: "#fff490",
	}),
};
