/**
 * What the gauge reads out of frames whose times are known.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { beforeEach, describe, expect, test } from "vitest";

import { Gauge, READ_EVERY } from "./gauge";

/** The work of a frame, in milliseconds. */
const WORK = { before: 1, engine: 2, between: 0.5, drawing: 4, after: 0.5 } as const;

let gauge = new Gauge();
let now = 0;

/** Passes frames that each come some milliseconds after the one before, with the drawing some times slower. */
function pass(frames: number, wait: number, slower = 1): void {
	for (let frame = 0; frame < frames; frame++) {
		now += wait;
		let at = now + 0.25;
		gauge.begin(now, at);
		gauge.lap("rest", (at += WORK.before));
		gauge.lap("engine", (at += WORK.engine));
		gauge.lap("rest", (at += WORK.between));
		gauge.lap("drawing", (at += WORK.drawing * slower));
		gauge.end(at + WORK.after);
	}
}

beforeEach(() => {
	gauge = new Gauge();
	now = 1000;
});

test("says nothing happened before the first frame", () => {
	expect(gauge.read()).toEqual({
		rate: 0,
		work: { average: 0, worst: 0 },
		parts: { engine: 0, drawing: 0, rest: 0 },
		late: { count: 0, longest: 0 },
	});
});

test.each([30, 60, 120])("reads %d frames a second", (rate) => {
	pass(rate * 5, 1000 / rate);
	let { late, rate: read } = gauge.read();
	expect(read).toBeCloseTo(rate);
	expect(late.count).toBe(0);
	expect(late.longest).toBeCloseTo(1000 / rate);
});

test("shares the work of a frame out among its parts", () => {
	pass(60, 16);
	let { parts, work } = gauge.read();
	expect(parts.engine).toBeCloseTo(2);
	expect(parts.drawing).toBeCloseTo(4);
	expect(parts.rest).toBeCloseTo(2);
	expect(work.average).toBeCloseTo(8);
	expect(work.worst).toBeCloseTo(8);
});

test("tells the worst frame from the average", () => {
	pass(99, 10);
	pass(1, 10, 6);
	let { work } = gauge.read();
	expect(work.worst).toBeCloseTo(28);
	expect(work.average).toBeCloseTo(8.2);
});

test("forgets what happened before the last seconds", () => {
	pass(1, 900, 6);
	pass(500, 10);
	let { late, work } = gauge.read();
	expect(work.worst).toBeCloseTo(8);
	expect(late).toEqual({ count: 0, longest: 10 });
});

describe("late frames", () => {
	test("are the ones that missed a turn of the screen, with their real wait", () => {
		pass(100, 10);
		pass(2, 20);
		pass(1, 340);
		pass(50, 10);
		expect(gauge.read().late).toEqual({ count: 3, longest: 340 });
	});

	test("are all of them while the game runs at half of what it did", () => {
		pass(100, 8);
		gauge.read();
		pass(300, 16);
		expect(gauge.read().late.count).toBe(250);
	});

	test("leave out the time a page was away", () => {
		pass(100, 10);
		gauge.pause();
		pass(1, 60_000);
		pass(50, 10);
		let { late, rate } = gauge.read();
		expect(late).toEqual({ count: 0, longest: 10 });
		expect(rate).toBeCloseTo(100);
	});
});

test("tells of a new reading a few times a second", () => {
	let told = 0;
	gauge.onReading = () => told++;
	pass(200, 10);
	expect(told).toBe(2000 / READ_EVERY);
});
