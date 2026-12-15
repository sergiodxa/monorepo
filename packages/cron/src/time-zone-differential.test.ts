/**
 * A seeded differential run of the cached zone clock against `@sdxc/dates/zone`, the answers
 * it caches: every zone the runtime knows, random instants from local mean time to 2100, and
 * wall clocks in the small hours of the months clocks change in, gaps and repeats included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { instantFromParts, offsetMsAt, zonedParts } from "@sdxc/dates/zone";
import { describe, expect, test } from "vitest";

import { instantFromWallClock, offsetAt, zonedPartsOf } from "./time-zone.js";

/** How many instants and wall clocks each zone is checked on. */
const SAMPLES = 60;

/** The span random instants are drawn from: 1850 to 2100. */
const SPAN_START = Date.UTC(1850, 0, 1);

/** The width of that span in milliseconds. */
const SPAN = Date.UTC(2100, 0, 1) - SPAN_START;

/** The months clocks change in somewhere, where wall clocks fall into gaps and repeats. */
const CHANGE_MONTHS = [3, 4, 9, 10, 11];

/**
 * A seeded mulberry32 generator, so a failure names a draw that repeats on every run.
 *
 * @param seed - Any 32-bit integer.
 * @returns A function answering a number in [0, 1) per call.
 */
function generator(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
	};
}

describe("zone clock against @sdxc/dates/zone", () => {
	test("reads the same offset and wall clock at every drawn instant", () => {
		let random = generator(20_261_214);
		for (let timeZone of Intl.supportedValuesOf("timeZone")) {
			for (let sample = 0; sample < SAMPLES; sample++) {
				let instant = SPAN_START + Math.floor(random() * SPAN);
				let { year, month, day, hour, minute, second } = zonedParts(instant, timeZone);
				expect({ timeZone, instant, offset: offsetAt(instant, timeZone) }).toEqual({
					timeZone,
					instant,
					offset: offsetMsAt(instant, timeZone),
				});
				expect({ timeZone, instant, parts: zonedPartsOf(instant, timeZone) }).toEqual({
					timeZone,
					instant,
					parts: { year, month, day, hour, minute, second },
				});
			}
		}
	});

	test("names the same instant for wall clocks in the small hours of change months", () => {
		let random = generator(1_103);
		for (let timeZone of Intl.supportedValuesOf("timeZone")) {
			for (let sample = 0; sample < SAMPLES; sample++) {
				let wall = {
					year: 1900 + Math.floor(random() * 160),
					month: CHANGE_MONTHS[Math.floor(random() * CHANGE_MONTHS.length)] ?? 3,
					day: 1 + Math.floor(random() * 30),
					hour: Math.floor(random() * 4),
					minute: Math.floor(random() * 4) * 15,
				};
				expect({ timeZone, wall, instant: instantFromWallClock(wall, timeZone) }).toEqual({
					timeZone,
					wall,
					instant: instantFromParts({ ...wall, second: 0, millisecond: 0 }, timeZone),
				});
			}
		}
	});

	test("reads each second around a clock change as the reference does", () => {
		let changes = [
			{ timeZone: "America/New_York", at: Date.parse("2026-03-08T07:00:00Z") },
			{ timeZone: "America/New_York", at: Date.parse("2026-11-01T06:00:00Z") },
			{ timeZone: "Australia/Lord_Howe", at: Date.parse("2026-04-04T15:00:00Z") },
			{ timeZone: "America/New_York", at: Date.parse("1883-11-18T17:00:00Z") },
			{ timeZone: "Pacific/Apia", at: Date.parse("2011-12-30T10:00:00Z") },
		];
		for (let { timeZone, at } of changes) {
			for (let delta = -3000; delta <= 3000; delta += 250) {
				let instant = at + delta;
				expect({ timeZone, instant, offset: offsetAt(instant, timeZone) }).toEqual({
					timeZone,
					instant,
					offset: offsetMsAt(instant, timeZone),
				});
			}
		}
	});
});
