/**
 * Runs the shared CRC-32 cases against both variants on Node, checks the threads pool resolves
 * the `node` variant, and runs the cases under Bun in a child process, which must resolve the
 * same file and answer the same values.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import platform from "#platform/crc32";

import type { Crc32Outcome } from "./crc32.cases.js";

import { CRC32_CASES } from "./crc32.cases.js";
import node from "./crc32.node.js";
import web from "./crc32.web.js";

const execFileAsync = promisify(execFile);

describe.each([node, web])("the $variant variant", (variant) => {
	test.each(CRC32_CASES)("answers $name", (check) => {
		let { actual, expected } = check.run(variant);
		expect(actual).toBe(expected);
	});
});

describe("#platform/crc32", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test("resolves the node variant under Bun, answering every case exactly", async () => {
		let probe = fileURLToPath(new URL("./crc32.probe.ts", import.meta.url));
		let { stdout } = await execFileAsync("bun", [probe]);
		let report = JSON.parse(stdout) as {
			variant: string;
			outcomes: (Crc32Outcome & { name: string })[];
		};

		expect(report.variant).toBe("node");
		expect(report.outcomes.map((outcome) => outcome.name)).toEqual(
			CRC32_CASES.map((check) => check.name),
		);
		for (let outcome of report.outcomes)
			expect(outcome.actual, outcome.name).toBe(outcome.expected);
	}, 30_000);
});
