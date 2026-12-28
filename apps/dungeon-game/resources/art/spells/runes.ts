/**
 * The spells of runes: the signs that wait on the floor and light up, their blasts, the chains that hold,
 * the ring around the character, and what comes and goes with the valkyrie.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { VALKYRIE } from "~/app/services/game/allies/kinds/valkyrie";
import { BINDING, BLAST, RING, TRACE } from "~/app/services/game/magic/branches/runes/balance";

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, puffs, rays, ring, scatter, splinter } from "./effect";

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

/** A feather that falls or flies, by its middle, its turn in radians and half of its length. */
function feather([x, y]: Point, turn: number, long: number, key: string): Shape {
	let [across, down] = [Math.cos(turn) * long, Math.sin(turn) * long];
	return limb(
		[
			[x - across, y - down],
			[x + across, y + down],
		],
		0.5,
		1.3,
		key,
	);
}

/** The light of a bridge from the sky, which the valkyrie comes down with a ring of signs at its foot. */
const descends: Animation = animate(
	{ width: 76, height: 116, anchor: [38, 96], frames: 10, rate: 13, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 9;
		let open = Math.sin(Math.min(1, share * 0.85 + 0.15) * Math.PI);
		let wide = 14 * open;
		let column = (width: number, key: string): Shape =>
			limb(
				[
					[0, -92],
					[0, 0],
				],
				width * 0.55 + 0.6,
				width + 0.6,
				key,
			);
		effect.mark(column(wide, "D"), column(wide * 0.66, "G"), column(wide * 0.28, "g"));
		effect.mark(
			ring(12 + share * 14, 2 * (1.1 - share), share > 0.6 ? "g" : "b", 0.6),
			...glyph("elk", [0, 0], 8 * (0.6 + open * 0.4), 1.5, share > 0.75 ? "g" : "i"),
		);
		for (let index = 0; index < 9; index++) {
			let fall = (share * 1.2 + scatter(index, 91)) % 1;
			let sway = Math.sin(fall * 6 + index) * 5;
			let x = (scatter(index, 92) - 0.5) * 40 + sway;
			if (share > 0.9 && index % 2 === 0) continue;
			effect.draw(feather([x, -64 + fall * 62], sway * 0.2, 2.8, index % 3 === 0 ? "i" : "w"));
		}
	},
);

/** The valkyrie going back: her light goes up, and feathers are left on the way down. */
const departs: Animation = animate(
	{ width: 68, height: 92, anchor: [34, 76], frames: 10, rate: 13, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 9;
		let rises = share ** 1.4 * 46;
		if (share < 0.85) {
			let beam = (width: number, key: string): Shape =>
				limb(
					[
						[0, -rises],
						[0, -rises - 26],
					],
					width * (1 - share),
					width * 0.4 * (1 - share) + 0.4,
					key,
				);
			effect.mark(beam(13, "D"), beam(9, "g"), beam(5, "i"), beam(2.6, "w"));
		}
		effect.mark(ring(8 + share * 14, 1.8 * (1.1 - share), share < 0.5 ? "b" : "g", 0.6));
		for (let index = 0; index < 11; index++) {
			let turn = index / 11 + scatter(index, 94) * 0.2;
			let [outX, outY] = around(turn, (8 + scatter(index, 95) * 15) * Math.sqrt(share), 0.5);
			let up = -20 - scatter(index, 96) * 12 * Math.sin(share * Math.PI) + share ** 2 * 22;
			let sway = Math.sin(share * 7 + index);
			if (share > 0.8 && index % 2 === frame % 2) continue;
			effect.draw(feather([outX + sway * 2, outY + up], sway, 3, index % 3 === 0 ? "i" : "w"));
		}
	},
);

/** The rune the valkyrie writes under a foe, which shines as far as it slows. */
function writes(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 8, loops: true },
		RUNE,
		(effect, frame) => {
			let breath = Math.sin((frame / 8) * Math.PI * 2);
			effect.mark(
				ball(0, 0, radius, radius, "D"),
				ring(radius, 1.6, breath > 0 ? "i" : "b"),
				ring(radius - 3.4, 0.9, "g", 1, 16, frame / 128),
				...glyph("elk", [0, 0], radius * 0.56, 2.2, "G"),
				...glyph("elk", [0, 0], radius * 0.56, 1.1, breath > -0.4 ? "i" : "b"),
			);
			for (let index = 0; index < 4; index++) {
				let at = around(index / 4 + 0.125, radius * 0.76);
				effect.mark(...glyph("torch", at, 2.6, 0.7, breath > 0 ? "b" : "B"));
			}
		},
	);
}

/** What the valkyrie gives back: signs and feathers of light that go up around the character. */
const mended: Animation = animate(
	{ width: 48, height: 60, anchor: [24, 46], frames: 10, rate: 12, loops: false },
	RUNE,
	(effect, frame) => {
		let share = frame / 9;
		effect.mark(ring(10 + share * 9, 2.2 * (1 - share) + 0.4, share < 0.6 ? "i" : "g", 0.6));
		for (let index = 0; index < 8; index++) {
			let life = share * 1.4 - index * 0.05;
			if (life <= 0 || life >= 1) continue;
			let x = Math.cos(index * 2.4) * 14;
			let y = Math.sin(index * 2.4) * 5 - life * 32;
			if (index % 2 === 0) {
				effect.draw(...glyph("elk", [x, y], 3.6 * Math.sin(life * Math.PI) + 0.6, 0.8, "w"));
				continue;
			}
			effect.draw(feather([x, y], Math.sin(life * 5 + index), 2.6, "i"));
		}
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
	valkyrie: {
		rise: descends,
		falls: departs,
		embers: writes(VALKYRIE.rune!.radius),
		explosion: blast("elk", VALKYRIE.rune!.radius, 11),
		mended,
	},
} as const;
