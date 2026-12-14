/**
 * Tests for `predictionError`: for every whole-block mode, size and border case it equals the
 * squared error of the block the decoder's predictor writes, so ranking modes by it picks the
 * same mode as predicting each one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import { predictBlock, STRIDE, U_OFFSET, WORK_SIZE, Y_OFFSET } from "../vp8/predict.js";

import { predictionError } from "./prediction-error.js";
import { squaredError } from "./transform.js";

/** A work area of deterministic noise, with extremes that make TrueMotion clamp. */
function noise(seed: number): Uint8ClampedArray {
	let work = new Uint8ClampedArray(WORK_SIZE);
	let state = seed;
	for (let index = 0; index < work.length; index++) {
		state = (Math.imul(state, 1_103_515_245) + 12_345) >>> 0;
		let value = state >>> 24;
		if (value < 32) value = 0;
		if (value > 224) value = 255;
		work[index] = value;
	}
	return work;
}

describe("predictionError", () => {
	for (let [label, at, size] of [
		["16×16 luma", Y_OFFSET, 16],
		["8×8 chroma", U_OFFSET, 8],
	] as const) {
		for (let [x, y] of [
			[0, 0],
			[1, 0],
			[0, 1],
			[3, 2],
		] as const) {
			test(`matches the predicted block's error for ${label} at (${x}, ${y})`, () => {
				for (let seed = 1; seed <= 8; seed++) {
					let source = noise(seed * 7);
					for (let mode = 0; mode < 4; mode++) {
						let work = noise(seed);
						let error = predictionError(source, work, at, size, mode, y > 0, x > 0);
						predictBlock(work, at, size, mode, x, y);
						expect(error).toBe(squaredError(source, work, at, STRIDE, size, size));
					}
				}
			});
		}
	}
});
