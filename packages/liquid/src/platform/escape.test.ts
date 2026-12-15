/**
 * Runs the shared escape cases against the portable variant, checks the threads pool resolves
 * it, holds it to a regular-expression replace over a generated corpus, and runs the cases
 * under Bun in a child process, which must resolve the `bun` variant.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import platform from "#platform/escape";

import { ESCAPE_CASES } from "./escape.cases.js";
import web from "./escape.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

/** The entities a regular-expression replace writes, the reference every variant matches. */
const ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

describe("the web variant", () => {
	test.each(ESCAPE_CASES)("$name", (entry) => {
		expect(web.escapeHTML(entry.text)).toBe(entry.expected);
	});

	test("writes what a regular-expression replace writes, for every pair of characters", () => {
		let characters = ["a", " ", "&", "<", ">", '"', "'", "é", "😀", "\n", ";", "#"];
		for (let first of characters) {
			for (let second of characters) {
				for (let text of [first + second, `${first}xx${second}`, `${second}${first}${second}`]) {
					expect(web.escapeHTML(text)).toBe(text.replace(/[&<>"']/g, (char) => ENTITIES[char]!));
				}
			}
		}
	});

	test("returns a text with nothing to replace as the same string", () => {
		let text = "nothing to replace";
		expect(web.escapeHTML(text)).toBe(text);
	});
});

describe("#platform/escape", () => {
	test("resolves the web variant in the threads pool", () => {
		expect(platform.variant).toBe("web");
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the bun variant under Bun, holding every case",
		async () => {
			let probe = fileURLToPath(new URL("./escape.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as { variant: string; observed: string[] };
			expect(report.variant).toBe("bun");
			expect(report.observed).toEqual(ESCAPE_CASES.map((entry) => entry.expected));
		},
		30_000,
	);
});
