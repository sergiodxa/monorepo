/**
 * The spells of metal: a nail with a square head, a chain laid link by link behind its hook, the lines of a magnet
 * that run to its middle, the plates that shut on it, and the scrap a beast of iron is put together from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { CLAMP, MAGNET } from "~/app/services/game/magic/branches/metal/balance";

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, curve, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, puffs, rays, ring, scatter } from "./effect";

/** The colors of metal: polished steel down to dark iron, the red of a magnet, and the pale sparks of a blow. */
export const METAL: Palette = {
	o: "#1d1e30",
	w: "#ffffff",
	s: "#dce6f4",
	m: "#96a6c4",
	M: "#56648a",
	k: "#30364e",
	r: "#f05848",
	R: "#a02840",
	y: "#fff0b0",
	h: "#ffffff90",
	g: "#a8c8ff70",
	G: "#6888d050",
	d: "#a8c8ff38",
	D: "#a8c8ff20",
	u: "#c8c0b8a0",
	U: "#8c847c70",
};

/** The length of a piece of chain, in units, which is two links: it repeats after it. */
export const CHAIN_PIECE = 14;

/** Sparks that fly off a blow on metal, each as a short line. */
function sparks(count: number, from: number, to: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = (index + scatter(index, series) * 0.8) / count;
		let far = from + (to - from) * Math.sqrt(share) * (0.6 + scatter(index, series + 1) * 0.4);
		return limb(
			[around(turn, far * 0.72), around(turn, far)],
			0.5,
			1.1 * (1.1 - share),
			index % 3 === 0 ? "w" : "y",
		);
	});
}

/** A nail that flies to the right, with the air it cuts behind it. */
const nail = animate(
	{ width: 38, height: 14, anchor: [28, 7], frames: 4, rate: 20, loops: true },
	METAL,
	(effect, frame) => {
		let shake = frame % 2 === 0 ? 1 : -1;
		effect.mark(
			limb(
				[
					[-13, 0],
					[-26, 0],
				],
				1.6,
				0.3,
				"g",
			),
			limb(
				[
					[-13, shake * 3],
					[-20 - frame, shake * 3],
				],
				0.7,
				0.3,
				"h",
			),
			limb(
				[
					[-12, -shake * 3.4],
					[-17, -shake * 3.4],
				],
				0.6,
				0.3,
				"g",
			),
		);
		effect.draw(
			flat(
				[
					[-8, -2],
					[5, -1.6],
					[10, 0],
					[5, 1.6],
					[-8, 2],
				],
				"m",
			),
			flat(
				[
					[-8, -2],
					[5, -1.6],
					[10, 0],
					[-8, -0.3],
				],
				"s",
			),
			flat(
				[
					[-10.5, -4],
					[-8, -4],
					[-8, 4],
					[-10.5, 4],
				],
				"M",
			),
			flat(
				[
					[-10.5, -4],
					[-8, -4],
					[-8, -1],
					[-10.5, -1],
				],
				"s",
			),
		);
	},
);

/** The blow of a point on something hard, of a size. */
function prick(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 5, rate: 22, loops: false },
		METAL,
		(effect, frame) => {
			let share = frame / 4;
			if (frame < 2) effect.mark(...rays(4, 0, radius * (0.9 - share), radius * 0.16, "w", 0.125));
			effect.mark(
				...rays(
					8,
					radius * share * 0.6,
					radius * (0.5 + share * 0.45),
					1.2 * (1.1 - share),
					"s",
					0.06,
				),
				...sparks(7, radius * 0.2, radius, share, 41),
			);
			if (frame < 3)
				effect.mark(ball(0, 0, radius * (0.34 - share * 0.3), radius * (0.34 - share * 0.3), "w"));
		},
	);
}

/** A closed link seen from its front, around a place. */
function link([x, y]: Point, long: number, tall: number): Shape[] {
	let inside = (column: number, row: number): boolean =>
		((column - x) / (long - 1.7)) ** 2 + ((row - y) / (tall - 1.7)) ** 2 < 1;
	let outer = ball(x, y, long, tall, "smM");
	return [(column, row) => (inside(column, row) ? null : outer(column, row))];
}

/** A piece of a chain to the right from its left end: a link from its front and one from its edge. */
const links = animate(
	{ width: CHAIN_PIECE + 4, height: 12, anchor: [2, 6], frames: 2, rate: 14, loops: true },
	METAL,
	(effect, frame) => {
		let shake = frame === 0 ? 0.3 : -0.3;
		effect.draw(...link([3.5, shake], 5, 3.4));
		effect.draw(
			limb(
				[
					[7, -shake],
					[14, -shake],
				],
				1.5,
				1.5,
				"smM",
			),
		);
		effect.mark(
			limb(
				[
					[8, -shake - 0.7],
					[12, -shake - 0.7],
				],
				0.4,
				0.4,
				"w",
			),
		);
	},
);

/** The hook of a chain, which points to the right: open on its way, and shut on whoever it caught. */
function claw(isShut: boolean): Animation {
	return animate(
		{ width: 26, height: 24, anchor: [12, 12], frames: 2, rate: 12, loops: true },
		METAL,
		(effect, frame) => {
			let open = (isShut ? 3.4 : 7.4) + frame * 0.6;
			for (let side of [-1, 1]) {
				effect.draw(
					limb(
						curve([
							[-3, 0],
							[1.5, side * open * 0.95],
							[7, side * open * 0.8],
							[10, side * (open * 0.2 + (isShut ? 0 : 1))],
						]),
						2,
						0.5,
						"smM",
					),
				);
			}
			effect.draw(ball(-3.4, 0, 3.4, 3.4, "smM"));
			effect.mark(ball(-3.6, -0.4, 1.3, 1.3, "r"));
		},
	);
}

/** The lines of a magnet on the floor, which run to its middle and close in as it draws. */
function field(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 6);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 8, rate: 16, loops: true },
		METAL,
		(effect, frame) => {
			let turn = frame / 8;
			effect.mark(ball(0, 0, radius, radius, "D"));
			effect.mark(ring(radius - 0.8, 1.4, "g", 1, 14, turn / 14));
			for (let index = 0; index < 3; index++) {
				let near = 1 - ((index / 3 + turn) % 1);
				effect.mark(ring(radius * (0.12 + near * 0.86), 1 + near, near > 0.8 ? "D" : "G"));
			}
			for (let index = 0; index < 12; index++) {
				let near = 1 - ((scatter(index, 43) + turn) % 1);
				let bend = (index % 2 === 0 ? 1 : -1) * 0.035;
				let at = (share: number): Point =>
					around(index / 12 + bend * Math.sin(share * Math.PI), radius * share);
				let start = 0.14 + near * 0.72;
				effect.mark(
					limb([at(start), at(start + 0.06), at(start + 0.13)], 1.3, 0.4, near > 0.7 ? "g" : "h"),
				);
			}
		},
	);
}

/** The magnet itself, which hangs over the middle with its poles down and shakes with what it draws. */
const magnet = animate(
	{ width: 34, height: 40, anchor: [17, 34], frames: 4, rate: 14, loops: true },
	METAL,
	(effect, frame) => {
		let lean = [0, 0.7, 0, -0.7][frame]!;
		let y = -21 + (frame % 2);
		let half = (side: number): Point[] =>
			curve([
				[lean, y - 8],
				[side * 8 + lean, y - 4],
				[side * 9 + lean, y + 4],
				[side * 9, y + 6],
			]);
		effect.draw(limb(half(-1), 3.6, 3.6, "rrR"), limb(half(1), 3.6, 3.6, "rRR"));
		for (let side of [-1, 1]) {
			effect.draw(
				flat(
					[
						[side * 9 - 3.8, y + 6],
						[side * 9 + 3.8, y + 6],
						[side * 9 + 3.8, y + 12],
						[side * 9 - 3.8, y + 12],
					],
					"s",
				),
			);
			effect.mark(
				flat(
					[
						[side * 9 + 1, y + 6],
						[side * 9 + 3.6, y + 6],
						[side * 9 + 3.6, y + 11.6],
						[side * 9 + 1, y + 11.6],
					],
					"m",
				),
			);
			effect.mark(ring(0, 0, "w"));
		}
		effect.mark(
			limb(
				curve([
					[lean - 1, y - 9.4],
					[lean - 7, y - 6.5],
					[lean - 9.6, y],
				]),
				0.9,
				0.5,
				"w",
			),
		);
		for (let index = 0; index < 3; index++) {
			let up = (index / 3 + frame / 4) % 1;
			let side = index % 2 === 0 ? -1 : 1;
			effect.mark(
				ball(side * (3 + scatter(index, 45) * 5), y + 28 - up * 14, 1 - up * 0.4, 1, "h"),
			);
		}
	},
);

/** The plates that shut on whoever a magnet has drawn, and the blow they give, of a radius. */
function clash(radius: number): Animation {
	let size = Math.ceil(radius * 2 + 8);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames: 7, rate: 18, loops: false },
		METAL,
		(effect, frame) => {
			let share = frame / 6;
			let open = 0.45 + Math.sqrt(share) * 0.55;
			effect.mark(
				ball(0, 0, radius * open, radius * open, share < 0.5 ? "d" : "D"),
				ring(radius * open, 3.2 * (1.1 - share) + 0.6, share < 0.7 ? "g" : "G"),
				ring(radius * open - 1, 1.4 * (1.1 - share) + 0.4, share < 0.7 ? "w" : "h"),
			);
			effect.mark(...sparks(14, radius * 0.2, radius * 0.96, share, 47));
			if (frame < 2) {
				for (let side of [0, 0.5]) {
					let apart = frame === 0 ? radius * 0.3 : 0;
					let [across, down] = around(side, apart);
					let jaw = Array.from({ length: 7 }, (_, step): Point => {
						let [x, y] = around(side - 0.2 + (step / 6) * 0.4, radius * 0.5);
						return [x + across, y + down];
					});
					effect.draw(limb(jaw, radius * 0.13, radius * 0.13, "smM"));
					effect.mark(...jaw.map(([x, y]) => ball(x, y, 1, 1, "w")));
				}
				if (frame === 1) effect.mark(...rays(8, 0, radius * 0.4, radius * 0.1, "w", 0.06));
				return;
			}
			let shards = 6;
			for (let index = 0; index < shards; index++) {
				let far = radius * (0.24 + share * 0.5);
				let [x, y] = around((index + 0.5) / shards, far);
				let turn = ((index + 0.5) / shards) * Math.PI * 2 + share * 1.6;
				let long = radius * 0.24 * (1.12 - share * 0.8);
				let corner = (along: number, across: number): Point => [
					x + Math.cos(turn) * along * long - Math.sin(turn) * across * long,
					y + Math.sin(turn) * along * long + Math.cos(turn) * across * long,
				];
				if (frame > 5) continue;
				effect.draw(
					flat([corner(-1.1, 0), corner(0.3, -0.8), corner(1, 0), corner(0.3, 0.8)], "m"),
					flat([corner(-1.1, 0), corner(0.3, -0.8), corner(1, 0)], "s"),
				);
			}
			if (frame < 3) {
				effect.mark(
					...rays(8, 0, radius * (0.6 - share * 0.5), radius * 0.12, "w", 0.06),
					ball(0, 0, radius * (0.3 - share * 0.3), radius * (0.3 - share * 0.3), "w"),
				);
			}
		},
	);
}

/** Plates and rivets that come up from the floor and fit together, and the heat of the last blow. */
const rise = animate(
	{ width: 70, height: 66, anchor: [35, 50], frames: 9, rate: 12, loops: false },
	METAL,
	(effect, frame) => {
		let share = frame / 8;
		let grown = Math.min(1, share * 2.4 + 0.2);
		effect.mark(
			ball(0, 0, 28 * grown, 13 * grown, "D"),
			ring(28 * grown, 1.6, share > 0.75 ? "G" : "g", 0.46, 9, share * 0.3),
		);
		for (let index = 0; index < 9; index++) {
			let near = Math.min(1, Math.max(0, share * 1.5 - scatter(index, 51) * 0.3));
			if (near >= 1) continue;
			let from = around(index / 9, 27, 0.46);
			let to: Point = [(scatter(index, 52) - 0.5) * 26, -8 - scatter(index, 53) * 16];
			let x = from[0] + (to[0] - from[0]) * near;
			let y = from[1] + (to[1] - from[1]) * near - Math.sin(near * Math.PI) * 16;
			let half = 3 + scatter(index, 54) * 2;
			let lean = (scatter(index, 56) - 0.5) * 5;
			let plate = curve([
				[x - half * 1.3, y + lean],
				[x, y - half * 0.7],
				[x + half * 1.3, y - lean],
			]);
			effect.draw(limb(plate, 2.4, 2.4, index % 2 === 0 ? "smM" : "ssm"));
			effect.mark(ball(plate[1]![0], plate[1]![1], 0.8, 0.8, "k"));
			effect.mark(ball(plate.at(-2)![0], plate.at(-2)![1], 0.8, 0.8, "k"));
		}
		if (share > 0.55) {
			let late = (share - 0.55) / 0.45;
			effect.mark(
				...sparks(12, 4, 30, late, 55).map(
					(shape): Shape =>
						(x, y) =>
							shape(x, y + 14),
				),
			);
		}
	},
);

/** A beast of iron that comes apart: its plates fall around it, and the dust they lift. */
const falls = animate(
	{ width: 70, height: 60, anchor: [35, 44], frames: 8, rate: 14, loops: false },
	METAL,
	(effect, frame) => {
		let share = frame / 7;
		if (share < 0.8) {
			effect.mark(
				...puffs(7, 10 + share * 14, 5 * (1.1 - share), "uUU").map(
					(shape): Shape =>
						(x, y) =>
							shape(x, y * 1.8),
				),
			);
		}
		for (let index = 0; index < 10; index++) {
			let [x, floor] = around((index + scatter(index, 57) * 0.6) / 10, 6 + share * 20, 0.46);
			let y =
				floor -
				Math.max(0, Math.sin(Math.min(1, share * 1.25) * Math.PI)) * (10 + scatter(index, 58) * 14);
			let half = 2 + scatter(index, 59) * 2.4;
			if (share === 1 && index % 2 === 0) continue;
			effect.draw(
				flat(
					[
						[x - half, y],
						[x, y - half],
						[x + half, y + half * 0.2],
						[x + half * 0.2, y + half],
					],
					index % 3 === 0 ? "s" : "m",
				),
			);
		}
	},
);

/** A cloud of dust a run leaves behind. */
const dust = animate(
	{ width: 26, height: 22, anchor: [13, 14], frames: 5, rate: 15, loops: false },
	METAL,
	(effect, frame) => {
		let share = frame / 4;
		effect.mark(
			ball(-4 - share * 3, -share * 3, 4.6 * (1 - share * 0.6), 4 * (1 - share * 0.6), "uuU"),
			ball(4 + share * 3, -1 - share * 4, 4 * (1 - share * 0.5), 3.6 * (1 - share * 0.5), "uUU"),
			ball(0, 1 - share * 2, 3.6 * (1 - share * 0.6), 3 * (1 - share * 0.6), "u"),
		);
	},
);

/** What every spell of metal shows. */
export const METAL_ANIMATIONS = {
	nail: { flight: nail, impact: prick(12) },
	chains: { area: links, hook: claw(false), shut: claw(true), impact: prick(15) },
	magnet: {
		area: field(MAGNET.radius),
		wide: field(MAGNET.wider),
		body: magnet,
		impact: clash(CLAMP.radius),
		explosion: clash(CLAMP.wider),
	},
	"iron-beast": { rise, falls, dust },
} as const;
