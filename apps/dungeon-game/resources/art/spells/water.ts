/**
 * The spells of water: a jet that flies and splashes, a column that bursts from floor that bubbles, the swells of
 * a wave from each side, and what comes with the cyclops, his rocks and the splash of his foot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { STAMP } from "~/app/services/game/allies/kinds/cyclops";
import { GEYSER } from "~/app/services/game/magic/branches/water/balance";

import type { Point, Shape } from "../creatures/figure";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import { animate, around, puffs, ring, scatter, splinter, WATER } from "./effect";
import { drop } from "./marks";

/** The colors of water with those of the rocks the cyclops throws. */
const WET_STONE = {
	...WATER,
	e: "#d8d0c0",
	r: "#989088",
	R: "#605c68",
} as const;

/** The tones of a body of water, from its light to its shade. */
const DEEP = "ijJ";

/** Drops thrown out of a middle, which climb and fall back as a share of the splash passes. */
function spray(count: number, far: number, high: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let way = around((index + scatter(index, series)) / count, 1, 0.6);
		let out = far * (0.3 + share * 0.7) * (0.6 + scatter(index, series + 1) * 0.4);
		let up =
			Math.sin(Math.min(1, share * 1.1) * Math.PI) * high * (0.5 + scatter(index, series + 2));
		let size = (0.9 + scatter(index, series + 3) * 1.3) * (1.1 - share * 0.5);
		return ball(way[0] * out, way[1] * out - up, size, size * 1.2, "ij");
	});
}

/** Water that falls on something: a crown that opens, its ring on the floor and its drops. */
function splash(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 12);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		WATER,
		(effect, frame) => {
			let share = frame / (frames - 1);
			if (frame === 0) {
				effect.draw(
					...puffs(6, radius * 0.4, radius * 0.3, DEEP),
					ball(0, 0, radius * 0.42, radius * 0.4, "wij"),
				);
				return;
			}
			effect.mark(
				ring(radius * (0.45 + share * 0.55), 3 * (1 - share) + 0.8, share > 0.6 ? "g" : "h"),
			);
			if (share < 0.75)
				effect.draw(...puffs(8, radius * (0.3 + share * 0.45), radius * 0.24 * (1 - share), "wij"));
			effect.draw(...spray(radius > 16 ? 13 : 8, radius, radius * 0.4, share, 70));
		},
	);
}

/** A jet that flies to the right, by its middle: a rounded head of foam, its body, and the drops it sheds. */
const flight = animate(
	{ width: 40, height: 16, anchor: [26, 8], frames: 4, rate: 16, loops: true },
	WATER,
	(effect, frame) => {
		let wave = (x: number): number => Math.sin(x * 0.45 + (frame * Math.PI) / 2) * 1.1;
		let body = [-20, -15, -10, -5, 0, 5].map((x): Point => [x, wave(x) * (x < 0 ? 1 : 0.4)]);
		effect.mark(limb(body, 1, 5, "g"));
		effect.draw(limb(body, 0.8, 3.9, DEEP), ball(6, 0, 5, 4.3, DEEP));
		effect.mark(
			limb(
				body.slice(1).map(([x, y]): Point => [x, y - 1.3]),
				0.3,
				0.9,
				"i",
			),
			ball(7.6, -1.6, 2, 1.3, "w"),
			flat(
				[
					[10, -3],
					[12, 0],
					[10, 3],
					[11, 0],
				],
				"w",
			),
		);
		for (let index = 0; index < 3; index++) {
			let back = ((frame + index * 1.4) % 4) * 3;
			effect.draw(ball(-6 - back - index * 2, (index - 1) * 4.6, 1.3, 1.1, "ij"));
		}
	},
);

/** Floor about to burst: a pool that spreads, with bubbles that swell and pop, faster and faster. */
function bubbling(radius: number): Animation {
	let [width, height] = [radius * 2 + 8, Math.ceil(radius * 1.5 + 14)];
	let anchor = [width / 2, height / 2 + 3] as const;
	return animate(
		{ width, height, anchor, frames: 9, rate: 12, loops: false },
		WATER,
		(effect, frame) => {
			let share = frame / 8;
			let spread = 0.45 + share * 0.55;
			effect.mark(
				ball(0, 0, radius * spread, radius * spread * 0.66, "D"),
				ball(0, 0, radius * spread * 0.72, radius * spread * 0.47, "d"),
				ring(radius, 1.2, "g", 0.66, 11, frame / 60),
				ring(radius * (1 - share * 0.75), 1.2, "h", 0.66),
			);
			for (let index = 0; index < 9; index++) {
				let beat = (share * 2.4 + scatter(index, 60)) % 1;
				let [x, y] = around(
					index * 0.382,
					radius * spread * 0.72 * Math.sqrt(scatter(index, 61)),
					0.62,
				);
				let size = (1 + scatter(index, 62) * 1.6) * (0.5 + share) * beat;
				if (beat > 0.86) effect.mark(ring(size + 1, 0.6, "w"));
				else effect.draw(ball(x, y - size, size, size, "wij"));
			}
			effect.draw(ball(0, -share * 2, 3 + share * 4, 1 + share * 4, "wij"));
		},
	);
}

/** One of the strands of a column of water, from the floor to where its top opens. */
function strand(foot: number, top: Point, wide: number): Shape {
	return limb([[foot, 2], [foot * 0.7 + top[0] * 0.2, top[1] * 0.45], top], wide, wide * 0.8, DEEP);
}

/** A column of water that leaves the floor, opens at its top and falls apart, with the ring it soaks. */
function column(radius: number): Animation {
	let [width, height] = [radius * 2 + 12, Math.ceil(radius * 0.8 + 74)];
	let anchor = [width / 2, 72] as const;
	return animate(
		{ width, height, anchor, frames: 9, rate: 15, loops: false },
		WATER,
		(effect, frame) => {
			let share = frame / 8;
			let tall = [30, 52, 58, 56, 52, 40, 24, 8, 0][frame]!;
			let wide = radius * [0.24, 0.3, 0.32, 0.31, 0.28, 0.24, 0.18, 0.1, 0][frame]!;
			effect.mark(
				ball(
					0,
					0,
					radius * Math.min(1, 0.55 + share),
					radius * 0.66 * Math.min(1, 0.55 + share),
					"d",
				),
				ring(radius * Math.min(1, 0.5 + share * 0.9), 2.6, share > 0.6 ? "g" : "h", 0.66),
			);
			if (tall > 0) {
				let sway = (index: number): number => Math.sin(frame * 1.7 + index * 2.1) * 1.4;
				effect.draw(
					strand(-wide * 0.8, [-wide * 0.9 + sway(0), -tall * 0.86], wide * 0.5),
					strand(wide * 0.8, [wide * 0.9 + sway(1), -tall * 0.82], wide * 0.5),
					strand(0, [sway(2), -tall], wide * 0.74),
				);
				let crown = Math.min(1, frame / 2) * wide;
				if (tall > 20) {
					effect.draw(
						...[-1.35, -0.7, 0, 0.7, 1.35].map((side, index) =>
							ball(
								side * crown + sway(index),
								-tall + Math.abs(side) * crown * 0.42 + frame * 0.6,
								wide * 0.52,
								wide * 0.44,
								"wij",
							),
						),
					);
				}
				effect.mark(
					limb(
						[
							[-wide * 0.32, -2],
							[-wide * 0.3 + sway(3) * 0.4, -tall * 0.8],
						],
						0.9,
						0.7,
						"w",
					),
					limb(
						[
							[wide * 0.4, -tall * 0.14],
							[wide * 0.36 + sway(4) * 0.4, -tall * 0.6],
						],
						0.7,
						0.5,
						"i",
					),
				);
			}
			if (share < 0.8) {
				let foam = radius * 0.2 * (1.2 - share);
				effect.draw(
					...Array.from({ length: 8 }, (_, index) => {
						let [x, y] = around((index + 0.5) / 8, radius * (0.36 + share * 0.4), 0.5);
						return ball(
							x,
							y - foam * 0.4,
							foam * (0.8 + scatter(index, 63) * 0.5),
							foam * 0.8,
							"wij",
						);
					}).sort((one, other) => (one.box?.top ?? 0) - (other.box?.top ?? 0)),
				);
			}
			for (let index = 0; index < 12; index++) {
				let [out] = around(
					index * 0.382,
					radius * (0.3 + share * 0.7) * (0.5 + scatter(index, 64) * 0.5),
				);
				let fall = share * share * 60 * (0.6 + scatter(index, 65) * 0.7);
				let y = -46 * (0.5 + scatter(index, 66) * 0.6) + fall;
				if (y < radius * 0.4 && frame > 0) effect.draw(...drop([out, y], 1.5 + scatter(index, 67)));
			}
		},
	);
}

/** The bubbles of foam that ride a crest, by a line of places, each frame a little further. */
function foamOn(
	places: ReadonlyArray<Point>,
	size: number,
	frame: number,
	series: number,
): Shape[] {
	return places.map(([x, y], index) => {
		let beat = Math.sin((frame / 4 + scatter(index, series)) * Math.PI * 2);
		let grown = size * (0.8 + scatter(index, series + 1) * 0.4 + beat * 0.14);
		return ball(x, y + beat * 0.7, grown, grown * 0.86, "wwi");
	});
}

/** The wake behind a swell: streaks of foam on the floor. */
function wake(effect: Effect, frame: number, way: Point): void {
	for (let index = 0; index < 5; index++) {
		let along = 8 + ((frame * 3 + index * 5) % 12);
		let across = (index - 2) * 4.4;
		let at: Point = [-way[0] * along + way[1] * across, -way[1] * along * 0.8 + way[0] * across];
		effect.mark(ball(at[0], at[1], 3 - along * 0.1, 1.2, index % 2 === 0 ? "h" : "g"));
	}
}

/** A swell that goes to the right: a wall of water that climbs behind and curls over at its front. */
function sideOf(turn: 1 | -1): Animation {
	return animate(
		{ width: 64, height: 58, anchor: [32, 44], frames: 4, rate: 10, loops: true },
		WATER,
		(effect, frame) => {
			let to = (x: number, y: number): Point => [x * turn, y];
			let lift = Math.sin((frame / 4) * Math.PI * 2);
			let top = -31 - lift;
			effect.mark(ball(0, 4, 19, 10, "d"));
			wake(effect, frame, [turn, 0]);
			let back = [
				to(-20, 9),
				to(-17, 0),
				to(-12, -12),
				to(-6, -23),
				to(1, top),
				to(8, top - 1),
				to(14, top + 4),
				to(17, top + 11),
			];
			let front = [
				to(12, top + 9),
				to(8, top + 9),
				to(4.5, top + 14),
				to(4, -8),
				to(7, 2),
				to(14, 9),
			];
			effect.mark(flat([...back, ...front], "J"));
			effect.mark(
				flat(
					[
						to(-20, 9),
						to(-17, 0),
						to(-12, -12),
						to(-6, -23),
						to(1, top),
						to(6, top),
						to(-1, -16),
						to(-5, -4),
						to(-8, 9),
					],
					"j",
				),
				flat(
					[
						to(4.5, top + 14),
						to(8, top + 9),
						to(4, top + 6),
						to(-1, -14),
						to(-2, 2),
						to(3, 9),
						to(14, 9),
						to(7, 2),
						to(4, -8),
					],
					"K",
				),
			);
			for (let line = 0; line < 3; line++) {
				let from = 6 - ((frame * 2 + line * 6) % 18);
				effect.mark(
					limb(
						[to(-13 + line * 4, from), to(-9 + line * 4, from - 8), to(-3 + line * 3, from - 16)],
						0.5,
						0.6,
						"i",
					),
				);
			}
			effect.draw(
				...foamOn(
					[
						to(0, top + 1),
						to(5, top - 1),
						to(10, top),
						to(14.5, top + 4),
						to(17, top + 9),
						to(17, top + 14),
					],
					3,
					frame,
					80,
				),
			);
			effect.draw(...foamOn([to(4, 8), to(9, 9), to(14, 9), to(18, 7)], 3.2, frame, 82));
			effect.draw(
				...drop(to(19 + (frame % 2), top + 19 + frame * 3), 1.5),
				...drop(to(13, top + 17 + ((frame + 2) % 4) * 4), 1.3),
			);
		},
	);
}

/** A swell as wide as the gap to the next, so several side by side are a single crest: its face or its back. */
function crestOf(way: 1 | -1): Animation {
	return animate(
		{ width: 44, height: 58, anchor: [22, 44], frames: 4, rate: 10, loops: true },
		WATER,
		(effect, frame) => {
			let lift = Math.sin((frame / 4) * Math.PI * 2);
			let top = -25 - lift;
			let isFace = way > 0;
			wake(effect, frame, [0, way]);
			let wall: Point[] = [
				[-12, 5],
				[-15, -4],
				[-14, top + 7],
				[-9, top + 1],
				[0, top - 1],
				[9, top + 1],
				[14, top + 7],
				[15, -4],
				[12, 5],
				[0, 9],
			];
			effect.mark(flat(wall, isFace ? "J" : "j"));
			if (isFace) {
				effect.mark(
					flat(
						[
							[-14, top + 13],
							[-13, top + 6],
							[13, top + 6],
							[14, top + 13],
							[0, top + 17],
						],
						"K",
					),
					flat(
						[
							[-12, 5],
							[-15, -2],
							[0, -4],
							[15, -2],
							[12, 5],
							[0, 9],
						],
						"j",
					),
				);
			} else
				effect.mark(
					flat(
						[
							[-12, 5],
							[-15, -4],
							[0, -8],
							[15, -4],
							[12, 5],
							[0, 9],
						],
						"J",
					),
				);
			for (let line = 0; line < 4; line++) {
				let x = -10 + line * 6.6;
				let from = 4 - ((frame * 2.5 + line * 4) % 10);
				effect.mark(
					limb(
						[
							[x, from],
							[x + 0.6, from - 9],
						],
						0.6,
						0.4,
						"i",
					),
				);
			}
			let crest = [-12, -7, -2, 3, 8, 12.5].map((x): Point => [
				x,
				top + (isFace ? 3 : 0) + Math.abs(x) * 0.12,
			]);
			effect.draw(...foamOn(crest, isFace ? 3.6 : 2.8, frame, 84));
			if (!isFace) return;
			effect.draw(
				...foamOn(
					[
						[-11, 9],
						[-5, 10],
						[1, 9],
						[7, 10],
						[12, 9],
					],
					3.2,
					frame,
					86,
				),
			);
			effect.draw(
				...drop([-7, top + 12 + frame * 3], 1.4),
				...drop([6, top + 11 + ((frame + 2) % 4) * 3], 1.4),
			);
		},
	);
}

/** Pieces of a rock that broke, wet, which fly as far as asked. */
function shards(count: number, far: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = (index + scatter(index, series)) / count;
		let out = far * (0.25 + Math.sqrt(share) * 0.7) * (0.7 + scatter(index, series + 1) * 0.3);
		let [x, y] = around(turn, out, 0.7);
		let up = Math.sin(share * Math.PI) * 6 * scatter(index, series + 2);
		return splinter([x, y - up], turn, 3.6 * (1.1 - share * 0.5), 1.7, "e", "R");
	}).flat();
}

/** A rock with corners, by its middle, its size and how far it has turned. */
function boulder([x, y]: Point, size: number, turn: number): Shape[] {
	let corners = [1, 0.88, 1.05, 0.9, 1, 0.86, 0.98].map((far, index): Point => {
		let [across, down] = around(index / 7 + turn, size * far);
		return [x + across, y + down];
	});
	return [
		flat(corners, "R"),
		ball(x - size * 0.14, y - size * 0.18, size * 0.76, size * 0.68, "er"),
	];
}

/** The rock of a cyclops in the air, which turns and sheds the water of where he took it. */
const rockFlight = animate(
	{ width: 40, height: 26, anchor: [26, 13], frames: 4, rate: 10, loops: true },
	WET_STONE,
	(effect, frame) => {
		effect.mark(ball(-9, -1, 4, 3, "g"), ball(-15 + frame, 2, 2.4, 1.8, "g"));
		effect.draw(...boulder([0, 0], 9.6, frame / 28));
		let [x, y] = around(frame / 4 + 0.1, 4);
		effect.mark(
			limb(
				[
					[x - 2, y - 2],
					[x, y],
					[x + 1, y + 3],
				],
				0.6,
				0.5,
				"K",
			),
			ball(-3.6, -5, 2, 0.9, "w"),
		);
		for (let index = 0; index < 3; index++) {
			let back = ((frame + index * 1.3) % 4) * 3.2;
			effect.draw(ball(-10 - back, (index - 1) * 5.4, 1.4, 1.2, "ij"));
		}
	},
);

/** The rock of a cyclops where it breaks. */
const rockBreaks = animate(
	{ width: 48, height: 48, anchor: [24, 24], frames: 6, rate: 16, loops: false },
	WET_STONE,
	(effect, frame) => {
		let share = frame / 5;
		if (frame === 0) {
			effect.draw(...puffs(7, 8, 6, "wij"), ...boulder([0, 0], 9, 0.1));
			return;
		}
		effect.mark(ring(10 + share * 12, 2.4 * (1 - share) + 0.6, share > 0.6 ? "g" : "h", 0.7));
		effect.draw(...spray(9, 19, 9, share, 90));
		effect.draw(...shards(8, 19, share, 92));
	},
);

/** The splash of a huge foot: a wall of water that opens in a ring as far as it hurts. */
function stamp(radius: number): Animation {
	let [width, height] = [radius * 2 + 12, Math.ceil(radius * 1.4 + 34)];
	let anchor = [width / 2, height * 0.6] as const;
	return animate(
		{ width, height, anchor, frames: 8, rate: 14, loops: false },
		WET_STONE,
		(effect, frame) => {
			let share = frame / 7;
			let out = Math.min(1, 0.5 + share * 0.75);
			effect.mark(
				ball(0, 0, radius * out, radius * out * 0.6, share > 0.6 ? "D" : "d"),
				ring(radius * out, 3, share > 0.6 ? "g" : "h", 0.6),
			);
			if (share < 0.8) {
				let tall = Math.sin(Math.min(1, 0.25 + share) * Math.PI) * 9;
				effect.draw(
					...Array.from({ length: 10 }, (_, index) => {
						let [x, y] = around((index + 0.5) / 10, radius * out * 0.86, 0.6);
						let size =
							radius * 0.075 * (0.4 + out * 0.7) * (1.2 - share) * (0.8 + scatter(index, 94) * 0.5);
						return {
							y,
							shapes: [
								limb(
									[
										[x, y],
										[x * 1.05, y - tall],
									],
									size,
									size * 0.7,
									"ijJ",
								),
								ball(x * 1.05, y - tall, size * 1.1, size * 0.9, "wi"),
							],
						};
					})
						.sort((one, other) => one.y - other.y)
						.flatMap(({ shapes }) => shapes),
				);
			}
			effect.draw(...spray(16, radius * 0.95, 20, share, 95));
			if (frame < 5) effect.draw(...shards(5, radius * 0.6, share, 99));
		},
	);
}

/** The pool a cyclops climbs out of, which boils around whoever rises from it. */
const surfaces = animate(
	{ width: 84, height: 72, anchor: [42, 50], frames: 9, rate: 12, loops: false },
	WATER,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.1) * Math.PI);
		effect.mark(
			ball(
				0,
				0,
				14 + 20 * Math.min(1, share * 2),
				7 + 11 * Math.min(1, share * 2),
				share > 0.8 ? "D" : "d",
			),
			ring(16 + share * 20, 2, share > 0.6 ? "g" : "h", 0.5),
		);
		for (let index = 0; index < 11; index++) {
			let [x, y] = around(index / 11, 25, 0.5);
			let tall = open * (5 + scatter(index, 100) * 9);
			if (tall > 1.5)
				effect.draw(
					limb(
						[
							[x, y],
							[x * 1.12, y - tall],
						],
						3,
						1.4,
						"ijJ",
					),
					ball(x * 1.12, y - tall, 2.2, 1.8, "wi"),
				);
		}
		effect.draw(...spray(12, 34, 22, share, 101));
	},
);

/** What is left of a cyclops as he goes: he falls apart in water, and the pool closes. */
const sinks = animate(
	{ width: 84, height: 84, anchor: [42, 60], frames: 9, rate: 13, loops: false },
	WET_STONE,
	(effect, frame) => {
		let share = frame / 8;
		let pool = Math.min(1, 0.5 + share);
		effect.mark(
			ball(0, 0, 32 * pool, 18 * pool, share > 0.7 ? "D" : "d"),
			ring(32 * pool, 1.6, "g", 0.56),
		);
		if (share < 0.7) {
			let left = 1 - share / 0.7;
			effect.draw(
				ball(0, -14 * left, 15 * (0.7 + left * 0.3), 20 * left + 2, "ijJ"),
				...puffs(7, 13 + share * 8, 5.4 * (0.5 + left), "wij"),
			);
		}
		effect.draw(...spray(16, 36, 26, share, 105));
	},
);

/** What every spell of water shows. */
export const WATER_ANIMATIONS = {
	"water-jet": { flight, impact: splash(13, 5, 18) },
	geyser: {
		sign: bubbling(GEYSER.radius),
		"wide-sign": bubbling(GEYSER.wider),
		impact: column(GEYSER.radius),
		wide: column(GEYSER.wider),
	},
	"tidal-wave": {
		right: sideOf(1),
		left: sideOf(-1),
		down: crestOf(1),
		up: crestOf(-1),
		impact: splash(20, 6, 16),
	},
	cyclops: {
		rise: surfaces,
		flight: rockFlight,
		impact: rockBreaks,
		slam: stamp(STAMP.radius),
		falls: sinks,
	},
} as const;
