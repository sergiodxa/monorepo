/**
 * Checks each function subpath of `@sdxc/webp` exports only that function and, bundled under
 * Bun, keeps only the modules it needs: no subpath pulls in the codec object, and none carries
 * another function's lossy or lossless encoder, or decoder.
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
}

/** One subpath, the codec functions its bundle may define and the module paths it must leave out. */
interface Expectation {
	entry: string;
	functions: string[];
	absent: string[];
}

/** A path ending in `/` stands for every module in that folder. */
const EXPECTATIONS: Expectation[] = [
	{
		entry: "decode",
		functions: ["decode"],
		absent: [
			"src/encode.ts",
			"src/encode-container.ts",
			"src/vp8-enc/",
			"src/vp8l-enc/",
			"src/probe.ts",
			"src/sniff.ts",
		],
	},
	{
		entry: "encode",
		functions: ["encode"],
		absent: [
			"src/decode.ts",
			"src/frame.ts",
			"src/source.ts",
			"src/alpha.ts",
			"src/vp8/decode.ts",
			"src/vp8l/",
		],
	},
	{
		entry: "probe",
		functions: ["probe"],
		absent: [
			"src/decode.ts",
			"src/encode.ts",
			"src/vp8/header.ts",
			"src/vp8/decode.ts",
			"src/vp8/tables.ts",
			"src/vp8l/decode.ts",
			"src/vp8l/bit-reader.ts",
			"src/vp8-enc/",
			"src/vp8l-enc/",
		],
	},
	{
		entry: "sniff",
		functions: ["sniff"],
		absent: [
			"src/decode.ts",
			"src/encode.ts",
			"src/probe.ts",
			"src/vp8/",
			"src/vp8l/",
			"src/vp8-enc/",
			"src/vp8l-enc/",
		],
	},
];

let report: Record<string, Bundle> = {};

beforeAll(async () => {
	let probe = fileURLToPath(new URL("./entries.probe.ts", import.meta.url));
	let { stdout } = await execFileAsync("bun", [probe], { maxBuffer: 1 << 24 });
	report = JSON.parse(stdout) as Record<string, Bundle>;
}, 60_000);

describe("@sdxc/webp entry points", () => {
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
});
