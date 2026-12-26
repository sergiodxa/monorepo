/**
 * What nature shows: grass and leaves that turn around an animal as it comes, the leaves it goes away in,
 * and what its blows leave on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import { animate, around, ring, scatter } from "./effect";

/** The colors of nature: new leaves in the sun, the bark under them and the gold of their flowers. */
export const NATURE: Palette = {
	o: "#1e3018",
	w: "#ffffff",
	i: "#ecffb8",
	j: "#b4ec60",
	J: "#64b03c",
	K: "#38702c",
	r: "#b0804c",
	R: "#6c4830",
	y: "#ffe27a",
	h: "#f0ffc890",
	g: "#b4ec6070",
	d: "#64b03c50",
	D: "#64b03c2c",
};

/** A leaf by its middle, its angle in turns and half of its length, with a vein of light. */
function leaf(x: number, y: number, turn: number, long: number, key: string): Shape[] {
	let [dx, dy] = around(turn, long);
	let [sx, sy] = [-dy * 0.5, dx * 0.5];
	return [
		flat(
			[
				[x - dx, y - dy],
				[x + sx, y + sy],
				[x + dx, y + dy],
				[x - sx, y - sy],
			],
			key,
		),
		limb(
			[
				[x - dx * 0.6, y - dy * 0.6],
				[x + dx * 0.6, y + dy * 0.6],
			],
			0.3,
			0.3,
			"i",
		),
	];
}

/** The color of a leaf of many: one in some is a petal, and the rest take turns in two greens. */
function tintOf(index: number, petals: number): string {
	if (index % petals === 0) return "y";
	return index % 2 === 0 ? "j" : "J";
}

/** Blades of grass that grow in a circle and bend back. */
function grass(effect: Effect, wide: number, grown: number): void {
	for (let blade = 0; blade < 11; blade++) {
		let [x, y] = around(blade / 11 + 0.03, wide, 0.45);
		let tall = (3 + scatter(blade, 3) * 4) * grown;
		if (tall < 0.8) continue;
		let lean = (scatter(blade, 5) - 0.5) * 4;
		effect.mark(
			limb(
				[
					[x, y],
					[x + lean * 0.4, y - tall * 0.6],
					[x + lean, y - tall],
				],
				0.9,
				0.3,
				blade % 2 === 0 ? "j" : "J",
			),
		);
	}
}

/** The grass grows in a circle and leaves climb around whoever comes. */
export function coming(size: number): Animation {
	let [width, height] = [Math.ceil(size * 2.8), Math.ceil(size * 3)];
	let anchor = [width / 2, height * 0.72] as const;
	return animate(
		{ frames: 10, rate: 13, loops: false, width, height, anchor },
		NATURE,
		(effect, frame) => {
			let share = frame / 9;
			let open = Math.sin(Math.min(1, share * 1.1) * Math.PI);
			let wide = size * (0.55 + 0.4 * Math.min(1, share * 2.2));
			effect.mark((x, y) => (Math.hypot(x, y / 0.45) < wide * open ? "D" : null));
			effect.mark(ring(wide, 1.4, share > 0.7 ? "g" : "j", 0.45, share > 0.5 ? 9 : 0, share));
			grass(effect, wide * 0.94, open);
			for (let index = 0; index < 9; index++) {
				let climbs = Math.min(1, Math.max(0, share * 1.5 - scatter(index, 1) * 0.45));
				if (climbs <= 0 || climbs >= 1) continue;
				let [x, y] = around(index / 9 + climbs * 0.9, wide * (1 - climbs * 0.45), 0.45);
				let turn = scatter(index, 2) + climbs * 1.4;
				effect.draw(...leaf(x, y - climbs * size * 1.5, turn, 2.6, tintOf(index, 4)));
			}
		},
	);
}

/** An animal that goes back to the wood: its shape turns into leaves, which the wind takes. */
export function leaving(size: number): Animation {
	let [width, height] = [Math.ceil(size * 3.2), Math.ceil(size * 3)];
	return animate(
		{ frames: 10, rate: 13, loops: false, width, height, anchor: [width / 2, height * 0.8] },
		NATURE,
		(effect, frame) => {
			let share = frame / 9;
			if (share < 0.35)
				effect.mark(ball(0, -size * 0.45, size * 0.6 * (1 - share), size * 0.5 * (1 - share), "h"));
			for (let index = 0; index < 14; index++) {
				if (share > 0.65 && (index + frame) % 3 === 0) continue;
				let start = around(scatter(index, 1), size * 0.5 * scatter(index, 2), 0.8);
				let drift = share * (0.5 + scatter(index, 3) * 0.6);
				let x =
					start[0] +
					drift * size * 1.1 * (scatter(index, 6) - 0.25) +
					Math.sin(share * 7 + index) * 1.6;
				let y = start[1] - size * 0.45 - drift * size * 1.3;
				effect.draw(
					...leaf(x, y, scatter(index, 4) + share * 1.2, 2.7 - share * 0.9, tintOf(index, 5)),
				);
			}
		},
	);
}

/** The spell of the wolf. */
const wolf = { rise: coming(20), falls: leaving(18) } as const;

/** The spell of the hawk. */
const hawk = { rise: coming(17), falls: leaving(15) } as const;

/** The ground a heavy paw strikes: a ring of earth that opens, clods in the air and the grass it lifts. */
function slam(radius: number): Animation {
	let [width, height] = [Math.ceil(radius * 2.4 + 10), Math.ceil(radius * 1.9 + 20)];
	return animate(
		{ frames: 8, rate: 12, loops: false, width, height, anchor: [width / 2, height * 0.62] },
		NATURE,
		(effect, frame) => {
			let share = frame / 7;
			let out = Math.min(1, share * 1.5);
			let wide = radius * (0.4 + out * 0.6);
			effect.mark(ring(wide, 3, share > 0.6 ? "g" : "j", 0.55, share > 0.4 ? 11 : 0));
			grass(effect, wide * 0.9, Math.sin(Math.min(1, share * 1.1) * Math.PI) * 1.2);
			for (let index = 0; index < 15; index++) {
				if (share > 0.75 && index % 2 === frame % 2) continue;
				let far = radius * (0.4 + scatter(index, 1) * 0.5) * out;
				let [x, y] = around(index / 15 + scatter(index, 2) * 0.05, far, 0.55);
				let top = y - Math.sin(out * Math.PI) * radius * 0.35 * (0.6 + scatter(index, 3));
				if (index % 3 === 0)
					effect.draw(...leaf(x, top, scatter(index, 5) + share, 2.6, tintOf(index, 5)));
				else
					effect.draw(
						ball(x, top, 1.6 + scatter(index, 4) * 1.6, 1.4 + scatter(index, 4) * 1.2, "rR"),
					);
			}
		},
	);
}

/** The spell of the bear. */
const bear = { rise: coming(26), falls: leaving(26), slam: slam(38) } as const;

/** The strength of the stag around another animal: a ring of light on the floor and leaves that rise from it. */
const GIFT: Animation = animate(
	{ frames: 8, rate: 9, loops: true, width: 44, height: 44, anchor: [22, 34] },
	NATURE,
	(effect, frame) => {
		let share = frame / 8;
		effect.mark(ring(15, 1.2, frame % 4 < 2 ? "h" : "j", 0.45, 7, share / 7));
		for (let index = 0; index < 5; index++) {
			let climbs = (share + index / 5) % 1;
			let [x, y] = around(index / 5 + climbs * 0.3, 14, 0.45);
			effect.draw(
				...leaf(
					x,
					y - climbs * 22,
					climbs + index / 5,
					2.2 * Math.sin(climbs * Math.PI) + 0.4,
					tintOf(index, 3),
				),
			);
		}
	},
);

/** The spell of the white stag, whose light on the others lasts for as long as it is near them. */
const stag = { rise: coming(26), falls: leaving(26), gift: GIFT } as const;

/** What every spell of nature shows. */
export const NATURE_ANIMATIONS = { wolf, hawk, bear, "white-stag": stag } as const;
