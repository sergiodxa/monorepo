/**
 * What the illusions show: a figure put together out of rose light, the one that comes apart in smoke, the
 * cloak of the invisibility, and the whirl that turns heads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball } from "../creatures/figure";

import type { Animation } from "./effect";

import { animate, around, puffs, rays, ring, scatter } from "./effect";

/** The colors of illusion: rose light, and the cold green of a mirror that gives it back. */
export const ILLUSION: Palette = {
	o: "#3a1030",
	w: "#ffffff",
	p: "#ffa0d0",
	P: "#ec5ca4",
	V: "#9c2c74",
	K: "#54184a",
	c: "#a8fff0",
	C: "#40c0bc",
	h: "#ffd8ec90",
	g: "#ff8cc878",
	G: "#c0408060",
	d: "#e8509850",
	D: "#e8509828",
};

/** A light of four points, as those a mirror throws. */
function glint(x: number, y: number, size: number, key: string): Shape {
	return (across, down) => {
		let [dx, dy] = [Math.abs(across - x), Math.abs(down - y)];
		return Math.sqrt(dx) + Math.sqrt(dy) < Math.sqrt(size) ? key : null;
	};
}

/** Arms that turn around a middle, wider further out and gone at the edge. */
function whirl(radius: number, arms: number, turn: number, keys: readonly [string, string]): Shape {
	return (x, y) => {
		let far = Math.hypot(x, y) / radius;
		if (far > 1 || far < 0.06) return null;
		let along = (Math.atan2(y, x) / (Math.PI * 2)) * arms + far * 1.7 - turn;
		let share = ((along % 1) + 1) % 1;
		if (share < 0.16) return keys[0];
		return share < 0.42 ? keys[1] : null;
	};
}

/** A figure put together: rings climb from the floor, and glints close on where it stands. */
function gathering(size: number): Animation {
	return animate(
		{
			frames: 9,
			rate: 13,
			loops: false,
			width: size * 3,
			height: size * 3,
			anchor: [size * 1.5, size * 2.3],
		},
		ILLUSION,
		(effect, frame) => {
			let share = frame / 8;
			for (let step = 0; step < 3; step++) {
				let climb = share * 1.5 - step * 0.2;
				if (climb < 0 || climb > 1) continue;
				let band = ring(size * (0.75 - climb * 0.25), 1.6, step === 1 ? "c" : "P", 0.4);
				effect.mark((x, y) => band(x, y + climb * size * 1.35));
			}
			for (let spark = 0; spark < 9; spark++) {
				let [x, y] = around(spark / 9 + share * 0.3, size * 1.2 * (1 - share));
				let grown = 1.5 + scatter(spark, 2) * 3 * (1 - share * 0.6);
				effect.mark(glint(x, y - size * 0.65, grown, spark % 3 === 0 ? "c" : "p"));
			}
			if (frame > 5) effect.mark(glint(0, -size * 0.65, 12 - (frame - 6) * 3, "w"));
		},
	);
}

/** An illusion that comes apart: rose smoke that opens and climbs, with the glints of a broken mirror. */
const VANISHES: Animation = animate(
	{ frames: 8, rate: 14, loops: false, width: 52, height: 52, anchor: [26, 38] },
	ILLUSION,
	(effect, frame) => {
		let share = frame / 7;
		if (share < 0.8) {
			let tones = share > 0.55 ? "gG" : "pPV";
			let clouds = puffs(7, 4 + share * 13, 6.5 * (1 - share * 0.7), tones, share * 0.4);
			let up = clouds.map(
				(cloud): Shape =>
					(x, y) =>
						cloud(x, y + 11 + share * 7),
			);
			if (share > 0.55) effect.mark(...up);
			else effect.draw(...up);
		}
		for (let piece = 0; piece < 8; piece++) {
			let [x, y] = around(piece / 8 + 0.06, 6 + share * 17);
			effect.mark(glint(x, y - 11, 4 * (1 - share * 0.75), piece % 2 === 0 ? "c" : "w"));
		}
	},
);

/** A burst of rose light as wide as the place it hurts. */
function bursting(radius: number): Animation {
	let size = Math.ceil(radius * 2.3 + 8);
	return animate(
		{ frames: 7, rate: 15, loops: false, width: size, height: size, anchor: [size / 2, size / 2] },
		ILLUSION,
		(effect, frame) => {
			let share = (frame + 1) / 7;
			let wide = radius * Math.min(1, 0.35 + share * 0.8);
			if (share < 0.75) {
				effect.draw(
					...puffs(9, wide * 0.68, radius * 0.26 * (1.1 - share * 0.6), "pPV", share * 0.3),
				);
				effect.mark(ball(0, 0, wide * 0.5 * (1 - share), wide * 0.5 * (1 - share), "h"));
			}
			effect.mark(ring(wide, 1.8, share > 0.7 ? "g" : "c", 1, share > 0.5 ? 10 : 0, share * 0.4));
			if (frame === 0) effect.mark(...rays(7, 0, wide, 1.6, "w", 0.3));
		},
	);
}

/** A cloak of light that rises around the character and closes over their head. */
const CLOAK: Animation = animate(
	{ frames: 9, rate: 15, loops: false, width: 44, height: 52, anchor: [22, 40] },
	ILLUSION,
	(effect, frame) => {
		let share = frame / 8;
		let top = share * 34;
		for (let fold = 0; fold < 3; fold++) {
			let height = Math.max(0, top - fold * 5);
			let band = ring(13 * (1 - (height / 36) ** 3) + 2, 1.5, fold === 0 ? "w" : "c", 0.4);
			if (share < 0.95) effect.mark((x, y) => band(x, y + height));
		}
		for (let spark = 0; spark < 8; spark++) {
			let climb = (share + scatter(spark, 1)) % 1;
			let x = (scatter(spark, 4) - 0.5) * 24;
			effect.mark(glint(x, -climb * 30, 3.4 * (1 - share * 0.6), spark % 2 === 0 ? "c" : "p"));
		}
	},
);

/** The whirl that opens as a confusion lands. */
const TURNS: Animation = animate(
	{ frames: 11, rate: 16, loops: false, width: 100, height: 100, anchor: [50, 50] },
	ILLUSION,
	(effect, frame) => {
		let share = frame / 10;
		let wide = 46 * Math.min(1, 0.3 + share * 1.4);
		let isFading = share > 0.6;
		effect.mark(whirl(wide, 3, share * 1.6, isFading ? ["g", "D"] : ["p", "d"]));
		effect.mark(ring(wide, 1.8, isFading ? "g" : "P", 1, isFading ? 12 : 0, share));
		for (let spark = 0; spark < 10; spark++) {
			let [x, y] = around(spark / 10 - share * 0.4, wide * (0.35 + scatter(spark, 5) * 0.6));
			effect.mark(glint(x, y, 6 * (1 - share), spark % 2 === 0 ? "c" : "w"));
		}
	},
);

/** The whirl that stays on the floor. */
function staying(radius: number): Animation {
	let size = radius * 2 + 4;
	return animate(
		{ frames: 8, rate: 10, loops: true, width: size, height: size, anchor: [size / 2, size / 2] },
		ILLUSION,
		(effect, frame) => {
			effect.mark(
				whirl(radius, 4, frame / 8, ["d", "D"]),
				ring(radius, 1.2, "g", 1, 16, -frame / 128),
			);
			for (let spark = 0; spark < 7; spark++) {
				let [x, y] = around(scatter(spark, 1), radius * (0.2 + scatter(spark, 2) * 0.7));
				let shine = Math.abs(Math.sin(((frame + spark * 3) / 8) * Math.PI));
				effect.mark(glint(x, y, 4.5 * shine, spark % 2 === 0 ? "c" : "p"));
			}
		},
	);
}

/** What turns over the head of whoever takes a friend for a foe. */
const DIZZY: Animation = animate(
	{ frames: 8, rate: 12, loops: true, width: 24, height: 14, anchor: [12, 7] },
	ILLUSION,
	(effect, frame) => {
		for (let spark = 0; spark < 3; spark++) {
			let [x, y] = around((spark + frame / 8) / 3, 8, 0.4);
			effect.draw(ball(x, y, 2, 2, spark === 0 ? "c" : "p"));
			effect.mark(ball(x - 0.5, y - 0.5, 0.7, 0.7, "w"));
		}
	},
);

/** What every spell of illusion shows. */
export const ILLUSION_ANIMATIONS = {
	decoy: { rise: gathering(18), falls: VANISHES, explosion: bursting(36) },
	invisibility: { impact: CLOAK },
	confusion: { impact: TURNS, area: staying(46), wide: staying(62), sign: DIZZY },
	double: { rise: gathering(24), falls: VANISHES, impact: bursting(12), explosion: bursting(42) },
} as const;
