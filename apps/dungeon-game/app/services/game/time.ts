/**
 * The hour of the day: how it passes with the play until a new day begins, and how dark an hour is. The
 * days follow the play, and the sky of the page picks the hour it shows on its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DAY } from "./balance";

/** The hours in a day. */
const HOURS = 24;

/** The hour after some seconds of play, and whether a new day began on the way. */
export function passTime(hour: number, seconds: number): { hour: number; isNewDay: boolean } {
	let next = hour + (seconds * HOURS) / (DAY.minutes * 60);
	return { hour: next % HOURS, isNewDay: hour < DAY.begins && next >= DAY.begins };
}

/** How far the hour is between two others, from 0 to 1, easing in and out. */
function progressBetween(hour: number, { from, to }: { from: number; to: number }): number {
	let share = Math.min(1, Math.max(0, (hour - from) / (to - from)));
	return share * share * (3 - 2 * share);
}

/** How dark it is outside at an hour from 0 up to 24: 0 in full day, 1 at night, smooth between both. */
export function darknessAt(hour: number): number {
	return 1 - progressBetween(hour, DAY.dawn) + progressBetween(hour, DAY.dusk);
}
