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
import { standingOf } from "./reputation";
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

test("a save from before the church keeps everything, with no god, no job and a neutral standing", async () => {
	let { god: _, jobs: __, reputation: ___, ...before } = SAVE.progress;
	let old = { ...before, coins: 812, crystals: 30, deepest: 6, day: 14 };
	let read = await readSave(JSON.stringify({ ...SAVE, progress: old }));
	if (!isSuccess(read)) throw read.error;

	let { god, jobs, reputation, ...kept } = read.data.progress;
	expect(kept).toEqual(old);
	expect({ god, jobs }).toEqual({ god: null, jobs: { taken: null, closed: [] } });
	expect(standingOf(reputation)).toBe("neutral");
});

test("keeps the god, the reputation and a job half done", async () => {
	let goal = { kind: "hunt", species: "bat", count: 5 } as const;
	let taken = { id: "4-1", goal, pay: 50, due: 6, done: 2 };
	let progress = { ...SAVE.progress, god: "neith" as const, reputation: 61 };
	let save: Save = {
		...SAVE,
		progress: { ...progress, jobs: { taken, closed: ["4-1"], depth: 3 } },
	};
	let read = await readSave(JSON.stringify(save));

	expect(isSuccess(read) && read.data).toEqual(save);
});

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
