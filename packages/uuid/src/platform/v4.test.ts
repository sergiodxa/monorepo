/**
 * Runs the shared v4 cases against the Node variant's generator and through `@sdxc/uuid/v4`,
 * checks the threads pool resolves the `node` variant and that the portable one leaves
 * generation to Web Crypto, and runs the cases under Bun in a child process.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { describe, expect, test } from "vitest";

import platform from "#platform/v4";

import { generateUUID } from "../v4.js";

import { V4_CASES } from "./v4.cases.js";
import node from "./v4.node.js";
import web from "./v4.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

describe("the node variant", () => {
	test.each(V4_CASES)("$name", ({ run }) => {
		let { actual, expected } = run(() => node.generate());
		expect(actual).toEqual(expected);
	});
});

describe("the web variant", () => {
	test("leaves generation to Web Crypto", () => {
		expect(web.generate).toBeUndefined();
	});
});

describe("#platform/v4", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.each(V4_CASES)("generates through @sdxc/uuid/v4: $name", ({ run }) => {
		let { actual, expected } = run(generateUUID);
		expect(actual).toEqual(expected);
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the web variant under Bun, holding every case",
		async () => {
			let probe = fileURLToPath(new URL("./v4.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as { variant: string; observed: unknown[] };
			expect(report.variant).toBe("web");
			expect(report.observed).toEqual(V4_CASES.map((entry) => entry.run(generateUUID).expected));
		},
		30_000,
	);
});
