/**
 * Runs the shared text cases against every variant directly and through `encode`, checks the
 * threads pool resolves the `node` variant, and runs the cases under Bun in a child process,
 * which must resolve `bun`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import platform from "#platform/text";

import bun from "./text.bun.js";
import { bodyOf, TEXT_CASES, throughEncode, throughVariant } from "./text.cases.js";
import node from "./text.node.js";
import web from "./text.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

describe.each([bun, node, web])("the $variant variant", (variant) => {
	test.each(TEXT_CASES)("writes $name in place", (entry) => {
		expect(throughVariant(variant, entry)).toBe(bodyOf(entry));
	});
});

describe("#platform/text", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.each(TEXT_CASES)("encodes $name", (entry) => {
		expect(throughEncode(entry)).toBe(entry.expected);
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the bun variant under Bun, holding every case",
		async () => {
			let probe = fileURLToPath(new URL("./text.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe], { maxBuffer: 1 << 24 });
			let report = JSON.parse(stdout) as { variant: string; observed: string[] };
			expect(report.variant).toBe("bun");
			expect(report.observed).toEqual(TEXT_CASES.map((entry) => entry.expected));
		},
		30_000,
	);
});
