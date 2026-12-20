/**
 * Per-game settings: every preset is a complete, valid set, the catalog describes every key a
 * preset sets, and choices read from outside are checked against the catalog before a game uses
 * them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { GameSettings } from "./settings";

import { DEFAULT_SETTINGS, parseSettings, PRESETS, SETTINGS, settingsFor } from "./settings";

describe("settings catalog", () => {
	test("describes every key of every preset, and nothing more", () => {
		for (let preset of Object.values(PRESETS)) {
			expect(Object.keys(preset).sort()).toEqual(
				[...SETTINGS.map((setting) => setting.key), "preset"].sort(),
			);
		}
	});

	test("lists each key once", () => {
		let keys = SETTINGS.map((setting) => setting.key);
		expect(new Set(keys).size).toBe(keys.length);
	});

	test("every preset is valid by its own catalog", () => {
		for (let preset of Object.values(PRESETS)) {
			expect(isSuccess(parseSettings(preset))).toBe(true);
		}
	});

	test("a number setting's range holds its presets' values", () => {
		for (let setting of SETTINGS) {
			if (setting.kind !== "number") continue;
			expect(setting.min).toBeLessThan(setting.max);
			for (let preset of Object.values(PRESETS)) {
				let value = preset[setting.key] as number;
				expect(value).toBeGreaterThanOrEqual(setting.min);
				expect(value).toBeLessThanOrEqual(setting.max);
			}
		}
	});

	test("new games default to the Realistic preset", () => {
		expect(DEFAULT_SETTINGS).toEqual(PRESETS.realistic);
	});

	test("the Sandbox preset gives the player every government and no constraints", () => {
		expect(PRESETS.sandbox.mode).toBe("sandbox");
		expect(PRESETS.sandbox.failures).toBe("off");
		expect(PRESETS.sandbox.hazards).toBe("off");
		expect(PRESETS.realistic.mode).toBe("municipal");
	});
});

describe("settingsFor", () => {
	test("returns a preset with the chosen overrides, still naming the preset", () => {
		let chosen = settingsFor("relaxed", { busOperation: "contracted", reservePrice: 0.5 });
		if (isFailure(chosen)) throw chosen.error;
		expect(chosen.data).toEqual({
			...PRESETS.relaxed,
			busOperation: "contracted",
			reservePrice: 0.5,
		});
		expect(chosen.data.preset).toBe("relaxed");
	});

	test("refuses an override outside the catalog", () => {
		let chosen = settingsFor("realistic", {
			failures: "always",
		} as unknown as Partial<GameSettings>);
		expect(isFailure(chosen)).toBe(true);
	});
});

describe("parseSettings", () => {
	test("names every problem with the key it belongs to", () => {
		let parsed = parseSettings({
			...PRESETS.realistic,
			mode: "dictatorship",
			reservePrice: 3,
			startYear: "2025",
			colour: "blue",
		});
		if (isSuccess(parsed)) throw new Error("expected a failure");
		expect(parsed.error.issues).toEqual([
			{ key: "mode", problem: "unknown-option" },
			{ key: "reservePrice", problem: "out-of-range" },
			{ key: "startYear", problem: "wrong-type" },
			{ key: "colour", problem: "unknown-setting" },
		]);
	});

	test("names a missing key", () => {
		let { busOperation: _, ...rest } = PRESETS.realistic;
		let parsed = parseSettings(rest);
		if (isSuccess(parsed)) throw new Error("expected a failure");
		expect(parsed.error.issues).toEqual([{ key: "busOperation", problem: "missing" }]);
	});

	test("refuses an unknown preset and anything that is no object", () => {
		expect(isFailure(parseSettings({ ...PRESETS.realistic, preset: "hard" }))).toBe(true);
		expect(isFailure(parseSettings(null))).toBe(true);
		expect(isFailure(parseSettings([]))).toBe(true);
	});

	test("refuses a fractional year where whole steps are required", () => {
		let parsed = parseSettings({ ...PRESETS.realistic, startYear: 2025.5 });
		if (isSuccess(parsed)) throw new Error("expected a failure");
		expect(parsed.error.issues).toEqual([{ key: "startYear", problem: "out-of-range" }]);
	});
});
