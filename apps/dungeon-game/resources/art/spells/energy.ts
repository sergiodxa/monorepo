/**
 * The spells of energy: an orb with sparks that turn around it, a beam laid piece by piece, waves that open from
 * the character, and the light a being of energy comes from and goes back to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { OVERFLOW } from "~/app/services/game/magic/branches/energy/balance";

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, curve, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, rays, ring, scatter } from "./effect";

/** The colors of plain magic: white that turns lilac and indigo at its edge, with sparks of pale blue. */
export const ENERGY: Palette = {
	o: "#2a1a6c",
	w: "#ffffff",
	i: "#efe6ff",
	e: "#c8b2ff",
	E: "#8c6cff",
	V: "#5236d0",
	c: "#a8f4ff",
	C: "#58b8f0",
	h: "#f0e8ff90",
	g: "#b498ff70",
	G: "#7450f050",
	d: "#9c80ff40",
	D: "#9c80ff24",
};

/** The length of a piece of the beam, in units: it repeats after it. */
export const BEAM_PIECE = 24;

/** An arm of light that curls as it leaves the middle, which is what tells energy from any other light. */
function arm(turn: number, from: number, to: number, curl: number, width: number, key: string) {
	let places = Array.from({ length: 5 }, (_, index): Point => {
		let share = index / 4;
		return around(turn + curl * share, from + (to - from) * share);
	});
	return limb(curve(places), width, width * 0.25, key);
}

/** Several arms at the same distance from each other. */
function arms(
	count: number,
	{ curl, from, to, width }: { from: number; to: number; curl: number; width: number },
	key: string,
	turned = 0,
): Shape[] {
	return Array.from({ length: count }, (_, index) =>
		arm((index + turned) / count, from, to, curl, width, key),
	);
}

/** A spark with four points. */
function spark([x, y]: Point, size: number, key: string): Shape[] {
	let thin = size * 0.26;
	return [
		flat(
			[
				[x, y - size],
				[x + thin, y],
				[x, y + size],
				[x - thin, y],
			],
			key,
		),
		flat(
			[
				[x - size, y],
				[x, y - thin],
				[x + size, y],
				[x, y + thin],
			],
			key,
		),
	];
}

/** An orb that flies to the right, with two sparks around it and a tail that waves. */
const orb = animate(
	{ width: 44, height: 24, anchor: [31, 12], frames: 6, rate: 16, loops: true },
	ENERGY,
	(effect, frame) => {
		let turn = frame / 6;
		let wave = Math.sin(turn * Math.PI * 2) * 2.4;
		let tail = (lift: number, width: number, long: number, key: string): Shape =>
			limb(
				curve([
					[0, 0],
					[-long * 0.45, wave * lift],
					[-long, -wave * lift],
				]),
				width,
				0.4,
				key,
			);
		effect.mark(
			tail(1, 6, 27, "G"),
			ball(0, 0, 8.6, 8.6, "g"),
			tail(0.8, 3.6, 21, "E"),
			tail(0.6, 1.8, 14, "i"),
		);
		let motes = [0, 0.5].map((offset) => {
			let angle = (turn + offset) * Math.PI * 2;
			return {
				at: [Math.cos(angle) * 8.5, Math.sin(angle) * 5] as Point,
				isFront: angle % (Math.PI * 2) < Math.PI,
			};
		});
		for (let { at, isFront } of motes) if (!isFront) effect.mark(ball(...at, 1.3, 1.3, "C"));
		effect.draw(ball(0, 0, 5.2, 5.2, "ieE"));
		effect.mark(ball(-0.8, -0.8, 2.8, 2.8, "w"));
		for (let { at, isFront } of motes) if (isFront) effect.mark(ball(...at, 1.6, 1.6, "c"));
	},
);

/** A flash that opens in arms that curl, of a size. */
function flash(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 6, rate: 20, loops: false },
		ENERGY,
		(effect, frame) => {
			let share = frame / 5;
			let open = Math.sqrt(share);
			effect.mark(
				ball(
					0,
					0,
					radius * (0.45 + open * 0.4),
					radius * (0.45 + open * 0.4),
					share < 0.6 ? "g" : "D",
				),
			);
			effect.mark(
				...arms(
					5,
					{
						from: radius * share * 0.55,
						to: radius * (0.6 + open * 0.38),
						curl: 0.16,
						width: radius * 0.17 * (1.15 - share),
					},
					share < 0.4 ? "e" : "E",
					share * 0.4,
				),
			);
			if (frame < 3)
				effect.mark(
					ball(0, 0, radius * (0.42 - frame * 0.1), radius * (0.42 - frame * 0.1), "wie"),
				);
			for (let index = 0; index < 6; index++) {
				let at = around((index + 0.4) / 6 + share * 0.05, radius * (0.35 + open * 0.55));
				effect.mark(...spark(at, radius * 0.17 * (1.1 - share), index % 2 === 0 ? "c" : "w"));
			}
		},
	);
}

/** A piece of a beam to the right from its left end: a heart that beats and two threads that cross around it. */
function piece(width: number): Animation {
	let height = Math.ceil(width * 2 + 8);
	return animate(
		{ width: BEAM_PIECE + 1, height, anchor: [0.5, height / 2], frames: 6, rate: 24, loops: true },
		ENERGY,
		(effect, frame) => {
			let turn = frame / 6;
			let beat = 1 + Math.sin(turn * Math.PI * 2) * 0.08;
			let line = (half: number, key: string): Shape =>
				flat(
					[
						[-2, -half],
						[BEAM_PIECE + 2, -half],
						[BEAM_PIECE + 2, half],
						[-2, half],
					],
					key,
				);
			let threads = [0, 0.5].map((offset) =>
				Array.from({ length: 15 }, (_, index): Point => {
					let x = (index - 1) * 2;
					let angle = (x / BEAM_PIECE - turn + offset) * Math.PI * 2;
					return [x, Math.sin(angle) * width * 0.82];
				}),
			);
			effect.mark(
				line(width * 1.12, "D"),
				line(width * 0.9 * beat, "d"),
				line(width * 0.66 * beat, "g"),
			);
			effect.mark(limb(threads[1]!, width * 0.07 + 0.35, width * 0.07 + 0.35, "V"));
			effect.mark(
				line(width * 0.46 * beat, "E"),
				line(width * 0.36 * beat, "e"),
				line(width * 0.24 * beat, "w"),
			);
			effect.mark(limb(threads[0]!, width * 0.07 + 0.45, width * 0.07 + 0.45, "c"));
			for (let index = 0; index < 2; index++) {
				let x = ((index / 2 + turn) % 1) * BEAM_PIECE;
				let y = (scatter(index, 31) - 0.5) * width * 0.4;
				effect.mark(
					limb(
						[
							[x - 3, y],
							[x + 3, y],
						],
						0.7,
						0.4,
						"i",
					),
				);
			}
		},
	);
}

/** The knot of light at an end of a beam, as wide as it is. */
function knot(width: number, isEnd: boolean): Animation {
	let radius = width * (isEnd ? 1.35 : 1);
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 6, rate: 20, loops: true },
		ENERGY,
		(effect, frame) => {
			let turn = frame / 6;
			effect.mark(ball(0, 0, radius, radius, "d"));
			effect.mark(
				...arms(
					isEnd ? 5 : 3,
					{
						from: radius * 0.2,
						to: radius * (frame % 2 === 0 ? 1 : 0.86),
						curl: isEnd ? 0.14 : 0.3,
						width: width * 0.24,
					},
					"E",
					turn,
				),
				...arms(
					isEnd ? 5 : 3,
					{ from: 0, to: radius * 0.74, curl: isEnd ? 0.14 : 0.3, width: width * 0.16 },
					"i",
					turn,
				),
				ball(0, 0, width * 0.52, width * 0.52, "wie"),
			);
			if (!isEnd) return;
			for (let index = 0; index < 4; index++) {
				let out = (turn + scatter(index, 33)) % 1;
				effect.mark(
					...spark(
						around(index / 4 + scatter(index, 34) * 0.2, radius * (0.4 + out * 0.6)),
						2.2 * (1.1 - out),
						"c",
					),
				);
			}
		},
	);
}

/** The waves of a burst from the character: arms that uncurl behind a wall of light, which leaves the middle clear. */
function wave(radius: number, count: number): Animation {
	let size = Math.ceil(radius * 2 + 8);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 17, loops: false },
		ENERGY,
		(effect, frame) => {
			let share = frame / 7;
			let open = 0.3 + Math.sqrt(share) * 0.7;
			let edge = radius * open;
			let thick = radius * 0.2 * (1.05 - share) + 1.2;
			effect.mark(ball(0, 0, edge, edge, share < 0.5 ? "d" : "D"));
			if (frame === 0) effect.mark(ball(0, 0, edge * 0.86, edge * 0.86, "wie"));
			effect.mark(
				...arms(
					count,
					{ from: edge * (0.25 + share * 0.5), to: edge * 0.97, curl: 0.13, width: thick * 0.55 },
					share < 0.55 ? "E" : "g",
					share * 0.5,
				),
				...arms(
					count,
					{ from: edge * (0.45 + share * 0.42), to: edge * 0.95, curl: 0.09, width: thick * 0.28 },
					share < 0.7 ? "i" : "h",
					share * 0.5 + 0.15,
				),
				ring(edge, thick, share < 0.6 ? "g" : "G"),
				ring(edge, thick * 0.5 + 0.6, share < 0.75 ? "e" : "g"),
				ring(edge - 0.6, thick * 0.2 + 0.7, share < 0.85 ? "w" : "e"),
			);
			for (let index = 0; index < count * 2; index++) {
				let far = edge * (0.62 + scatter(index, 35) * 0.34);
				let at = around(index / (count * 2) + share * 0.06, far);
				effect.mark(
					...spark(at, (2 + scatter(index, 36) * 3) * (1.15 - share), index % 3 === 0 ? "w" : "c"),
				);
			}
		},
	);
}

/** The floor that lights up before the second wave of an overflow. */
const gathering = animate(
	{ width: 60, height: 60, anchor: [30, 30], frames: 6, rate: 11, loops: false },
	ENERGY,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		let radius = 28 - share * 14;
		effect.mark(
			ball(0, 0, radius, radius, "D"),
			ring(radius, 1.6, "e", 1, 7, share * 0.4),
			...arms(7, { from: radius * 0.4, to: radius, curl: -0.12, width: 1.6 }, "E", share),
			ball(0, 0, 9 * share, 9 * share, "g"),
			ball(0, 0, 5 * share, 5 * share, "wie"),
		);
	},
);

/** Threads of light that wind up from the floor into a body. */
const rise = animate(
	{ width: 60, height: 76, anchor: [30, 60], frames: 9, rate: 12, loops: false },
	ENERGY,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 0.95 + 0.08) * Math.PI);
		effect.mark(
			ball(0, 0, 24 * Math.min(1, share * 2 + 0.2), 11 * Math.min(1, share * 2 + 0.2), "D"),
			ring(24, 1.6, share > 0.75 ? "g" : "e", 0.46, 7, share * 0.5),
			ring(16, 1.2, share > 0.75 ? "g" : "E", 0.46, 5, -share * 0.5),
		);
		for (let thread = 0; thread < 3; thread++) {
			let places = Array.from({ length: 9 }, (_, index): Point => {
				let up = index / 8;
				let angle = (thread / 3 + up * 0.9 + share * 1.2) * Math.PI * 2;
				let wide = 17 * (1 - up * 0.75) * (1 - share * 0.4);
				return [
					Math.cos(angle) * wide,
					Math.sin(angle) * wide * 0.4 - up * 42 * Math.min(1, share * 1.8),
				];
			});
			effect.mark(
				limb(curve(places), 2.4 * open + 0.3, 0.5, "E"),
				limb(curve(places), 1.1 * open + 0.2, 0.3, thread === 0 ? "c" : "w"),
			);
		}
		if (share > 0.3) effect.mark(...spark([0, -26], 11 * open, "w"));
	},
);

/** A being of energy that comes undone: it closes on itself, and leaves as threads. */
const falls = animate(
	{ width: 60, height: 60, anchor: [30, 44], frames: 8, rate: 14, loops: false },
	ENERGY,
	(effect, frame) => {
		let share = frame / 7;
		let at =
			(shape: Shape): Shape =>
			(x, y) =>
				shape(x, y + 18);
		if (frame < 2)
			effect.mark(at(ball(0, 0, 12 - frame * 5, 15 - frame * 6, frame === 0 ? "g" : "wie")));
		effect.mark(
			...arms(
				6,
				{ from: 24 * share, to: 8 + 20 * Math.sqrt(share), curl: 0.2, width: 2.6 * (1.1 - share) },
				share < 0.6 ? "e" : "g",
				share * 0.4,
			).map(at),
		);
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8, 6 + share * 18);
			effect.mark(
				...spark([x, y - 18 - share * 8], 3 * (1.1 - share), index % 2 === 0 ? "c" : "w"),
			);
		}
	},
);

/** The light a being of energy closes its hands on before each shot. */
const gathers = animate(
	{ width: 24, height: 24, anchor: [12, 12], frames: 5, rate: 19, loops: false },
	ENERGY,
	(effect, frame) => {
		let share = (frame + 1) / 5;
		effect.mark(
			...arms(4, { from: 2, to: 11 * (1.15 - share), curl: 0.2, width: 1.3 }, "e", share * 0.6),
		);
		effect.mark(
			...rays(6, 0, 6 * share, 1, "h", share),
			ball(0, 0, 3.4 * share, 3.4 * share, "wic"),
		);
	},
);

/** A small dart of light that flies to the right. */
const dart = animate(
	{ width: 26, height: 14, anchor: [19, 7], frames: 4, rate: 18, loops: true },
	ENERGY,
	(effect, frame) => {
		let shake = frame % 2 === 0 ? 0.8 : -0.8;
		effect.mark(
			limb(
				curve([
					[1, 0],
					[-7, shake],
					[-17, -shake],
				]),
				3.2,
				0.3,
				"g",
			),
			limb(
				curve([
					[1, 0],
					[-6, shake],
					[-12, -shake],
				]),
				1.8,
				0.3,
				"E",
			),
		);
		effect.draw(ball(1, 0, 3.2, 2.7, "wie"));
		effect.mark(ball(-6 - frame * 2.4, frame % 2 === 0 ? -3.4 : 3.4, 0.8, 0.8, "c"));
	},
);

/** What every spell of energy shows. */
export const ENERGY_ANIMATIONS = {
	"energy-orb": { flight: orb, impact: flash(17) },
	"energy-beam": {
		area: piece(8),
		wide: piece(12.5),
		start: knot(8, false),
		"wide-start": knot(12.5, false),
		end: knot(8, true),
		"wide-end": knot(12.5, true),
		impact: flash(12),
	},
	overflow: {
		impact: wave(OVERFLOW.radius, 9),
		explosion: wave(OVERFLOW.wider, 11),
		gathering,
	},
	"energy-spirit": { rise, falls, impact: flash(12), flight: dart, gathers },
} as const;
