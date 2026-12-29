/**
 * What foes do to the floor: the moment a blow lands on a mark, by its kind, and the venom, the web and
 * the charge that stay there. Each is drawn for a circle of one size and grows with the mark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MarkKind } from "~/app/services/game/foes/mind";

import type { Shape } from "../creatures/figure";
import type { Palette } from "../sprite";

import { ball, curve, flat, limb } from "../creatures/figure";

import type { Animation, Effect } from "./effect";

import {
	animate,
	around,
	DARKNESS,
	FIRE,
	flame,
	ICE,
	LIGHTNING,
	patch,
	puffs,
	rays,
	ring,
	scatter,
	splinter,
} from "./effect";
import { SILK, STONE, VENOM } from "./shots";

/** The radius every drawing here is made for, in units. */
export const BLOW_RADIUS = 20;

/** A blow plays once, by the middle of its mark; there is room over it for what flies up. */
const BLOW = {
	width: 60,
	height: 60,
	anchor: [30, 34],
	frames: 5,
	rate: 14,
	loops: false,
} as const;

/** What stays on the floor. */
const PATCH = { width: 52, height: 48, anchor: [26, 24], frames: 4, rate: 5, loops: true } as const;

/** The colors of roots and the earth they break. */
const EARTH: Palette = {
	o: "#241828",
	a: "#c08850",
	b: "#805030",
	c: "#503028",
	w: "#e8c890",
	d: "#50302890",
	D: "#50302850",
};

/** The colors of water that breaks. */
const WATER: Palette = {
	o: "#123454",
	w: "#f0fcff",
	a: "#a4e4f8",
	b: "#58b0e0",
	c: "#2c74b0",
	d: "#48a0d890",
	D: "#48a0d850",
};

/** The colors of a bite out of the dark. */
const FANGS: Palette = {
	o: "#1d1626",
	w: "#ffffff",
	s: "#d8d0e8",
	r: "#e84858",
	d: "#40102890",
	D: "#40102850",
};

/** The colors of light that comes down. */
const DAYLIGHT: Palette = {
	o: "#a06820",
	w: "#ffffff",
	a: "#fff4c8",
	b: "#ffe08c",
	c: "#f0b850",
	d: "#ffe9a080",
	D: "#ffe9a040",
	l: "#fff8dc78",
};

/** Pieces thrown up around a blow, higher at its middle and lower as they fall. */
function debris(count: number, share: number, tones: string): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let [x, y] = around(index / count + scatter(index, 7) * 0.1, BLOW_RADIUS * (0.3 + share * 0.7));
		let up = Math.sin(Math.min(1, share * 1.1) * Math.PI) * (8 + scatter(index, 8) * 12);
		let size = (1 + scatter(index, 9) * 1.6) * (1.1 - share * 0.6);
		return ball(x, y * 0.8 - up, size, size * 0.9, tones);
	});
}

/** Cracks from the middle of a blow outwards. */
function cracks(count: number, far: number, key: string): Shape[] {
	return Array.from({ length: count }, (_, index) => {
		let turn = index / count + scatter(index, 5) * 0.08;
		let bend = around(turn + 0.03, far * 0.55);
		return limb([around(turn, far * 0.12), bend, around(turn - 0.02, far)], 1, 0.4, key);
	});
}

/** A ring of dust that opens over broken floor. */
function pound(effect: Effect, frame: number, count: number): void {
	let share = frame / (BLOW.frames - 1);
	if (frame < 4) effect.mark(...cracks(9, BLOW_RADIUS * Math.min(1, 0.6 + share), "c"));
	if (frame === 0) effect.mark(ball(0, 0, 9, 7, "w"), ...rays(8, 9, 16, 1.4, "w"));
	else
		effect.mark(
			ring(BLOW_RADIUS * (0.5 + share * 0.5), 3.6 - share * 2.6, share < 0.7 ? "d" : "D", 1),
		);
	if (frame > 0) effect.draw(...debris(count, share, "abc"));
}

/** Each kind of mark as it lands. Every kind has one, since the room plays it at that moment. */
export const BLOWS = {
	slam: animate(BLOW, STONE, (effect, frame) => pound(effect, frame, 9)),
	rubble: animate(BLOW, STONE, (effect, frame) => {
		pound(effect, frame, 13);
		if (frame < 2)
			effect.draw(ball(-3, -3, 8, 7, "abc"), ball(6, 1, 5, 4.4, "abc"), ball(-9, 3, 4, 3.4, "bc"));
	}),
	roots: animate(BLOW, EARTH, (effect, frame) => {
		let up = [0.55, 1, 1, 0.75, 0.3][frame]!;
		effect.mark(ball(0, 1, BLOW_RADIUS * 0.9, BLOW_RADIUS * 0.8, "D"));
		let feet = Array.from({ length: 7 }, (_, index) => ({
			index,
			at: around(index / 7 + 0.05, index % 2 === 0 ? 13 : 7),
		}));
		for (let {
			at: [x, y],
			index,
		} of feet.sort((one, other) => one.at[1] - other.at[1])) {
			let tall = (13 + scatter(index, 3) * 9) * up;
			let lean = index % 2 === 0 ? 3 : -3;
			effect.draw(
				limb(
					curve([
						[x, y],
						[x - lean, y - tall * 0.5],
						[x + lean * 0.6, y - tall],
					]),
					2.6,
					0.5,
					"abc",
				),
				ball(x, y + 1, 3.4, 1.6, "bc"),
			);
		}
	}),
	shock: animate(BLOW, LIGHTNING, (effect, frame) => {
		let share = frame / (BLOW.frames - 1);
		let far = BLOW_RADIUS * (0.55 + share * 0.45);
		effect.mark(ring(far, 2.6 - share * 1.8, share < 0.7 ? "y" : "v", 1));
		for (let index = 0; index < 7; index++) {
			let turn = (index + frame * 0.4) / 7;
			let joints = [around(turn, far * 0.25), around(turn + 0.06, far * 0.6), around(turn, far)];
			if (frame < 4) effect.draw(limb(joints, 1.3, 0.6, index % 2 === 0 ? "y" : "v"));
		}
		if (frame < 2) effect.mark(ball(0, 0, 7 - frame * 3, 7 - frame * 3, "w"));
	}),
	fire: animate(BLOW, FIRE, (effect, frame) => {
		let share = frame / (BLOW.frames - 1);
		effect.mark(ball(0, 1, BLOW_RADIUS * 0.9, BLOW_RADIUS * 0.8, "D"));
		if (frame === 4) {
			effect.draw(...puffs(6, BLOW_RADIUS * 0.7, 3, "skK"));
			return;
		}
		for (let index of [0, 5, 1, 4, 2, 3]) {
			let [x, y] = around(index / 6 - 0.2, BLOW_RADIUS * (0.35 + share * 0.4));
			effect.draw(
				...flame([x, y * 0.8], [5, 6.4, 5.4, 3.4][frame]!, frame - 1, ["R", "r", "f", "w"]),
			);
		}
	}),
	/** The light inside a fallen champion, let out at once with the pieces of its body. */
	burst: animate(BLOW, FIRE, (effect, frame) => {
		let share = frame / (BLOW.frames - 1);
		effect.mark(ring(BLOW_RADIUS * (0.6 + share * 0.4), 4 - share * 3, share < 0.5 ? "f" : "r", 1));
		if (frame < 2) effect.mark(ball(0, 0, 13 - frame * 5, 11 - frame * 4, "w"));
		if (frame < 3) effect.mark(...rays(12, 8 + frame * 4, 17 + frame, 1.6 - frame * 0.4, "f"));
		if (frame > 0) effect.draw(...debris(12, share, frame < 3 ? "wfr" : "rR"));
	}),
	venom: animate(BLOW, VENOM, (effect, frame) => {
		let share = frame / (BLOW.frames - 1);
		effect.mark(patch(BLOW_RADIUS * (0.5 + share * 0.45), "d", "Q"));
		effect.draw(...debris(10, share, "pPQ"));
		if (frame < 2) effect.draw(ball(0, -3, 8 - frame * 3, 7 - frame * 3, "pPQ"));
	}),
	web: animate(BLOW, SILK, (effect, frame) => {
		let far = BLOW_RADIUS * [0.4, 0.75, 1, 1, 1][frame]!;
		drawWeb(effect, far, frame > 2 ? "S" : "w");
	}),
	ice: animate(BLOW, ICE, (effect, frame) => {
		let up = [0.6, 1.1, 1, 0.8, 0.4][frame]!;
		effect.mark(ball(0, 1, BLOW_RADIUS * 0.95, BLOW_RADIUS * 0.85, "g"));
		let feet = Array.from({ length: 8 }, (_, index) => around(index / 8, index % 2 === 0 ? 14 : 7));
		for (let [x, y] of feet.sort((one, other) => one[1] - other[1])) {
			let tall = 7 * up;
			effect.draw(...splinter([x, y - tall * 0.7], -0.25 + x * 0.004, tall, 2.6, "i", "j"));
		}
	}),
	/** A crest that rises over the mark and breaks, one after another for a wave that rolls. */
	wave: animate(BLOW, WATER, (effect, frame) => {
		let share = frame / (BLOW.frames - 1);
		let up = [0.7, 1, 0.75, 0.35, 0.1][frame]!;
		effect.mark(patch(BLOW_RADIUS * (0.75 + share * 0.25), frame < 3 ? "d" : "D", "D"));
		if (frame < 4)
			effect.draw(
				...[-12, -6, 6, 12, 0].map((x) => {
					let tall = (13 - Math.abs(x) * 0.5) * up;
					return ball(x, 3 - tall, 6.4, tall + 2, "abc");
				}),
			);
		if (frame < 3)
			effect.mark(
				...[-12, -6, 0, 6, 12].map((x) =>
					ball(x + frame, 2 - (25 - Math.abs(x)) * up, 3.4, 2.2, "w"),
				),
			);
		effect.mark(ring(BLOW_RADIUS * (0.7 + share * 0.3), 1.6 - share, "w", 0.9, 9, share));
		if (frame > 0) effect.mark(...debris(9, share, "wab"));
	}),
	/** A column that comes down on the mark and opens over the floor in rays. */
	beam: animate(BLOW, DAYLIGHT, (effect, frame) => {
		let share = frame / (BLOW.frames - 1);
		effect.mark(ball(0, 0, BLOW_RADIUS * 0.95, BLOW_RADIUS * 0.9, frame < 2 ? "d" : "D"));
		if (frame < 4) {
			effect.mark(...rays(10, 6 + frame * 3, 15 + frame, 1.6 - share, frame < 2 ? "w" : "b"));
			let half = [10, 7, 4, 1.6][frame]!;
			effect.mark(limb([[0, -28] as const, [0, 0] as const], half, half, "d"));
			effect.mark(limb([[0, -28] as const, [0, 0] as const], half * 0.55, half * 0.55, "l"));
		}
		effect.mark(ring(BLOW_RADIUS * (0.6 + share * 0.38), 2.8 - share * 2, "b", 1));
	}),
	/** A rope that falls open on the floor, with the dust it lifts. */
	snare: animate(BLOW, EARTH, (effect, frame) => {
		let share = frame / (BLOW.frames - 1);
		let far = BLOW_RADIUS * (0.35 + share * 0.55);
		effect.mark(ring(far, 2.4 - share * 1.6, share < 0.6 ? "d" : "D", 0.8));
		if (frame < 3) effect.draw(ring(BLOW_RADIUS * (0.8 - share * 0.4), 1.8, "w", 0.7, 12, share));
		if (frame > 0) effect.draw(...debris(6, share, "ab"));
	}),
	/** Shadow that spills out of the middle and closes over the mark. */
	shade: animate(BLOW, DARKNESS, (effect, frame) => {
		let share = frame / (BLOW.frames - 1);
		let far = BLOW_RADIUS * (0.35 + share * 0.4);
		effect.mark(patch(BLOW_RADIUS * (0.6 + share * 0.4), "G", "d"));
		effect.draw(...puffs(8, far, 7.4 - share * 3, "VKK", frame * 0.12));
		if (frame < 3) effect.mark(...rays(6, 5, 13 + frame * 2, 1.2, "p", frame * 0.2));
	}),
	bite: animate(BLOW, FANGS, (effect, frame) => {
		let open = [11, 5, 0, 0, 0][frame]!;
		effect.mark(ball(0, 0, BLOW_RADIUS * 0.85, BLOW_RADIUS * 0.7, frame < 3 ? "d" : "D"));
		if (frame > 2) {
			effect.mark(ring(BLOW_RADIUS * (0.7 + frame * 0.06), 1, "s", 1));
			return;
		}
		for (let side of [-1, 1]) {
			let line = side * open;
			let teeth = [-12, -6, 0, 6, 12].map((x) =>
				flat(
					[
						[x - 3.2, line + side * 6],
						[x + 3.2, line + side * 6],
						[x + side, line - side * 3],
					],
					"w",
				),
			);
			effect.draw(...teeth);
		}
	}),
} as const satisfies Readonly<Record<MarkKind, Animation>>;

/** Threads from the middle and the rings that join them. */
function drawWeb(effect: Effect, far: number, key: string): void {
	let spokes = Array.from({ length: 8 }, (_, index) => index / 8 + 0.04);
	effect.mark(ball(0, 0, far * 0.96, far * 0.96, "d"));
	for (let turn of spokes) effect.mark(limb([[0, 0], around(turn, far)], 0.5, 0.5, key));
	for (let share of [0.35, 0.65, 0.92]) {
		for (let turn of spokes) {
			let sag = around(turn + 1 / 16, far * share * 0.84);
			effect.mark(
				limb([around(turn, far * share), sag, around(turn + 1 / 8, far * share)], 0.4, 0.4, key),
			);
		}
	}
}

/** What stays on the floor of the kinds that last. */
export const PATCHES = {
	venom: animate(PATCH, VENOM, (effect, frame) => {
		effect.mark(patch(BLOW_RADIUS, "P", "Q"));
		for (let index = 0; index < 7; index++) {
			let share = (frame / 4 + scatter(index, 2)) % 1;
			let [x, y] = around(index / 7, BLOW_RADIUS * (0.25 + scatter(index, 4) * 0.5));
			if (share < 0.75) effect.draw(ball(x, y, 1 + share * 2.4, 1 + share * 2.2, "pP"));
			else effect.mark(ring(3, 0.6, "p", 1));
		}
	}),
	web: animate(PATCH, SILK, (effect, frame) =>
		drawWeb(effect, BLOW_RADIUS, frame === 3 ? "s" : "w"),
	),
} as const satisfies Readonly<Record<string, Animation>>;
