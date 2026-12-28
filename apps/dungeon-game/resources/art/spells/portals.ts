/**
 * The spells of portals: the doors that stay open, the flash of whoever goes through, the trail of a blink, the
 * wheel two places change by, and the feathers that come and go with the winged messenger.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, curve, flat, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import { animate, around, patch, ring, scatter } from "./effect";

/** The colors of portals: the blue of one door and the orange of the other, over a night with stars. */
export const PORTAL: Palette = {
	o: "#1c1440",
	w: "#ffffff",
	b: "#90ecff",
	B: "#3890e8",
	y: "#ffd878",
	Y: "#f08030",
	n: "#241a58",
	N: "#4838a0",
	h: "#ffffff90",
	g: "#90ecff58",
	G: "#ffb05c58",
	d: "#4838a058",
	D: "#4838a030",
};

/** The tones of a door: its light, its shade, and its glow on the floor. */
interface Side {
	light: string;
	shade: string;
	glow: string;
}

const BLUE: Side = { light: "b", shade: "B", glow: "g" };
const ORANGE: Side = { light: "y", shade: "Y", glow: "G" };

/** Half of the width and the height of an open door, and how high its middle is over the floor. */
const DOOR = { wide: 11, tall: 17.5, high: 19 } as const;

/** A point on the edge of a door, by its turn, for a share of its size. */
function rim(turn: number, share: number, open: number): Point {
	let [x, y] = around(turn, 1);
	return [x * DOOR.wide * share * open, y * DOOR.tall * share - DOOR.high];
}

/** A feather by its foot, the way it points in turns, and its length. */
function feather([x, y]: Point, turn: number, long: number): Shape[] {
	let [dx, dy] = around(turn, long);
	let [sx, sy] = around(turn + 0.25, long * 0.24);
	let vane = flat(
		[
			[x, y],
			[x + dx * 0.45 + sx, y + dy * 0.45 + sy],
			[x + dx, y + dy],
			[x + dx * 0.5 - sx, y + dy * 0.5 - sy],
		],
		"w",
	);
	return [
		vane,
		limb(
			[
				[x, y],
				[x + dx * 0.8, y + dy * 0.8],
			],
			0.35,
			0.25,
			"b",
		),
	];
}

/** Draws a door as open as it says: a ring of light around a night that turns, with a wing at each side. */
function drawDoor(
	effect: Effect,
	turned: number,
	open: number,
	{ glow, light, shade }: Side,
): void {
	effect.mark(ball(0, 0, 15 * open, 6 * open, glow), ball(0, 0, 9 * open, 3.6 * open, "h"));
	let middle = -DOOR.high;
	for (let side of [-1, 1]) {
		for (let index of [2, 1, 0]) {
			let foot: Point = [side * DOOR.wide * open * 0.92, middle - 5 + index * 3.4];
			let lift = 0.09 - index * 0.07 + Math.sin(turned * Math.PI * 2) * 0.012;
			effect.draw(...feather(foot, side > 0 ? -lift : 0.5 + lift, (8.5 - index * 1.8) * open));
		}
	}
	effect.draw(ball(0, middle, DOOR.wide * open, DOOR.tall, shade));
	effect.mark(
		ball(0, middle, DOOR.wide * open - 1, DOOR.tall - 1, light),
		ball(0, middle, DOOR.wide * open - 2.4, DOOR.tall - 2.6, shade),
		ball(0, middle, DOOR.wide * open - 3.2, DOOR.tall - 3.4, "n"),
	);
	for (let arm = 0; arm < 3; arm++) {
		let sweep = Array.from({ length: 6 }, (_, index) =>
			rim(turned + arm / 3 + index * 0.07, 0.08 + index * 0.125, open),
		);
		effect.mark(limb(sweep, 0.5, 1.5 * open, "N"));
		effect.mark(limb(sweep.slice(1), 0.25, 0.5, shade));
	}
	for (let index = 0; index < 5; index++) {
		let at = rim(scatter(index, 61) + turned * 0.33, 0.25 + scatter(index, 62) * 0.4, open);
		effect.mark(ball(at[0], at[1], 0.6, 0.6, index % 2 === 0 ? "w" : light));
	}
	for (let index of [0, 1]) {
		let [x, y] = rim(turned + index / 2, 0.93, open);
		effect.mark(ball(x, y, 1.4, 1.4, "w"));
	}
}

/** A door that stays open. */
function door(side: Side): Animation {
	return animate(
		{ width: 46, height: 48, anchor: [23, 41], frames: 9, rate: 9, loops: true },
		PORTAL,
		(effect, frame) => drawDoor(effect, frame / 9 / 3, 1, side),
	);
}

/** A door that opens from a line of light, throws its sparks and shuts again. */
function gate(size: number, side: Side): Animation {
	let [width, height] = [Math.ceil(46 * size), Math.ceil(48 * size)];
	let anchor: Point = [width / 2, height - 7];
	return animate(
		{ width, height, anchor, frames: 7, rate: 20, loops: false },
		PORTAL,
		(effect, frame) => {
			let open = [0.12, 0.6, 1, 0.9, 0.55, 0.22, 0][frame]!;
			let share = frame / 6;
			let tall = DOOR.tall * size * (0.8 + open * 0.2);
			let wide = DOOR.wide * size * open;
			let middle = -tall - 1;
			effect.mark(
				ball(0, 0, 13 * size * (0.3 + open * 0.7), 5 * size * (0.3 + open * 0.7), side.glow),
			);
			if (open > 0) {
				effect.draw(ball(0, middle, wide + 1, tall, side.shade));
				effect.mark(ball(0, middle, wide, tall - 1, side.light));
				effect.mark(ball(0, middle, Math.max(0.5, wide - 1.6), tall - 2.6, frame < 3 ? "w" : "n"));
			}
			for (let index = 0; index < 8; index++) {
				let [x, y] = around((index + 0.5) / 8, (6 + share * 15) * size, 1.15);
				let grown = 1.4 * (1.1 - share);
				effect.mark(ball(x, y + middle, grown, grown, index % 2 === 0 ? "w" : side.light));
			}
		},
	);
}

/** What stays for an instant where a blink passed: streaks of light and a feather that lets go. */
const trail: Animation = animate(
	{ width: 30, height: 34, anchor: [15, 27], frames: 6, rate: 15, loops: false },
	PORTAL,
	(effect, frame) => {
		let share = frame / 5;
		let thin = 1 - share;
		for (let index = 0; index < 4; index++) {
			let x = -6 + index * 4;
			let tall = (16 - Math.abs(index - 1.5) * 4) * (1 - share * 0.6);
			let y = -4 - share * 5;
			let key = index % 2 === 0 ? "g" : "h";
			effect.mark(
				limb(
					[
						[x, y],
						[x, y - tall],
					],
					1.8 * thin + 0.2,
					0.4,
					key,
				),
			);
		}
		if (frame < 5)
			effect.draw(...feather([share * 5, -8 + share * 8], 0.6 + share * 0.3, 6 * thin + 2));
	},
);

/** A prick where the point of a portal goes through somebody: a star of four, and a ring that opens. */
function prick(size: number): Animation {
	let side = size * 2 + 8;
	return animate(
		{ width: side, height: side, anchor: [side / 2, side / 2], frames: 5, rate: 19, loops: false },
		PORTAL,
		(effect, frame) => {
			let share = frame / 4;
			let long = size * (0.6 + share * 0.4);
			for (let index = 0; index < 4; index++) {
				let turn = index / 4 + 0.06;
				let from = around(turn, long * share * 0.8);
				effect.draw(limb([from, around(turn, long)], 1.7 * (1.1 - share), 0.3, "wb"));
			}
			if (frame < 2) effect.mark(ball(0, 0, 3.6 - frame, 3.6 - frame, "w"));
			effect.mark(ring(size * (0.3 + share * 0.6), 1.2 * (1.1 - share), tintOf(frame)));
		},
	);
}

/** The color of the ring of a prick, which starts blue and ends orange. */
function tintOf(frame: number): string {
	return frame < 3 ? "b" : "Y";
}

/** Two arrows that chase each other around whoever has changed places, one of each color. */
const wheel: Animation = animate(
	{ width: 64, height: 54, anchor: [32, 36], frames: 8, rate: 16, loops: false },
	PORTAL,
	(effect, frame) => {
		let share = frame / 7;
		let far = 12 + share * 11;
		let fades = share > 0.7;
		effect.mark(patch(far * 0.9, "D", "d"));
		for (let half of [0, 1]) {
			let start = half / 2 + share * 0.9;
			let sweep = Array.from({ length: 8 }, (_, step): Point =>
				around(start + step * 0.05, far, 0.5),
			);
			let [tip, before] = [around(start + 0.43, far, 0.5), sweep.at(-1)!];
			let tones = half === 0 ? "bB" : "yY";
			let width = 2.2 * (1.15 - share);
			if (fades) {
				effect.mark(limb(sweep, 0.3, width, half === 0 ? "g" : "G"));
				continue;
			}
			effect.draw(limb(sweep, 0.4, width, tones), limb([before, tip], width * 1.9, 0.3, tones));
		}
		for (let spark = 0; spark < 10; spark++) {
			let [x, y] = around(spark / 10 + share * 0.4, far * 0.7, 0.5);
			let up = 26 * share * scatter(spark, 71);
			let grown = 1.2 * (1.1 - share);
			effect.mark(ball(x, y - up, grown, grown, spark % 2 === 0 ? "b" : "y"));
		}
	},
);

/** The light that runs over a door as somebody goes through it. */
const ripple: Animation = animate(
	{ width: 54, height: 58, anchor: [27, 47], frames: 6, rate: 18, loops: false },
	PORTAL,
	(effect, frame) => {
		let share = frame / 5;
		let middle = -DOOR.high;
		let edge =
			(grown: number, width: number, key: string): Shape =>
			(x, y) => {
				let far = Math.hypot(x / (DOOR.wide * grown), (y - middle) / (DOOR.tall * grown));
				return far <= 1 && far >= 1 - width ? key : null;
			};
		effect.mark(edge(0.9 + share * 0.55, 0.16 * (1.1 - share), "w"));
		effect.mark(edge(0.7 + share * 0.5, 0.12 * (1.1 - share), "h"));
		for (let spark = 0; spark < 9; spark++) {
			let [x, y] = around(spark / 9 + 0.04, 9 + share * 14, 1.1);
			let grown = 1.5 * (1.1 - share);
			effect.mark(ball(x, y + middle, grown, grown, spark % 2 === 0 ? "b" : "y"));
		}
	},
);

/** Feathers that turn around a door as the messenger comes out of it, or that fall where it was. */
function feathers({
	count,
	high,
	out,
	isDoor,
}: {
	count: number;
	high: number;
	out: number;
	isDoor: boolean;
}): Animation {
	return animate(
		{ width: 70, height: 66, anchor: [35, 52], frames: 10, rate: 13, loops: false },
		PORTAL,
		(effect, frame) => {
			let share = frame / 9;
			effect.mark(patch(15 * (1 - share * 0.5), "D", "D"));
			let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
			if (isDoor && open > 0.1) drawDoor(effect, share, open, BLUE);
			for (let one = 0; one < count; one++) {
				let turn = one / count + share * 0.55;
				let [x, y] = around(turn, 8 + share * out, 0.5);
				let up = high * scatter(one, 81) * (1 - share * 0.85) + 3;
				let sway = Math.sin((share * 2 + scatter(one, 82)) * Math.PI * 2);
				let long = 8 * (1.1 - share * 0.55);
				let foot: Point = [x + sway * 3, y - up];
				if (share < 0.85) effect.draw(...feather(foot, 0.6 + sway * 0.12, long));
				else effect.mark(ball(foot[0], foot[1], 1.2, 1.2, "h"));
			}
		},
	);
}

/** The turn of a gust the messenger comes and goes in: two curls of light and a feather. */
const whoosh: Animation = animate(
	{ width: 48, height: 50, anchor: [24, 40], frames: 6, rate: 18, loops: false },
	PORTAL,
	(effect, frame) => {
		let share = frame / 5;
		for (let half of [0, 1]) {
			let curl = Array.from({ length: 7 }, (_, step): Point => {
				let [x, y] = around(half / 2 + share * 0.7 + step * 0.06, 6 + share * 13, 0.45);
				return [x, y - 3 - step * 3.4];
			});
			effect.mark(limb(curve(curl), 0.4, 2.2 * (1.1 - share), half === 0 ? "b" : "h"));
		}
		if (frame < 5)
			effect.draw(...feather([-6 + share * 14, -22 + share * 12], 0.62, 8 - share * 3));
	},
);

/** What every spell of portals shows. */
export const PORTAL_ANIMATIONS = {
	blink: { impact: prick(8), leaves: gate(0.86, BLUE), arrives: gate(1, ORANGE), trail },
	swap: { impact: prick(9), wheel },
	"two-doors": {
		near: door(BLUE),
		far: door(ORANGE),
		opens: gate(1.15, BLUE),
		unfolds: gate(1.15, ORANGE),
		impact: ripple,
	},
	"winged-messenger": {
		rise: feathers({ count: 9, high: 34, out: 14, isDoor: true }),
		falls: feathers({ count: 11, high: 30, out: 16, isDoor: false }),
		appear: whoosh,
		impact: prick(9),
	},
} as const;
