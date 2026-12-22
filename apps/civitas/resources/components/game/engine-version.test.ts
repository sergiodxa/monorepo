/**
 * The engine wording: labels, the note that newer rules apply to new cities only, and the
 * notice for each refusal to start an engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { ArchivedEngine } from "~/app/services/engines/catalog";

import { EngineError } from "~/app/services/engines/catalog";

import {
	engineFailureText,
	engineLabel,
	engineNote,
	failureNotice,
	failureReport,
} from "./engine-version";
import { localeFor } from "./language";

const ENGLISH = localeFor("en");

/** An archived engine with the given version. */
function archived(version: string): ArchivedEngine {
	return {
		version,
		protocol: 1,
		fingerprint: "f",
		features: [],
		worker: `/engines/${version}/worker.js`,
		frozen: "2026-12-20",
	};
}

const ARCHIVE = [archived("2026.12.1"), archived("2026.12.20")];

describe("engineLabel", () => {
	test("names the page's own build the development build", () => {
		expect(engineLabel(ENGLISH, "dev")).toBe("Development build");
		expect(engineLabel(ENGLISH, "2026.12.20")).toBe("2026.12.20");
	});
});

describe("engineNote", () => {
	test("says nothing when a new city would run on the same engine", () => {
		expect(engineNote(ENGLISH, "2026.12.20", { dev: false, archive: ARCHIVE })).toBeNull();
		expect(engineNote(ENGLISH, "dev", { dev: true, archive: ARCHIVE })).toBeNull();
	});

	test("says newer rules apply to new cities only when the city runs an older engine", () => {
		expect(engineNote(ENGLISH, "2026.12.1", { dev: false, archive: ARCHIVE })).toContain(
			"newer rules apply to new cities only",
		);
	});
});

describe("engineFailureText", () => {
	test("names the engine a save needs when it is no longer served", () => {
		let error = new EngineError("unknown-engine", "not served");

		expect(engineFailureText(ENGLISH, error, "2025.1.1")).toBe(
			"This save needs engine 2025.1.1, which isn't available here. Found a new city to keep playing.",
		);
	});
});

describe("failureNotice", () => {
	test("tells a crash when the city stopped and that its last save is safe", () => {
		let notice = failureNotice(ENGLISH, { code: "crashed", time: 0, detail: "Error: boom" });

		expect(notice.title).toBe("The simulation stopped");
		expect(notice.text).toBe(
			"The simulation stopped at Jan 1 · Year 1, 00:00 because of an error. Your last save is safe.",
		);
	});

	test("tells a save that could not be restored that the city could not start", () => {
		let notice = failureNotice(localeFor("es"), {
			code: "invalid-save",
			time: null,
			check: "shape",
			detail: "bad",
		});

		expect(notice.title).toBe("La ciudad no pudo arrancar");
	});

	test("turns a crash that repeats after loading the last save into a dead end", () => {
		let crash = { code: "crashed" as const, time: 0, detail: "Error: boom" };

		expect(failureNotice(ENGLISH, crash).retry).toBe("last");
		expect(failureNotice(ENGLISH, crash, { repeated: true, save: null })).toMatchObject({
			text: "The last save stops again on the same error. You can found a new city while we fix it.",
			retry: null,
		});
		expect(failureNotice(ENGLISH, crash, { repeated: true, save: 0 }).retry).toBe("save");
	});

	test("writes the details for a bug report with the engine and when it stopped", () => {
		expect(failureReport({ code: "crashed", time: 90, detail: "Error: boom" }, "dev")).toBe(
			"Civitas dev · crashed · minute 90\n\nError: boom",
		);
	});
});
