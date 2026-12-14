/**
 * Runs the shared reader cases against every variant through the reader, checks the threads
 * pool resolves the `node` variant and that it falls back to assignment where code generation
 * is refused, and runs the cases under Bun in a child process, which must resolve `bun`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { afterEach, describe, expect, test, vi } from "vitest";

import platform from "#platform/reader";

import { read } from "../lib/parse.js";

import type { Reader } from "./reader.cases.js";
import type { ReaderPlatform } from "./types.js";

import bun from "./reader.bun.js";
import { outcome, READER_CASES, throughParse } from "./reader.cases.js";
import node from "./reader.node.js";
import web from "./reader.web.js";

const execFileAsync = promisify(execFile);

/** Whether a `bun` executable is on PATH, so the Bun half of the tests can run. */
const BUN_AVAILABLE = spawnSync("bun", ["--version"], { encoding: "utf8" }).status === 0;

/**
 * Reads with one variant, whichever the runtime resolves.
 *
 * @param variant - The variant to read with
 * @returns A reader the shared cases call
 */
function readerFor(variant: ReaderPlatform): Reader {
	return (source, delimiter, header) => read(source, delimiter, header, variant);
}

afterEach(() => {
	vi.unstubAllGlobals();
});

describe.each([bun, node, web])("the $variant variant", (variant) => {
	test.each(READER_CASES)("$name", (entry) => {
		expect(outcome(readerFor(variant), entry)).toEqual(entry.expected);
	});
});

describe("every variant", () => {
	test("reads the same rows and warnings from a long mixed export", () => {
		let records = Array.from(
			{ length: 2_000 },
			(_, index) =>
				`${index},"note ${index}, ""quoted""\r\nline",plain ${index},${index}" wide${index % 2 ? "\n" : "\r\n"}`,
		);
		let source = `id,note,label,size\r\n${records.join("")}`;
		let expected = read(source, ",", true, web);
		expect(read(source, ",", true, bun)).toEqual(expected);
		expect(read(source, ",", true, node)).toEqual(expected);
	});
});

describe("the node variant's record builder", () => {
	test("reuses one builder for a header it compiled before", () => {
		expect(node.compileRecord(["a", "b"])).toBe(node.compileRecord(["a", "b"]));
	});

	test("leaves a header naming __proto__ to assignment", () => {
		expect(node.compileRecord(["__proto__", "b"])).toBeUndefined();
	});

	test("leaves records to assignment where code generation is refused", () => {
		vi.stubGlobal(
			"Function",
			class {
				constructor() {
					throw new EvalError("Code generation from strings disallowed");
				}
			},
		);
		expect(node.compileRecord(["refused", "header"])).toBeUndefined();
		vi.unstubAllGlobals();
		expect(outcome(readerFor(node), READER_CASES[3]!)).toEqual(READER_CASES[3]!.expected);
	});
});

describe("#platform/reader", () => {
	test("resolves the node variant in the threads pool", () => {
		expect(platform.variant).toBe("node");
	});

	test.each(READER_CASES)("reads through parse: $name", (entry) => {
		expect(outcome(throughParse, entry)).toEqual(entry.expected);
	});

	test.skipIf(!BUN_AVAILABLE)(
		"resolves the bun variant under Bun, holding every case",
		async () => {
			let probe = fileURLToPath(new URL("./reader.probe.ts", import.meta.url));
			let { stdout } = await execFileAsync("bun", [probe]);
			let report = JSON.parse(stdout) as { variant: string; observed: unknown[] };
			expect(report.variant).toBe("bun");
			expect(report.observed).toEqual(READER_CASES.map((entry) => entry.expected));
		},
		30_000,
	);
});
