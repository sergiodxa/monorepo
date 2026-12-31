/**
 * Checks that each function of `@sdxc/gif` is the only export of its entry point, and that its
 * bundle leaves out the modules of the others, so reading a file ships no encoder.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { beforeAll, expect, test } from "vitest";

const execFileAsync = promisify(execFile);

/** What only reading needs. */
const READING = ["src/decode-job.ts", "src/lzw-decoder.ts", "src/input.ts"];

/** What only writing needs. */
const WRITING = ["src/encode-job.ts", "src/lzw-encoder.ts", "src/palette.ts", "src/writer.ts"];

/** Each entry point, its export, and the modules its bundle leaves out. */
const ENTRIES: ReadonlyArray<[entry: string, name: string, absent: string[]]> = [
	["decode", "decode", ["src/decode-animation.ts", ...WRITING]],
	["decode-animation", "decodeAnimation", ["src/decode.ts", ...WRITING]],
	["encode", "encode", ["src/encode-animation.ts", ...READING]],
	["encode-animation", "encodeAnimation", ["src/encode.ts", ...READING]],
	["probe", "probe", [...READING, ...WRITING]],
	["sniff", "sniff", ["src/scanner.ts", ...READING, ...WRITING]],
];

let report: Record<string, string[]> = {};

beforeAll(async () => {
	let probe = fileURLToPath(new URL("./entries.probe.ts", import.meta.url));
	let { stdout } = await execFileAsync("bun", [probe], { maxBuffer: 1 << 24 });
	report = JSON.parse(stdout) as Record<string, string[]>;
}, 60_000);

test.each(ENTRIES)("/%s exports only %s", async (entry, name) => {
	let module: object = await import(`./${entry}.js`);
	expect(Object.keys(module)).toEqual([name]);
});

test.each(ENTRIES)("/%s bundles only what it needs", (entry, _, absent) => {
	expect(report[entry]).toContain(`src/${entry}.ts`);
	for (let path of ["src/codec.ts", ...absent]) expect(report[entry]).not.toContain(path);
});

test("the root bundles the codec without the animations", () => {
	expect(report["index"]).toContain("src/codec.ts");
	expect(report["index"]).not.toContain("src/encode-animation.ts");
});
