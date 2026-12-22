/**
 * Tests the flight of confetti as arithmetic: a seed repeats a burst, pieces leave the way their
 * cannon points, gravity brings them down at a settled speed, and each fades out and ends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Cannon, Launch } from "./physics.js";

import { isAlive, launch, opacity, step } from "./physics.js";
import { drawing } from "./shapes.js";

const CANNON: Cannon = { x: 100, y: 200, width: 0, aim: 0, speed: [500, 500], life: [2, 2] };

/** Still air with the usual pull and drag. */
const AIR = { gravity: 1, drag: 1, drift: 0 };

/** A repeatable source of draws. */
function seeded(seed: string): () => number {
	let random = createRandom(seed);
	return () => random.next();
}

/** A burst with any part overridden. */
function burst(overrides: Partial<Launch> = {}): Launch {
	return {
		count: 20,
		cannons: [CANNON],
		spread: 0,
		speed: 1,
		size: 1,
		life: 1,
		paints: [{ front: "red", back: "darkred" }],
		shapes: [drawing("circle")],
		next: seeded("confetti"),
		...overrides,
	};
}

describe("launch", () => {
	test("repeats a burst from the same seed", () => {
		expect(launch(burst())).toEqual(launch(burst()));
		expect(launch(burst({ next: seeded("other") }))).not.toEqual(launch(burst()));
	});

	test("throws straight up with no spread, and to both sides with one", () => {
		for (let piece of launch(burst())) {
			expect(piece.velocityX).toBeCloseTo(0);
			expect(piece.velocityY).toBeCloseTo(-500);
		}
		let sideways = launch(burst({ spread: 180 })).map((piece) => piece.velocityX);
		expect(Math.min(...sideways)).toBeLessThan(0);
		expect(Math.max(...sideways)).toBeGreaterThan(0);
	});

	test("shares the pieces between the cannons, each leaving from its strip", () => {
		let pieces = launch(
			burst({
				cannons: [
					{ ...CANNON, width: 40 },
					{ ...CANNON, x: 900 },
				],
			}),
		);
		expect(pieces.filter((piece) => piece.x === 900)).toHaveLength(10);
		for (let piece of pieces.filter((piece) => piece.x !== 900)) {
			expect(piece.x).toBeGreaterThanOrEqual(80);
			expect(piece.x).toBeLessThanOrEqual(120);
		}
	});

	test("points every cannon at the angle, the second mirroring the first", () => {
		let [left, right] = launch(burst({ cannons: [CANNON, CANNON], angle: 90 }));
		expect(left!.velocityX).toBeCloseTo(500);
		expect(right!.velocityX).toBeCloseTo(-500);
		expect(left!.velocityY).toBeCloseTo(0);
	});

	test("multiplies the usual speed, size and life", () => {
		let [usual] = launch(burst());
		let [doubled] = launch(burst({ speed: 2, size: 2, life: 2 }));
		expect(doubled!.velocityY).toBeCloseTo(usual!.velocityY * 2);
		expect(doubled!.size).toBeCloseTo(usual!.size * 2);
		expect(doubled!.life).toBeCloseTo(usual!.life * 2);
	});

	test("picks from every paint and shape", () => {
		let pieces = launch(
			burst({
				count: 60,
				paints: [
					{ front: "red", back: "darkred" },
					{ front: "blue", back: "navy" },
				],
				shapes: [drawing("heart"), drawing("star")],
			}),
		);
		let fronts = pieces.map((piece) => piece.paint.front);
		expect(new Set(fronts).size).toBe(2);
		expect(fronts.lastIndexOf("red")).toBeLessThan(fronts.indexOf("blue"));
		expect(new Set(pieces.map((piece) => piece.shape)).size).toBe(2);
	});
});

describe("step", () => {
	test("rises, turns back, and falls at a settled speed", () => {
		let [piece] = launch(burst({ count: 1 }));
		step([piece!], 0.1, AIR);
		expect(piece!.y).toBeLessThan(200);
		for (let frame = 0; frame < 240; frame++) step([piece!], 1 / 60, AIR);
		let speed = piece!.velocityY;
		expect(speed).toBeGreaterThan(250);
		step([piece!], 1 / 60, AIR);
		expect(piece!.velocityY).toBeCloseTo(speed, 0);
	});
});

describe("air", () => {
	/** Where one piece is after a second in `air`. */
	function settle(air: Partial<typeof AIR>) {
		let [piece] = launch(burst({ count: 1 }));
		for (let frame = 0; frame < 60; frame++) step([piece!], 1 / 60, { ...AIR, ...air });
		return piece!;
	}

	test("falls faster with more gravity, and rises with less than none", () => {
		expect(settle({ gravity: 2 }).y).toBeGreaterThan(settle({}).y);
		expect(settle({ gravity: -1 }).velocityY).toBeLessThan(0);
	});

	test("flies further with less drag, and drifts with the wind", () => {
		expect(settle({ gravity: 0, drag: 0 }).velocityY).toBeCloseTo(-500);
		expect(settle({ drift: 100 }).x - settle({}).x).toBeCloseTo(100);
	});
});

describe("isAlive and opacity", () => {
	test("fades a piece out at the end of its life", () => {
		let [piece] = launch(burst({ count: 1 }));
		expect(opacity(piece!)).toBe(1);
		piece!.age = 1.7;
		expect(opacity(piece!)).toBeCloseTo(0.5);
		piece!.age = 2;
		expect(opacity(piece!)).toBe(0);
		expect(isAlive(piece!, 1000)).toBe(false);
	});

	test("ends a piece that fell off the page, and keeps one still rising into it", () => {
		let [piece] = launch(burst({ count: 1 }));
		piece!.y = 5000;
		expect(isAlive(piece!, 1000)).toBe(true);
		piece!.velocityY = 10;
		expect(isAlive(piece!, 1000)).toBe(false);
	});
});
