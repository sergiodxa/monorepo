/**
 * Checks each function subpath of `@sdxc/jpeg` exports only that function and, bundled under
 * Bun, keeps only the modules it needs: no subpath pulls in the codec object, and none carries
 * another function's encoder or decoder, its thread handler included. Split into chunks, each
 * handler is a chunk of its own, which is the file a thread imports.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { beforeAll, describe, expect, test } from "vitest";

const execFileAsync = promisify(execFile);

/** What `entries.probe.ts` reports for one bundled entry point. */
interface Bundle {
	modules: string[];
	functions: string[];
	bytes: number;
	/** The package modules of each output of a split build. */
	chunks: string[][];
}

/** One subpath, the codec functions its bundle may define and the module paths it must leave out. */
interface Expectation {
	entry: string;
	functions: string[];
	absent: string[];
	/** The thread handler the subpath bundles, which a split build puts in a chunk alone. */
	handler?: string;
}

/** A path ending in `/` stands for every module in that folder. */
const EXPECTATIONS: Expectation[] = [
	{
		entry: "decode",
		functions: ["decode", "sniff"],
		handler: "src/decode.task.ts",
		absent: [
			"src/encode.ts",
			"src/encode-job.ts",
			"src/encode.task.ts",
			"src/encoder.ts",
			"src/bit-writer.ts",
			"src/fdct.ts",
			"src/entropy.ts",
			"src/probe.ts",
		],
	},
	{
		entry: "encode",
		functions: ["encode"],
		handler: "src/encode.task.ts",
		absent: [
			"src/decode.ts",
			"src/decode-job.ts",
			"src/decode.task.ts",
			"src/decoder.ts",
			"src/bit-reader.ts",
			"src/idct.ts",
			"src/markers.ts",
			"src/sniff.ts",
		],
	},
	{
		entry: "probe",
		functions: ["probe", "sniff"],
		absent: ["src/decode.ts", "src/decoder.ts", "src/idct.ts", "src/encode.ts", "src/encoder.ts"],
	},
	{
		entry: "sniff",
		functions: ["sniff"],
		absent: ["src/markers.ts", "src/decode.ts", "src/encode.ts", "src/probe.ts"],
	},
];

let report: Record<string, Bundle> = {};

beforeAll(async () => {
	let probe = fileURLToPath(new URL("./entries.probe.ts", import.meta.url));
	let { stdout } = await execFileAsync("bun", [probe], { maxBuffer: 1 << 24 });
	report = JSON.parse(stdout) as Record<string, Bundle>;
}, 60_000);

describe("@sdxc/jpeg entry points", () => {
	test("the root bundles the codec object and every function", () => {
		expect(report.index?.modules).toContain("src/codec.ts");
		expect(report.index?.functions).toEqual(["decode", "encode", "probe", "sniff"]);
	});

	test.each(EXPECTATIONS)("/$entry exports only its function", async ({ entry }) => {
		let module: object = await import(`./${entry}.js`);
		expect(Object.keys(module)).toEqual([entry]);
	});

	test.each(EXPECTATIONS)("/$entry keeps only what it needs", ({ entry, functions, absent }) => {
		let bundle = report[entry];
		expect(bundle?.functions).toEqual(functions);
		expect(bundle?.modules).not.toContain("src/codec.ts");
		for (let path of absent) {
			let kept = bundle?.modules.filter((module) =>
				path.endsWith("/") ? module.startsWith(path) : module === path,
			);
			expect(kept, `/${entry} bundles ${path}`).toEqual([]);
		}
		expect(bundle?.bytes).toBeLessThan(report.index?.bytes ?? 0);
	});

	test.each(EXPECTATIONS.filter((each) => each.handler))(
		"/$entry bundles its thread handler, a chunk of its own when split",
		({ entry, handler, absent }) => {
			let bundle = report[entry];
			expect(bundle?.modules).toContain(handler);
			let chunk = bundle?.chunks.find((modules) => modules.includes(handler ?? ""));
			expect(chunk).toEqual([handler]);
			let split = bundle?.chunks.flat() ?? [];
			for (let path of absent) expect(split, `/${entry} splits ${path} in`).not.toContain(path);
		},
	);
});
