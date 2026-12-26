/**
 * The spells of runes: the signs that wait on the floor and light up, their blasts, the chains that hold,
 * the ring around the character, and what comes and goes with the guardian.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BINDING, BLAST, RING, TRACE } from "~/app/services/game/magic/branches/runes/balance";

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, patch, puffs, rays, ring, scatter, splinter } from "./effect";

/** The colors of runes: carved stone, and the deep blue that shines in its cuts. */
export const RUNE: Palette = {
	o: "#141c3c",
	w: "#ffffff",
	i: "#d0dcff",
	b: "#7c9cff",
	B: "#4460e0",
	s: "#b0b8cc",
	S: "#7c86a4",
	K: "#444c6c",
	h: "#c8d8ff90",
	g: "#7c9cff68",
	G: "#4460e058",
	d: "#0c143c70",
	D: "#0c143c40",
};

/** The strokes of each sign, in a square of two units around its middle. */
const GLYPHS = {
	/** The thorn, which strikes. */
	thorn: [
		[
			[-0.45, -1],
			[-0.45, 1],
		],
		[
			[-0.45, -0.5],
			[0.5, 0],
			[-0.45, 0.5],
		],
	],
	/** The need, which holds. */
	need: [
		[
			[0, -1],
			[0, 1],
		],
		[
			[-0.55, -0.35],
			[0.55, 0.35],
		],
	],
	/** The elk, which guards. */
	elk: [
		[
			[0, -1],
			[0, 1],
		],
		[
			[-0.65, -0.95],
			[0, -0.1],
			[0.65, -0.95],
		],
	],
	/** The torch, which a roll leaves. */
	torch: [
		[
			[0.4, -0.8],
			[-0.4, 0],
			[0.4, 0.8],
		],
	],
} as const satisfies Readonly<Record<string, ReadonlyArray<ReadonlyArray<Point>>>>;

/** A sign carved at a place, with its cut under its light. */
function glyph(
	name: keyof typeof GLYPHS,
	[x, y]: Point,
	size: number,
	width: number,
	key: string,
): Shape[] {
	return GLYPHS[name].map((stroke) =>
		limb(
			stroke.map(([across, down]): Point => [x + across * size, y + down * size]),
			width,
			width,
			key,
		),
	);
}

/** A rune on the floor that breathes while it waits. */
function waits(name: keyof typeof GLYPHS, radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 6, rate: 5, loops: true },
		RUNE,
		(effect, frame) => {
			let breath = Math.sin((frame / 6) * Math.PI * 2);
			effect.mark(
				ball(0, 0, radius, radius, "d"),
				ring(radius, 1.4, breath > 0 ? "b" : "B"),
				ring(radius - 2.4, 0.8, "g", 1, 8, frame / 48),
				...glyph(name, [0, 0], radius * 0.56, 1.7, "G"),
				...glyph(name, [0, 0], radius * 0.56, 1, breath > -0.4 ? "i" : "b"),
			);
		},
	);
}

/** A rune about to go off: its light fills it, and a ring opens as far as it will reach. */
function lit(name: keyof typeof GLYPHS, radius: number, reach: number): Animation {
	let size = Math.ceil(reach * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 6, rate: 12, loops: false },
		RUNE,
		(effect, frame) => {
			let share = (frame + 1) / 6;
			effect.mark(
				ball(0, 0, reach * share, reach * share, "D"),
				ring(reach * share, 1.4, "h", 1, 14, share / 6),
				ball(0, 0, radius, radius, "d"),
				ball(0, 0, radius * share, radius * share, "g"),
				ring(radius, 1.8, frame % 2 === 0 ? "w" : "b"),
				...glyph(name, [0, 0], radius * 0.6, 1.9, "b"),
				...glyph(name, [0, 0], radius * 0.6, 1.1, "w"),
			);
		},
	);
}

/** The blast of a rune: its sign flies up in light and pieces of the floor go around. */
function blast(name: keyof typeof GLYPHS, radius: number, pieces: number): Animation {
	let [width, height] = [Math.ceil(radius * 2 + 10), Math.ceil(radius * 2 + 22)];
	let anchor: Point = [width / 2, height / 2 + 6];
	return animate(
		{ width, height, anchor, frames: 7, rate: 17, loops: false },
		RUNE,
		(effect, frame) => {
			let share = frame / 6;
			let open = Math.sqrt(share);
			effect.mark(
				ball(0, 0, radius * (0.4 + open * 0.55), radius * (0.4 + open * 0.55), "D"),
				ring(radius * (0.35 + open * 0.65), 3.4 * (1.15 - share), share < 0.5 ? "i" : "b"),
			);
			if (frame < 5) {
				effect.mark(
					...rays(pieces, radius * 0.2, radius * (0.55 + open * 0.4), radius * 0.09, "b", 0.3),
				);
			}
			if (frame > 1)
				effect.mark(...puffs(8, radius * open * 0.72, radius * 0.2 * (1.2 - share), "hgG"));
			if (frame < 2) effect.mark(ball(0, 0, radius * 0.44, radius * 0.44, "wib"));
			for (let index = 0; index < pieces; index++) {
				let turn = (index + scatter(index, 71) * 0.7) / pieces;
				let [x, y] = around(turn, radius * open * (0.5 + scatter(index, 72) * 0.42));
				let up = Math.sin(share * Math.PI) * (5 + scatter(index, 73) * 7);
				let long = radius * 0.13 * (1.2 - share * 0.6);
				effect.draw(...splinter([x, y - up], turn + share * 0.4, long, long * 0.6, "s", "K"));
			}
			if (frame < 5) {
				let rises: Point = [0, -4 - share * 12];
				effect.mark(...glyph(name, rises, radius * 0.26, 1.7, "B"));
				effect.mark(...glyph(name, rises, radius * 0.26, 1, "w"));
			}
		},
	);
}

/** Chains of light that come out of the floor around a place and pull at its middle. */
function chained(radius: number): Animation {
	let [width, height] = [Math.ceil(radius * 2 + 8), Math.ceil(radius * 2 + 20)];
	let anchor: Point = [width / 2, height / 2 + 6];
	return animate(
		{ width, height, anchor, frames: 4, rate: 9, loops: true },
		RUNE,
		(effect, frame) => {
			effect.mark(
				ball(0, 0, radius, radius, "D"),
				ring(radius, 1.6, "b", 1, 12, frame / 48),
				...glyph("need", [0, 0], radius * 0.5, 1.3, "g"),
			);
			for (let chain = 0; chain < 6; chain++) {
				let turn = (chain + 0.5) / 6;
				let [fromX, fromY] = around(turn, radius * 0.92);
				let pull = frame % 2 === chain % 2 ? 0.8 : 0;
				for (let link = 0; link < 7; link++) {
					let share = link / 6;
					let up = Math.sin(share * Math.PI * 0.62) * 13 + pull * Math.sin(share * Math.PI);
					let [x, y] = [fromX * (1 - share * 0.82), fromY * (1 - share * 0.82) - up];
					let isFlat = link % 2 === 0;
					effect.draw(ball(x, y, isFlat ? 2 : 1.3, isFlat ? 1.3 : 2, "ibB"));
				}
				effect.draw(ball(fromX, fromY, 2.4, 1.6, "sSK"));
			}
		},
	);
}

/** The ring around the character: signs that turn between two circles, and light that climbs from its edge. */
function circling(radius: number): Animation {
	let [width, height] = [Math.ceil(radius * 2 + 10), Math.ceil(radius * 2 + 24)];
	let anchor: Point = [width / 2, height / 2 + 7];
	let names = Object.keys(GLYPHS) as Array<keyof typeof GLYPHS>;
	return animate(
		{ width, height, anchor, frames: 12, rate: 10, loops: true },
		RUNE,
		(effect, frame) => {
			let turned = frame / 12 / 8;
			effect.mark(
				ring(radius, 12, "d"),
				ring(radius, 1.8, "b"),
				ring(radius - 11, 1.2, "B"),
				ring(radius - 13.4, 0.8, "g", 1, 24, -turned),
			);
			for (let index = 0; index < 8; index++) {
				let at = around(index / 8 + turned, radius - 6);
				let name = names[index % names.length]!;
				effect.mark(...glyph(name, at, 3.6, 1.5, "B"), ...glyph(name, at, 3.6, 0.8, "w"));
			}
			for (let spark = 0; spark < 18; spark++) {
				let climb = (frame / 12 + scatter(spark, 81)) % 1;
				let [x, y] = around(spark / 18, radius - 1);
				effect.mark(
					limb(
						[
							[x, y - climb * 9],
							[x, y - climb * 9 - 4 * (1 - climb)],
						],
						0.9 * (1 - climb) + 0.3,
						0.3,
						climb < 0.5 ? "i" : "b",
					),
				);
			}
		},
	);
}

/** The small light of what touches a foe: a sign that opens and goes. */
const touches: Animation = animate(
	{ width: 30, height: 30, anchor: [15, 15], frames: 5, rate: 20, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 4;
		effect.mark(...rays(7, 3 + share * 6, 6 + share * 7, 1.4 * (1.1 - share), "b", share));
		if (frame < 3) effect.mark(ball(0, 0, 5 - frame * 1.4, 5 - frame * 1.4, "wib"));
		effect.mark(ring(5 + share * 8, 1.3, share < 0.5 ? "i" : "g"));
	},
);

/** The floor that opens in signs as the guardian rises, and closes as it goes somewhere else. */
const rises: Animation = animate(
	{ width: 72, height: 64, anchor: [36, 44], frames: 9, rate: 12, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		let wide = 10 + 14 * Math.min(1, share * 2);
		effect.mark(
			patch(wide, "d", "D"),
			ring(wide + 3, 1.8, share > 0.7 ? "g" : "b", 0.6, 10, share / 5),
			...glyph("elk", [0, 0], 9 * (0.5 + open * 0.5), 1.6, open > 0.4 ? "w" : "b"),
		);
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8, wide * 0.95, 0.6);
			let tall = 20 * open * (0.5 + scatter(index, 91) * 0.5);
			effect.mark(
				limb(
					[
						[x, y],
						[x, y - tall],
					],
					1.1,
					0.3,
					index % 2 === 0 ? "h" : "g",
				),
			);
			let size = 1.2 + scatter(index, 92) * 1.8;
			effect.draw(ball(x * 0.8, y * 0.8 - open * 9 * scatter(index, 93), size, size, "sSK"));
		}
	},
);

/** The guardian breaking: its stones fall where it stood, and its light leaves. */
const crumbles: Animation = animate(
	{ width: 64, height: 60, anchor: [32, 44], frames: 9, rate: 13, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(patch(16, "D", "D"));
		if (share < 0.8) effect.mark(...puffs(7, 8 + share * 12, 5 * (1.1 - share), "hgG", share));
		for (let index = 0; index < 13; index++) {
			let start: Point = [(scatter(index, 94) - 0.5) * 13, -2 - scatter(index, 95) * 22];
			let [x, y] = around(index / 13, 13 * scatter(index, 96) + 5, 0.5);
			let fall = Math.min(1, share * 1.4) ** 2;
			let at: Point = [start[0] + x * Math.min(1, share * 1.3), start[1] * (1 - fall) + y * fall];
			let size = (2.2 + scatter(index, 97) * 2.6) * (share > 0.75 ? 1.5 - share : 1);
			effect.draw(ball(at[0], at[1], size, size * 0.85, "sSK"));
		}
		if (frame < 6)
			effect.mark(...glyph("elk", [0, -16 - share * 16], 5, 1.1, frame < 3 ? "w" : "b"));
	},
);

/** What the guardian shoots: a splinter of its stone in a point of light, flying to the right. */
const flight: Animation = animate(
	{ width: 32, height: 16, anchor: [22, 8], frames: 4, rate: 14, loops: true },
	RUNE,
	(effect, frame) => {
		let shake = frame % 2 === 0 ? 0.6 : -0.6;
		effect.mark(
			limb(
				[
					[-18 + frame, shake],
					[2, 0],
				],
				0.4,
				3.4,
				"g",
			),
			limb(
				[
					[-13 + frame, -shake],
					[2, 0],
				],
				0.3,
				1.9,
				"b",
			),
		);
		effect.draw(...splinter([2, 0], 0, 6.5, 2.4, "w", "b"));
	},
);

/** The light the guardian gathers in the sign of its chest before each shot. */
const gathers: Animation = animate(
	{ width: 28, height: 28, anchor: [14, 14], frames: 6, rate: 13, loops: false },
	RUNE,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		for (let index = 0; index < 7; index++) {
			let [x, y] = around(index / 7 + share * 0.2, 12 * (1 - share) + 2);
			effect.mark(ball(x, y, 1.1, 1.1, "i"));
		}
		effect.mark(ball(0, 0, 5 * share, 5 * share, "g"), ball(0, 0, 3 * share, 3 * share, "wib"));
	},
);

/** What every spell of runes shows. */
export const RUNE_ANIMATIONS = {
	"blast-rune": {
		waits: waits("thorn", 11),
		lit: lit("thorn", 11, BLAST.radius),
		impact: blast("thorn", BLAST.radius, 10),
		wide: blast("thorn", BLAST.wider, 14),
		trace: waits("torch", 8),
		"trace-lit": lit("torch", 8, TRACE.radius),
		"trace-impact": blast("torch", TRACE.radius, 7),
	},
	"binding-rune": {
		waits: waits("need", 11),
		lit: lit("need", 11, BINDING.radius),
		impact: blast("need", BINDING.radius, 8),
		explosion: blast("need", BINDING.wider, 12),
		area: chained(BINDING.radius),
		wide: chained(BINDING.wider),
	},
	"runic-circle": {
		area: circling(RING.radius),
		wide: circling(RING.wider),
		impact: blast("elk", RING.wider, 18),
	},
	"rune-guardian": {
		rise: rises,
		falls: crumbles,
		impact: touches,
		explosion: blast("elk", 26, 9),
		flight,
		gathers,
	},
} as const;
