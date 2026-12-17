/**
 * Bundles an application that decodes and encodes on threads with `bun build`, for Bun and for
 * Node, and runs it: split into chunks, each handler is a file a thread imports, carrying the
 * runtime's own zlib, and the work leaves the calling thread; in one file, the codec sees its
 * handler folded into the bundle and runs inline, and no thread imports the application.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, test } from "vitest";

const run = promisify(execFile);

/** What `bundled.probe.ts` reports for each `thread` setting. */
interface Report {
	/** Milliseconds of the calling thread's CPU time during each of three decodes. */
	decodeCpu: number[];
	encodeCpu: number[];
	pixels: number;
	bytes: number;
}

/** One build of the probe and what running it printed. */
interface Build {
	runtime: "bun" | "node";
	split: boolean;
	files: string[];
	/** The zlib variants any file of the build carries. */
	zlib: string[];
	starts: number;
	report: Record<"false" | "true", Report>;
}

let directory = "";
let builds: Build[] = [];

/** The zlib variants a chunk carries, from the module comments `bun build` writes. */
function variants(source: string): string[] {
	return [...source.matchAll(/^\/\/ .*platform\/(zlib\.\w+)\.ts$/gm)].map(([, name]) => name ?? "");
}

beforeAll(async () => {
	directory = await mkdtemp(join(tmpdir(), "sdxc-png-bundle-"));
	let entry = new URL("./bundled.probe.ts", import.meta.url).pathname;
	builds = await Promise.all(
		(["bun", "node"] as const).flatMap((runtime) =>
			[true, false].map(async (split) => {
				let outdir = join(directory, `${runtime}-${split ? "split" : "single"}`);
				let flags = [`--target=${runtime}`, `--outdir=${outdir}`, "--format=esm"];
				await run("bun", ["build", entry, ...flags, ...(split ? ["--splitting"] : [])]);
				let files = await readdir(outdir);
				let sources = await Promise.all(files.map((file) => readFile(join(outdir, file), "utf8")));
				let { stdout } = await run(runtime, [join(outdir, "bundled.probe.js")], {
					timeout: 120_000,
				});
				let lines = stdout.trim().split("\n");
				return {
					runtime,
					split,
					files,
					zlib: [...new Set(sources.flatMap(variants))].sort(),
					starts: lines.filter((line) => line === "started").length,
					report: JSON.parse(lines.at(-1) ?? "{}") as Build["report"],
				};
			}),
		),
	);
}, 240_000);

afterAll(async () => {
	await rm(directory, { recursive: true, force: true });
});

/** The middle of three or more numbers. */
function median(values: number[]): number {
	return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
}

describe("a bundled application", () => {
	test("never runs again on a thread, and gets the same pixels and bytes everywhere", () => {
		for (let build of builds) {
			expect(build.starts, `${build.runtime} split=${build.split}`).toBe(1);
			expect(build.report.true.pixels).toBe(build.report.false.pixels);
			expect(build.report.true.bytes).toBe(build.report.false.bytes);
		}
	});

	test("bundles the zlib of the runtime it targets, which its threads import too", () => {
		for (let build of builds) {
			let expected =
				build.runtime === "bun" ? ["zlib.bun", "zlib.node", "zlib.web"] : ["zlib.node"];
			expect(build.zlib, `${build.runtime} split=${build.split}`).toEqual(expected);
		}
	});

	/**
	 * The calling thread's CPU time, which other work on a loaded machine leaves alone. The
	 * best threaded run counts, since noise only adds time, and half the inline cost separates
	 * the outcomes: copying pixels stays under it, and a job run inline costs all of it.
	 */
	test("split into chunks, decodes and encodes off the calling thread", () => {
		for (let build of builds.filter((each) => each.split)) {
			expect(build.files.length, build.runtime).toBeGreaterThan(2);
			let { true: threaded, false: inline } = build.report;
			let decoding = median(inline.decodeCpu) / 2;
			let encoding = median(inline.encodeCpu) / 2;
			expect(Math.min(...threaded.decodeCpu), `${build.runtime} decode`).toBeLessThan(decoding);
			expect(Math.min(...threaded.encodeCpu), `${build.runtime} encode`).toBeLessThan(encoding);
		}
	});

	test("in one file, runs inline because the handler shares the application's file", () => {
		for (let build of builds.filter((each) => !each.split)) {
			expect(build.files, build.runtime).toEqual(["bundled.probe.js"]);
			let { true: threaded, false: inline } = build.report;
			let half = median(inline.decodeCpu) / 2;
			expect(median(threaded.decodeCpu), build.runtime).toBeGreaterThan(half);
		}
	});
});
