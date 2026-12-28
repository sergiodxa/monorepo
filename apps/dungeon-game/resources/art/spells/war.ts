/**
 * What the spells of war show: a cry that opens as a wave, a banner in the floor and the ground it covers, a
 * dread with a face, and somebody who comes with a standard and leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, patch, puffs, rays, ring, scatter } from "./effect";

/** The colors of war: the red of a banner, bronze, and the steel of a point. */
export const WAR: Palette = {
	o: "#2a0c18",
	w: "#ffffff",
	s: "#e8e0e8",
	m: "#a498b0",
	y: "#ffe090",
	Y: "#d89840",
	r: "#f05048",
	R: "#b02438",
	K: "#681428",
	b: "#a87848",
	B: "#684430",
	h: "#ffd8b8a0",
	g: "#f8685880",
	G: "#a8203870",
	d: "#e8404848",
	D: "#e8404828",
};

/** The keys a banner is drawn with: its cloth from light to shade, its border and its sign. */
interface Cloth {
	light: string;
	dark: string;
	trim: string;
}

/**
 * A long banner that hangs from a bar by its middle, with two tails and a sign of two crossed strokes. Its
 * `sway` moves the tails to a side.
 */
export function hanging(
	[x, y]: Point,
	size: number,
	sway: number,
	{ dark, light, trim }: Cloth,
): Shape[] {
	let at = (across: number, down: number): Point => [
		x + across * size + sway * (down / 15) ** 1.5,
		y + down * size,
	];
	return [
		flat([at(-6, 0), at(6, 0), at(6, 16), at(3, 12.5), at(0, 16), at(-3, 12.5), at(-6, 16)], light),
		flat([at(2, 0), at(6, 0), at(6, 16), at(3, 12.5), at(2, 13.6)], dark),
		flat([at(-6, 0), at(6, 0), at(6, 2), at(-6, 2)], trim),
		limb([at(-2.6, 4.4), at(2.6, 9.8)], 0.7 * size, 0.7 * size, trim),
		limb([at(2.6, 4.4), at(-2.6, 9.8)], 0.7 * size, 0.7 * size, trim),
	];
}

/** The same shapes, moved. */
function moved(shapes: ReadonlyArray<Shape>, [dx, dy]: Point): Shape[] {
	return shapes.map(
		(shape): Shape =>
			(x, y) =>
				shape(x - dx, y - dy),
	);
}

/** Sparks and scraps of red that fly from a middle and slow down. */
function scraps(count: number, far: number, share: number, series: number): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let out = Math.sqrt(share) * far * (0.6 + scatter(index, series) * 0.4);
		let [x, y] = around((index + scatter(index, series + 1) * 0.7) / count, out, 0.85);
		let size = 1.6 * (1.1 - share);
		return ball(x, y, size, size, index % 3 === 0 ? "y" : "r");
	});
}

/** The cry: arcs that leave the character to every side, each behind the other, and the dust they lift. */
const shout = animate(
	{ width: 112, height: 104, anchor: [56, 52], frames: 7, rate: 18, loops: false },
	WAR,
	(effect, frame) => {
		let share = (frame + 1) / 7;
		let far = 48 * Math.min(1, 0.35 + share * 0.65);
		let [front, behind] = [share > 0.7 ? "r" : "y", share > 0.55 ? "G" : "r"];
		if (frame < 3) effect.mark(ball(0, 0, 22 - frame * 5, 20 - frame * 5, frame === 0 ? "h" : "g"));
		if (share < 0.95) effect.mark(...puffs(14, far - 5, 5 * (1.15 - share), "gG", share));
		for (let wave = 0; wave < 3; wave++) {
			let radius = far - wave * 10;
			if (radius < 8 || share + wave * 0.12 > 1.04) continue;
			let key = wave === 0 ? front : behind;
			effect.mark(ring(radius, 3 - wave * 0.7 - share, key, 0.94, 8, wave * 0.06 + share * 0.05));
		}
		if (frame < 4)
			effect.mark(...rays(12, 10 + frame * 6, 26 + frame * 6, 2.2 - frame * 0.4, "y", 0.5));
		effect.mark(...scraps(16, 46, share, 91));
	},
);

/** The strength a cry leaves on the character: short red strokes that climb around them. */
const roused = animate(
	{ width: 40, height: 48, anchor: [20, 38], frames: 8, rate: 12, loops: true },
	WAR,
	(effect, frame) => {
		for (let index = 0; index < 6; index++) {
			let climb = (frame / 8 + scatter(index, 93)) % 1;
			let [x, y] = around(index / 6 + 0.08, 11.5, 0.4);
			let top = y - 3 - climb * 20;
			let long = 5 * Math.sin(climb * Math.PI);
			if (long < 0.6) continue;
			let key = "yrrRR"[Math.floor(climb * 5)]!;
			effect.mark(
				limb(
					[
						[x, top],
						[x, top - long],
					],
					0.9,
					0.4,
					key,
				),
			);
		}
	},
);

/** The pole of a banner in the floor, with its bar and its point, and the cloth that hangs from them. */
function planted(sway: number, lifted = 0): Shape[][] {
	let pole: Shape[] = [
		limb(
			[
				[0, 0],
				[0, -44],
			],
			1.1,
			1.1,
			"bB",
		),
		limb(
			[
				[-8, -39],
				[8, -39],
			],
			1,
			1,
			"yY",
		),
		ball(-8.4, -39, 1.5, 1.5, "yY"),
		ball(8.4, -39, 1.5, 1.5, "yY"),
		flat(
			[
				[-2.4, -44],
				[0, -51],
				[0, -44],
			],
			"s",
		),
		flat(
			[
				[0, -44],
				[0, -51],
				[2.4, -44],
			],
			"m",
		),
	];
	let cloth = hanging([0, -38.5], 1.32, sway, { light: "r", dark: "R", trim: "y" });
	return [moved(pole, [0, -lifted]), moved(cloth, [0, -lifted])];
}

/** A banner in the floor, which waves. */
const flag = animate(
	{ width: 40, height: 62, anchor: [20, 56], frames: 6, rate: 7, loops: true },
	WAR,
	(effect, frame) => {
		effect.mark(patch(4.4, "K", "K"));
		for (let part of planted(Math.sin((frame / 6) * Math.PI * 2) * 2.4)) effect.draw(...part);
	},
);

/** The ground a banner covers: a border of red with points that look inwards, and a light that turns. */
function covering(radius: number): Animation {
	let size = Math.ceil(radius) + 3;
	let points = Math.round(radius / 7.2);
	return animate(
		{ width: size * 2, height: size * 2, anchor: [size, size], frames: 8, rate: 8, loops: true },
		WAR,
		(effect, frame) => {
			let turned = frame / 8 / points;
			effect.mark(ball(0, 0, radius, radius, "D"));
			effect.mark(ring(radius, 1.4, "g"), ring(radius - 4, 1, "G", 1, points, turned));
			for (let index = 0; index < points; index++) {
				let turn = index / points;
				let tip = around(turn, radius - 11);
				effect.mark(
					flat([around(turn - 0.008, radius - 5), tip, around(turn + 0.008, radius - 5)], "g"),
				);
			}
			for (let index = 0; index < 10; index++) {
				let life = (frame / 8 + scatter(index, 95)) % 1;
				let [x, y] = around(scatter(index, 96), radius * (0.25 + scatter(index, 97) * 0.6));
				let bright = Math.sin(life * Math.PI);
				effect.mark(ball(x, y - life * 7, 1.1 * bright + 0.2, 1.1 * bright + 0.2, "h"));
			}
		},
	);
}

/** A banner that comes down on a place: the wave it sends and the stones it lifts. */
const driven = animate(
	{ width: 76, height: 76, anchor: [38, 42], frames: 6, rate: 16, loops: false },
	WAR,
	(effect, frame) => {
		let share = (frame + 1) / 6;
		if (frame < 2) effect.mark(...rays(9, 3, 26 - frame * 5, 2.4, frame === 0 ? "w" : "y", 0.25));
		effect.mark(
			ring(32 * Math.min(1, 0.4 + share * 0.6), 3 - share * 1.8, share > 0.6 ? "g" : "r", 0.94),
		);
		if (share < 0.95) effect.mark(...puffs(10, 12 + share * 12, 4.4 * (1.12 - share), "hg", share));
		effect.mark(...scraps(12, 30, share, 98));
	},
);

/** A face of dread: a brow that frowns, two eyes and a mouth that opens, at a size. */
function dread([x, y]: Point, size: number, open: number): { face: Shape[]; marks: Shape[] } {
	let at = (across: number, down: number): Point => [x + across * size, y + down * size];
	let horn = (side: number): Shape =>
		flat([at(side * 5, -9), at(side * 14, -20), at(side * 11.5, -5)], "R");
	let eye = (side: number): Shape =>
		flat([at(side * 2.4, -1.4), at(side * 9, -5.4), at(side * 8, 0.8), at(side * 4, 1.6)], "y");
	let jaw = 8 + open * 7;
	return {
		face: [
			horn(-1),
			horn(1),
			ball(x, y - 2 * size, 13 * size, 11 * size, "rRR"),
			flat([at(-10, 4), at(10, 4), at(6, jaw + 5), at(0, jaw + 8), at(-6, jaw + 5)], "R"),
		],
		marks: [
			eye(-1),
			eye(1),
			ball(x - 5.8 * size, y - 1.4 * size, 1.2 * size, 1.4 * size, "K"),
			ball(x + 5.8 * size, y - 1.4 * size, 1.2 * size, 1.4 * size, "K"),
			flat([at(-7, 6), at(7, 6), at(4.6, jaw + 2.6), at(0, jaw + 4.6), at(-4.6, jaw + 2.6)], "K"),
			...[-4.4, 0, 4.4].map((tooth) =>
				flat([at(tooth - 1.7, 6), at(tooth + 1.7, 6), at(tooth, 9.2)], "s"),
			),
		],
	};
}

/** The terror: a face that swells over the place as its wave opens, and goes out. */
const looming = animate(
	{ width: 116, height: 112, anchor: [58, 60], frames: 10, rate: 14, loops: false },
	WAR,
	(effect, frame) => {
		let share = (frame + 1) / 10;
		let far = 50 * Math.min(1, 0.3 + share * 1.1);
		effect.mark(ball(0, 0, far, far * 0.94, share > 0.75 ? "D" : "d"));
		effect.mark(ring(far, 2.8 - share * 1.4, share > 0.7 ? "g" : "r", 0.94, 14, share * 0.12));
		for (let index = 0; index < 12; index++) {
			let [x, y] = around((index + 0.5) / 12, far - 7, 0.94);
			let out = around((index + 0.5) / 12, far - 16, 0.94);
			effect.mark(limb([[x, y], out], 1.9 * (1.1 - share), 0.3, "G"));
		}
		if (share > 0.86) {
			effect.mark(...scraps(14, 30, share, 99));
			return;
		}
		let grown = 0.55 + Math.min(1, share * 1.9) * 0.75;
		let { face, marks } = dread([0, -8 - share * 8], grown, Math.min(1, share * 2.2));
		if (share > 0.7) effect.mark(...face);
		else effect.draw(...face);
		effect.mark(...marks);
	},
);

/** What hangs over whoever is afraid: a small pale face with its mouth open, that shakes, and its sweat. */
const fright = animate(
	{ width: 26, height: 22, anchor: [13, 17], frames: 4, rate: 11, loops: true },
	WAR,
	(effect, frame) => {
		let x = [-0.75, 0.25, 0.75, -0.25][frame]!;
		effect.draw(ball(x, -7, 5.2, 5, "ssm"), ball(x, -3.6, 3.4, 2.8, "sm"));
		effect.mark(
			ball(x - 2.1, -7.6, 1.2, 1.6, "K"),
			ball(x + 2.1, -7.6, 1.2, 1.6, "K"),
			ball(x, -3.4, 1.3, 1.7, "K"),
		);
		let fallen = (frame / 4) * 3;
		for (let side of [-1, 1]) {
			effect.mark(
				limb(
					[
						[side * 8, -11 + fallen],
						[side * 9, -8.6 + fallen],
					],
					0.8,
					1.1,
					"h",
				),
			);
		}
	},
);

/** Somebody with a standard who comes: a light from the floor, and a banner that opens in it. */
const rise: Animation = animate(
	{ width: 76, height: 86, anchor: [38, 70], frames: 9, rate: 12, loops: false },
	WAR,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		let wide = Math.min(1, share * 2.4);
		effect.mark(ball(0, 0, 23 * wide + 1, 10 * wide + 0.5, "d"));
		effect.mark(
			ring(25, 1.8, share > 0.75 ? "g" : "r", 0.45, 8, share * 0.3),
			ring(18, 1.2, share > 0.75 ? "G" : "y", 0.45, 8, -share * 0.3),
		);
		for (let index = 0; index < 8; index++) {
			let [x, y] = around(index / 8 + 0.06, 20, 0.45);
			let tall = open * (18 + scatter(index, 101) * 30);
			effect.mark(
				limb(
					[
						[x, y],
						[x, y - tall],
					],
					1.5 * open + 0.2,
					0.3,
					index % 2 === 0 ? "g" : "h",
				),
			);
		}
		if (share > 0.1 && share < 0.8) {
			let drop = (1 - Math.min(1, share * 1.8)) * 14;
			for (let part of planted(Math.sin(share * 9) * 3, drop)) effect.mark(...part);
		}
	},
);

/** Somebody with a standard who goes: the cloth comes apart in scraps that the air takes. */
const falls: Animation = animate(
	{ width: 76, height: 76, anchor: [38, 60], frames: 9, rate: 13, loops: false },
	WAR,
	(effect, frame) => {
		let share = frame / 8;
		if (frame < 3)
			effect.mark(ball(0, -14, 11 - frame * 3, 15 - frame * 4, frame === 0 ? "h" : "g"));
		effect.mark(
			ring(8 + share * 18, 1.6 * (1.1 - share), share > 0.6 ? "G" : "r", 0.45, 7, share * 0.2),
		);
		for (let index = 0; index < 13; index++) {
			if (share > 0.65 && index % 3 === frame % 3) continue;
			let away = (scatter(index, 103) - 0.5) * 60 * share;
			let lift = -8 - scatter(index, 104) * 28 - share * 12 + share * share * 22;
			let turn = scatter(index, 105) * Math.PI + share * 7;
			let size = 3.4 * (1.15 - share * 0.8);
			let [dx, dy] = [Math.cos(turn) * size, Math.sin(turn) * size * 0.6];
			effect.draw(
				flat(
					[
						[away - dx, lift - dy],
						[away + dy, lift - dx * 0.5],
						[away + dx, lift + dy],
						[away - dy, lift + dx * 0.5],
					],
					"yrR"[index % 3]!,
				),
			);
		}
	},
);

/** What every spell of war shows. */
export const WAR_ANIMATIONS = {
	"battle-cry": { impact: shout, roused },
	banner: { flag, area: covering(58), wide: covering(76), impact: driven },
	terror: { impact: looming, sign: fright },
	"standard-bearer": { rise, falls },
} as const;
