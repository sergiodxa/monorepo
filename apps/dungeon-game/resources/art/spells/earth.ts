/**
 * The spells of the earth: a stone that tumbles through the air and breaks, and the spikes that open the
 * floor, stand for a moment and crumble.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { EARTHQUAKE } from "~/app/services/game/magic/branches/earth/balance";

import type { Point, Shape } from "../creatures/figure";

import { ball, flat, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import {
	animate,
	around,
	EARTH,
	jagged,
	patch,
	puffs,
	rays,
	ring,
	scatter,
	splinter,
} from "./effect";

/** A stone with corners, lit from above whichever way it is turned. */
function stone([x, y]: Point, size: number, turn: number): Shape[] {
	let corners = [1, 0.86, 1.04, 0.9, 1.02, 0.84, 0.98].map((far, index): Point => {
		let [across, down] = around(index / 7 + turn, size * far);
		return [x + across, y + down];
	});
	/** The part of the stone on the lit side of a line. */
	let lit = (from: number, key: string): Shape => {
		let whole = flat(corners, key);
		let side: Shape = (across, down) =>
			(across - x) * 0.55 + (down - y) * 0.85 < from * size ? whole(across, down) : null;
		return Object.assign(side, { box: whole.box });
	};
	return [flat(corners, "R"), lit(0.35, "r"), lit(-0.32, "e")];
}

/** A stone that tumbles to the right, by its middle, with the dust it leaves. */
const flight = animate(
	{ width: 34, height: 22, anchor: [22, 11], frames: 4, rate: 11, loops: true },
	EARTH,
	(effect, frame) => {
		let turn = frame / 28;
		effect.mark(
			ball(-10 - frame, -2, 3 - frame * 0.4, 2.4, "g"),
			ball(-15 + frame, 3, 2, 1.7, "g"),
			ball(-18 + frame * 0.5, -3, 1.2, 1, "h"),
		);
		effect.draw(...stone([0, 0], 8.4, turn));
		let [x, y] = around(turn * 7, 3);
		effect.mark(
			limb(
				[
					[x - 1, y - 2],
					[x + 1, y],
					[x, y + 3],
				],
				0.6,
				0.4,
				"K",
			),
			ball(-3, -4.4, 1.6, 0.8, "w"),
		);
	},
);

/** A stone that breaks: its dust, and pieces that fly as far as they hurt. */
function broken(radius: number, frames: number, rate: number): Animation {
	let size = Math.ceil(radius * 2 + 14);
	return animate(
		{ width: size, height: size, anchor: [size / 2, size / 2], frames, rate, loops: false },
		EARTH,
		(effect, frame) => {
			let share = frame / (frames - 1);
			let count = radius > 20 ? 13 : 7;
			if (frame === 0) {
				effect.draw(
					...rays(count, 0, radius * 0.75, radius * 0.14, "e"),
					ball(0, 0, radius * 0.42, radius * 0.42, "wer"),
				);
				return;
			}
			let cloud = radius * 0.3 * (1.1 - share * 0.8);
			effect.mark(...puffs(8, radius * (0.25 + share * 0.45), cloud, share > 0.5 ? "gg" : "hg"));
			for (let index = 0; index < count; index++) {
				let turn = (index + scatter(index, 41) * 0.6) / count;
				let far = radius * (0.3 + Math.sqrt(share) * 0.68) * (0.72 + scatter(index, 42) * 0.28);
				let [x, y] = around(turn, far);
				let up = Math.sin(share * Math.PI) * 5 * scatter(index, 43);
				let long = (radius > 20 ? 5 : 3.4) * (1.1 - share * 0.55);
				if (index % 3 === 0) effect.draw(...stone([x, y - up], long * 0.6, share + index / 5));
				else effect.draw(...splinter([x, y - up], turn, long, long * 0.42, "e", "R"));
			}
		},
	);
}

/** The floor that opens where a spike is about to rise. */
const sign = animate(
	{ width: 34, height: 26, anchor: [17, 13], frames: 3, rate: 14, loops: false },
	EARTH,
	(effect, frame) => {
		let far = 7 + frame * 3;
		effect.mark(ball(0, 0, 13, 8, "D"), ring(14, 1.2, "g", 0.62, 7, frame / 21));
		for (let index = 0; index < 5; index++) {
			let turn = index / 5 + 0.06;
			effect.mark(
				limb([[0, 0], around(turn + 0.05, far * 0.55, 0.6), around(turn, far, 0.6)], 1.1, 0.4, "K"),
			);
		}
	},
);

/** A spike of stone that stands on its foot and leans, with a lit side. */
function spike([x, y]: Point, wide: number, tall: number, lean: number): Shape[] {
	let top: Point = [x + lean, y - tall];
	return [
		flat([top, [x - wide, y], [x, y + wide * 0.45], [x + wide, y]], "R"),
		flat([top, [x - wide, y], [x - wide * 0.05, y + wide * 0.4]], "r"),
		flat([top, [x - wide, y], [x - wide * 0.5, y + wide * 0.2]], "e"),
	];
}

/** The spikes of a place, as much out of the floor as asked, with the stones they lift. */
function drawSpikes(effect: Effect, grown: number, share: number): void {
	effect.mark(ball(0, 1, 14, 8, "d"));
	let teeth: [Point, number, number, number][] = [
		[[-7.5, -3], 3.4, 15, -3.5],
		[[7.5, -3], 3.4, 16, 3.5],
		[[0, 0], 5.4, 27, 0.6],
		[[-9, 3], 2.8, 10, -3],
		[[8.6, 3.6], 3, 11, 3.2],
	];
	for (let [foot, wide, tall, lean] of teeth) {
		if (grown > 0.12)
			effect.draw(...spike(foot, wide * (0.6 + grown * 0.4), tall * grown, lean * grown));
	}
	for (let index = 0; index < 7; index++) {
		let [x, y] = around(index / 7 + 0.04, 8 + share * 6, 0.6);
		let up = Math.sin(Math.min(1, share * 1.6) * Math.PI) * (4 + scatter(index, 44) * 7);
		effect.draw(ball(x, y - up + 2, 1.5 - share * 0.6, 1.3 - share * 0.5, "er"));
	}
}

/** The spikes from the moment they hurt until they are gone. */
const rises = animate(
	{ width: 34, height: 48, anchor: [17, 36], frames: 8, rate: 15, loops: false },
	EARTH,
	(effect, frame) => {
		let grown = [0.75, 1.12, 1, 1, 1, 0.75, 0.42, 0.14][frame]!;
		drawSpikes(effect, grown, frame / 7);
		if (frame < 2) effect.mark(ring(10 + frame * 4, 1.6, "h", 0.6));
		if (frame > 4) effect.mark(...puffs(6, 8, 3.4 - (frame - 5) * 0.8, "hg", frame / 9));
	},
);

/** The stone: it flies, breaks, and later on bursts into splinters. */
const rock = { flight, impact: broken(12, 5, 18), explosion: broken(28, 6, 16) };

/** The spikes: the floor opens, and they rise and crumble. */
const spikes = { sign, impact: rises };

/** Stones that burst out of a middle and fall around it, with their dust. */
function stones(radius: number, count: number): Animation {
	let [width, height] = [Math.ceil(radius * 2.4 + 10), Math.ceil(radius * 1.9 + 20)];
	let anchor = [width / 2, height * 0.62] as const;
	return animate(
		{ frames: 8, rate: 12, loops: false, width, height, anchor },
		EARTH,
		(effect, frame) => {
			let share = frame / 7;
			let out = Math.min(1, share * 1.5);
			effect.mark(
				ring(radius * (0.4 + out * 0.6), 3, share > 0.6 ? "g" : "h", 0.55, share > 0.4 ? 11 : 0),
			);
			if (share < 0.85) {
				effect.mark(...puffs(9, radius * out * 0.6, radius * 0.17 * (1.2 - share), "hhg", share));
			}
			for (let stone = 0; stone < count; stone++) {
				if (share > 0.75 && stone % 2 === frame % 2) continue;
				let far = radius * (0.45 + scatter(stone, 1) * 0.5) * out;
				let [x, y] = around(stone / count + scatter(stone, 2) * 0.05, far, 0.55);
				let up = Math.sin(out * Math.PI) * radius * 0.35 * (0.6 + scatter(stone, 3));
				let size = 1.8 + scatter(stone, 4) * 2.4;
				effect.draw(ball(x, y - up, size, size * 0.85, "erR"));
			}
		},
	);
}

/** The ground opens for a golem: a crack that lets stones and pale light out. */
const EARTH_RISES: Animation = animate(
	{ frames: 9, rate: 12, loops: false, width: 72, height: 60, anchor: [36, 42] },
	EARTH,
	(effect, frame) => {
		let share = frame / 8;
		let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
		effect.mark(patch(8 + 18 * Math.min(1, share * 2), "D", "d"));
		effect.mark(ring(12 + share * 16, 2, share > 0.6 ? "g" : "h", 0.45, 9, share));
		for (let stone = 0; stone < 9; stone++) {
			let [x, y] = around(stone / 9, 22 * Math.min(1, 0.4 + share), 0.45);
			let size = (1.6 + scatter(stone, 1) * 2) * Math.max(0.3, open);
			effect.draw(ball(x, y - open * 14 * scatter(stone, 2), size, size, "erR"));
		}
	},
);

/** The spell of the golem. */
const golem = {
	rise: EARTH_RISES,
	falls: stones(26, 14),
	slam: stones(40, 16),
	explosion: stones(48, 26),
} as const;

/** Stones on the floor that jump with the ground, and the cracks that open and close under them. */
function shaking(radius: number): Animation {
	let [width, height] = [Math.ceil(radius * 2 + 10), Math.ceil(radius * 2 + 24)];
	return animate(
		{ frames: 6, rate: 12, loops: true, width, height, anchor: [width / 2, height / 2 + 5] },
		EARTH,
		(effect, frame) => {
			let turn = frame / 6;
			let jolt = frame % 2 === 0 ? 0.8 : -0.8;
			effect.mark(patch(radius * 0.98, "D", "d"));
			let open = 0.7 + Math.sin(turn * Math.PI * 2) * 0.3;
			let cracks = Array.from({ length: 9 }, (_, index) => {
				let way = (index + scatter(index, 51) * 0.5) / 9;
				let from = around(way, radius * 0.16);
				let to = around(way + 0.03, radius * (0.74 + scatter(index, 52) * 0.2));
				let fork = around(way + 0.045, radius * 0.5);
				let end = around(way + 0.085, radius * (0.7 + scatter(index, 53) * 0.2));
				return [
					limb(jagged(from, to, 5, radius * 0.07, index), 2.2 * open, 0.6, "K"),
					limb(jagged(fork, end, 3, 3, index + 3), 1.2 * open, 0.4, "K"),
				];
			});
			let loose = Array.from({ length: Math.round(radius / 3) }, (_, index) => {
				let [x, y] = around(index * 0.382, radius * (0.2 + Math.sqrt(scatter(index, 54)) * 0.74));
				let beat = (turn + scatter(index, 55)) % 1;
				let up = Math.sin(beat * Math.PI) * (3 + scatter(index, 56) * 7);
				return { x, y, up, size: 1.4 + scatter(index, 57) * 2.6, tilt: scatter(index, 58) };
			});
			effect.mark(
				...cracks.flat(),
				ring(radius * (0.25 + turn * 0.75), 2.2, turn > 0.6 ? "g" : "h", 1, 13, turn * 0.2),
				...loose.map(({ size, x, y }) => ball(x, y + 1, size * 0.9, size * 0.4, "d")),
			);
			effect.draw(
				...loose.flatMap(({ size, tilt, up, x, y }) =>
					size > 2.6
						? stone([x + jolt, y - up], size, tilt)
						: [ball(x + jolt, y - up, size, size * 0.85, "erR")],
				),
			);
		},
	);
}

/** The ground an earthquake leaves open: a crack with dust that climbs out of it. */
const cracked = animate(
	{ width: 42, height: 42, anchor: [21, 21], frames: 6, rate: 9, loops: true },
	EARTH,
	(effect, frame) => {
		effect.mark(patch(18, "D", "d"));
		for (let index = 0; index < 5; index++) {
			let end = around((index + 0.2) / 5, 13 + scatter(index, 61) * 3);
			effect.mark(limb(jagged([0, 0], end, 4, 3.4, index), 2.4, 0.6, "K"));
			let lit = around((index + 0.2) / 5, 6);
			effect.mark(ball(lit[0], lit[1] + 1.6, 1.4, 0.5, "h"));
		}
		for (let index = 0; index < 5; index++) {
			let climb = (frame / 6 + index * 0.382) % 1;
			let [x, y] = around(index / 5 + 0.1, 9);
			effect.mark(ball(x, y - climb * 9, 2.4 * (1 - climb) + 0.6, 2 * (1 - climb) + 0.5, "g"));
			if (index % 2 === 0) effect.draw(ball(x, y - Math.sin(climb * Math.PI) * 5, 1.2, 1, "er"));
		}
	},
);

/** The earthquake: the ground that shakes at its two sizes, and what it leaves open. */
const earthquake = {
	area: shaking(EARTHQUAKE.radius),
	wide: shaking(EARTHQUAKE.wider),
	cracks: cracked,
};

/** What every spell of earth shows. */
export const EARTH_ANIMATIONS = {
	rock,
	spikes,
	earthquake,
	golem,
} as const;
