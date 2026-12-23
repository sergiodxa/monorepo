/**
 * The light of the sky by the hour: what color it leaves on everything, and when each lamp and window of
 * the town comes on. The town is multiplied by that color, and the lights of the streets add to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { darknessAt } from "~/app/services/game/time";

/** A color as red, green and blue, from 0 to 255. */
export type Tint = readonly [red: number, green: number, blue: number];

/** The color of the light in full day, half way into dusk and into dawn, and at night. */
const SKY: Readonly<Record<"day" | "dusk" | "dawn" | "night", Tint>> = {
	day: [255, 255, 255],
	dusk: [255, 208, 172],
	dawn: [240, 182, 204],
	night: [78, 90, 158],
};

/** The same inside of the home, where the light of a room keeps the walls warm. */
const INDOORS: typeof SKY = {
	day: [255, 255, 255],
	dusk: [255, 222, 190],
	dawn: [244, 214, 214],
	night: [128, 108, 138],
};

/** How dark it is when the first light comes on, how long until the last, and how long each takes. */
const TURNS = { first: 0.18, spread: 0.55, takes: 0.1 } as const;

/** Where the windows of the home are, by their upper left corner, in units. */
export const WINDOWS = [
	{ x: 116, y: 54 },
	{ x: 186, y: 54 },
] as const;

/** Mixes two colors. */
function mix(one: Tint, other: Tint, share: number): Tint {
	let at = (index: 0 | 1 | 2) => Math.round(one[index] + (other[index] - one[index]) * share);
	return [at(0), at(1), at(2)];
}

/** The color of the light at an hour, from 0 up to 24: white by day, blue at night. */
export function tintAt(hour: number, isIndoors = false): Tint {
	let sky = isIndoors ? INDOORS : SKY;
	let darkness = darknessAt(hour);
	let between = hour < 12 ? sky.dawn : sky.dusk;
	if (darkness < 0.5) return mix(sky.day, between, darkness * 2);
	return mix(between, sky.night, darkness * 2 - 1);
}

/** How much of a light is on, from 0 to 1. Its turn, from 0 to 1, is when it comes on at dusk. */
export function lampAt(darkness: number, turn: number): number {
	let share = (darkness - TURNS.first - turn * TURNS.spread) / TURNS.takes;
	return Math.min(1, Math.max(0, share));
}
