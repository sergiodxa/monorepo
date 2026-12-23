/**
 * A save survives the trip through the browser's storage, and anything else is refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { expect, test } from "vitest";

import type { Save } from "./save";

import { newProgress } from "./engine";
import { DEFAULT_LOOK } from "./look";
import { readSave, SAVE_VERSION } from "./save";

const SAVE: Save = {
	version: SAVE_VERSION,
	seed: 12,
	look: { ...DEFAULT_LOOK, paint: "scarlet-gold" },
	progress: { ...newProgress(), bags: [{ floor: 1, room: 2, x: 40, y: 80, crystals: 9 }] },
};

test("reads back what was written", async () => {
	let read = await readSave(JSON.stringify(SAVE));

	expect(isSuccess(read) && read.data).toEqual(SAVE);
});

test.each(["", "{", "null", "{}", JSON.stringify({ ...SAVE, version: 0 })])(
	"refuses %j",
	async (stored) => {
		expect(isFailure(await readSave(stored))).toBe(true);
	},
);

test("fills what a save from before floors existed lacks, new for each reading", async () => {
	let { deepest: _, passages: __, time: ___, ...progress } = SAVE.progress;
	let old = { ...progress, bags: [{ room: 2, x: 40, y: 80, crystals: 9 }] };
	let stored = JSON.stringify({ ...SAVE, progress: old });
	let first = await readSave(stored);
	if (!isSuccess(first)) throw first.error;

	expect(first.data).toEqual(SAVE);
	first.data.progress.passages.push(3);
	let second = await readSave(stored);
	expect(isSuccess(second) && second.data.progress.passages).toEqual([]);
});
