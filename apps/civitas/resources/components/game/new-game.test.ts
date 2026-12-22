/**
 * Reading the new-city form into settings the engine accepts, naming every setting and option,
 * and the side panel's "modified" mark.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { PRESETS, SETTINGS } from "~/app/services/simulation/settings";

import { localeFor } from "./language";
import {
	groupName,
	optionLabel,
	readSettings,
	readStart,
	rulesLabel,
	settingGroups,
	settingLabel,
} from "./new-game";

const ENGLISH = localeFor("en");

const SPANISH = localeFor("es");

/** A form holding the given fields. */
function form(fields: Record<string, string>): FormData {
	let data = new FormData();
	for (let [name, value] of Object.entries(fields)) data.set(name, value);
	return data;
}

describe("readStart", () => {
	test("founds the empty map unless the form picks a built start", () => {
		let empty = new FormData();
		empty.set("start", "empty");
		let built = new FormData();
		built.set("start", "buenos-aires");
		let unknown = new FormData();
		unknown.set("start", "atlantis");

		expect(readStart(new FormData())).toBeUndefined();
		expect(readStart(empty)).toBeUndefined();
		expect(readStart(built)).toBe("buenos-aires");
		expect(readStart(unknown)).toBeUndefined();
	});
});

describe("readSettings", () => {
	test("takes a preset whole when no field changes it", () => {
		let result = readSettings(form({ preset: "relaxed" }));

		expect(result).toEqual({ status: "success", data: PRESETS.relaxed });
	});

	test("applies fields over the preset, reading shares in percent", () => {
		let result = readSettings(
			form({ preset: "realistic", failures: "off", leaseTransferDuty: "3.5", startYear: "1950" }),
		);

		expect(result.status).toBe("success");
		if (result.status !== "success") return;
		expect(result.data.failures).toBe("off");
		expect(result.data.leaseTransferDuty).toBeCloseTo(0.035);
		expect(result.data.startYear).toBe(1950);
		expect(rulesLabel(ENGLISH, result.data)).toBe("Realistic, modified");
		expect(rulesLabel(SPANISH, result.data)).toBe("Realista, con cambios");
	});

	test("returns the engine's issues for a value out of range", () => {
		let result = readSettings(form({ preset: "sandbox", startYear: "1700" }));

		expect(result.status).toBe("failure");
		if (result.status !== "failure") return;
		expect(result.error.issues).toEqual([{ key: "startYear", problem: "out-of-range" }]);
	});

	test("falls back to Realistic for a preset the form should not send", () => {
		let result = readSettings(form({ preset: "hardcore" }));

		expect(result.status === "success" && result.data.preset).toBe("realistic");
	});
});

describe("copy", () => {
	test("names every group, setting and option the engine offers in both languages", () => {
		for (let locale of [ENGLISH, SPANISH]) {
			for (let setting of SETTINGS) {
				expect(groupName(locale, setting.group), setting.group).not.toBe(setting.group);
				expect(settingLabel(locale, setting.key), setting.key).not.toBe(setting.key);
				if (setting.kind !== "choice") continue;
				for (let option of setting.options) {
					expect(optionLabel(locale, setting.key, option), `${setting.key}.${option}`).not.toBe(
						option,
					);
				}
			}
		}
	});

	test("groups every setting once, in the engine's order", () => {
		let grouped = settingGroups().flatMap((group) => group.settings);

		expect(grouped.map((setting) => setting.key).sort()).toEqual(
			SETTINGS.map((setting) => setting.key).sort(),
		);
	});

	test("names an unchanged preset plainly", () => {
		expect(rulesLabel(ENGLISH, PRESETS.sandbox)).toBe("Sandbox");
	});
});
