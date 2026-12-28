/**
 * The clock plays the same steps for the same time at any frame rate, and never tries to catch up with a
 * page that was away.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Clock } from "./clock";

/** Plays a second of frames and counts the steps. */
function playSecond(clock: Clock, frames: number): number {
	let steps = 0;
	for (let frame = 0; frame <= frames; frame += 1) {
		clock.advance(
			(frame * 1000) / frames,
			() => (steps += 1),
			() => 0,
		);
	}
	return steps;
}

describe("Clock", () => {
	test.each([30, 60, 144])("plays 60 steps in a second at %i frames", (frames) => {
		expect(Math.abs(playSecond(new Clock(), frames) - 60)).toBeLessThanOrEqual(1);
	});

	test("plays four times as many at 4×", () => {
		let clock = new Clock();
		clock.pace = 4;
		expect(Math.abs(playSecond(clock, 60) - 240)).toBeLessThanOrEqual(1);
	});

	test("plays nothing while paused, and does not owe it later", () => {
		let clock = new Clock();
		clock.isPaused = true;
		expect(playSecond(clock, 60)).toBe(0);
		clock.isPaused = false;
		let count = () => 0;
		expect(clock.advance(1016.7, count, count)).toBeLessThanOrEqual(1);
	});

	test("counts the time it plays, and waits while something covers it", () => {
		let clock = new Clock();
		clock.pace = 4;
		playSecond(clock, 60);
		expect(clock.played).toBeCloseTo(1000);
		clock.isHeld = true;
		expect(playSecond(clock, 60)).toBe(0);
		expect(clock.played).toBeCloseTo(1000);
		expect(clock.isPaused).toBe(false);
	});

	test("gives up the time a page was away", () => {
		let clock = new Clock();
		clock.pace = 4;
		clock.advance(0, () => {});
		expect(
			clock.advance(
				60_000,
				() => {},
				() => 0,
			),
		).toBe(24);
	});

	test("gives up steps that take too long", () => {
		let clock = new Clock();
		clock.pace = 4;
		let time = 0;
		let step = () => (time += 10);
		clock.advance(0, step, () => time);
		expect(clock.advance(100, step, () => time)).toBe(3);
		expect(clock.advance(100, step, () => time)).toBe(0);
	});
});
