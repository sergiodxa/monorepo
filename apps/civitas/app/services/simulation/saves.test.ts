/**
 * Every sample save kept in `app/test/saves`, each written by the code of its own version, loads
 * through the game's own path and runs past a month's and a year's end. A save rebuilt from
 * today's world carries today's fields, so only these catch a field a migration forgot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { SavedWorldState } from "./types";

import { MONTH, YEAR } from "./calendar";
import { Simulation } from "./engine";
import { sampleSaveName } from "./sample-save";
import { restoreState } from "./start";

/** Where `saves write` keeps one sample save per version. */
const SAVES_FOLDER = fileURLToPath(new URL("../../test/saves/", import.meta.url));

/** The kept saves' file names, oldest version first. */
const SAVES = readdirSync(SAVES_FOLDER)
	.filter((name) => /^v\d+\.json\.gz$/.test(name))
	.sort((a, b) => Number(a.slice(1).split(".")[0]) - Number(b.slice(1).split(".")[0]));

describe("sample saves", () => {
	test("include one written by the current version", () => {
		let version = Simulation.create({ width: 8, height: 8 }).snapshot().version;

		expect(SAVES).toContain(sampleSaveName(version));
	});

	test.each(SAVES)("%s loads and runs past a month's and a year's end", (name) => {
		let state = JSON.parse(
			gunzipSync(readFileSync(`${SAVES_FOLDER}${name}`)).toString(),
		) as SavedWorldState;

		let restored = restoreState(state, { trackChanges: false });
		if (isFailure(restored)) return expect.fail(restored.error.message);
		restored.data.advanceTo(state.time + YEAR + MONTH);

		expect(restored.data.world.data.time).toBe(state.time + YEAR + MONTH);
	});
});
