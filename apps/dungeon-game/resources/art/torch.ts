/**
 * The light the character carries, as a flame gives it: what it opens in the dark, whose edge sways like fire, and
 * the warm color it leaves on what is near. It never opens less than the character has to see, nor reaches further.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Pixels } from "./sprite";

import { clearPixels } from "./imprint";
import { DETAIL } from "./sprite";

/**
 * How far the character sees, in units: whole past the distance the closest foes attack from, then darker by steps.
 * The archer attacks from further away, so its warning is what shows.
 */
export const REACH = { whole: 76, end: 100 } as const;

/** How far the edge of the flame sways to each side, in units, and how many moments it has before it repeats. */
const SWAY = { far: 3, moments: 6 } as const;

/** The steps of the light around the middle of their sway: how far each goes, in units, and how much it opens. */
const STEPS = [
	[REACH.whole + SWAY.far, 1],
	[86, 0.78],
	[92, 0.5],
	[REACH.end - SWAY.far, 0.24],
] as const;

/** The waves of the edge: how many go around it, how many turns each makes before it repeats, and its share. */
const WAVES = [
	[3, 1, 0.45],
	[5, -1, 0.35],
	[9, 2, 0.2],
] as const;

/**
 * The color of the flame: how strong it is around the character, how fast it weakens so the floor keeps its own color,
 * and the ember it leaves on the edge, where the dark begins.
 */
const WARM = {
	red: 255,
	green: 138,
	blue: 48,
	near: 0.2,
	fades: 2.6,
	ember: 0.05,
	bands: 20,
} as const;

/** How far the edge is from its middle at an angle and a moment, from -1 to 1. */
function swayAt(angle: number, moment: number): number {
	let turn = (moment / SWAY.moments) * Math.PI * 2;
	return WAVES.reduce(
		(sum, [around, turns, share]) => sum + Math.sin(angle * around + turn * turns + around) * share,
		0,
	);
}

/** Paints a round light pixel by pixel, from how strong it is at a point around its middle, in units. */
function paintAround(
	{ blue, green, red }: Record<"red" | "green" | "blue", number>,
	strengthAt: (distance: number, across: number, down: number) => number,
): Pixels {
	let edge = REACH.end * DETAIL;
	let pixels = clearPixels(edge * 2, edge * 2);
	for (let y = 0; y < edge * 2; y++) {
		for (let x = 0; x < edge * 2; x++) {
			let [across, down] = [(x + 0.5 - edge) / DETAIL, (y + 0.5 - edge) / DETAIL];
			let distance = Math.hypot(across, down);
			if (distance > REACH.end) continue;
			let strength = strengthAt(distance, across, down);
			pixels.data.set([red, green, blue, Math.round(strength * 255)], (y * edge * 2 + x) * 4);
		}
	}
	return pixels;
}

/** The moments of the flame, in order. */
export const MOMENTS: ReadonlyArray<number> = Array.from(
	{ length: SWAY.moments },
	(_, moment) => moment,
);

/** Paints what the flame opens in the dark at one of its moments. */
export function paintFlame(moment: number): Pixels {
	return paintAround({ red: 255, green: 255, blue: 255 }, (distance, across, down) => {
		if (distance <= REACH.whole) return 1;
		let steady = distance - swayAt(Math.atan2(down, across), moment) * SWAY.far;
		return STEPS.find(([end]) => steady <= end)?.[1] ?? 0;
	});
}

/** Paints the color the flame leaves on what it lights, in bands that weaken outward up to its edge. */
export function paintWarmth(): Pixels {
	let { bands, ember, fades, near } = WARM;
	return paintAround(WARM, (distance) => {
		let away = Math.floor((distance / REACH.end) * bands) / bands;
		let isEdge = distance > REACH.whole;
		return near * (1 - away) ** fades + (isEdge ? ember : 0);
	});
}
