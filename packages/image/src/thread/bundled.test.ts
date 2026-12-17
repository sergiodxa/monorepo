/**
 * Bundles an application that resizes, blurs and quantizes on threads with `bun build`, for
 * Bun and for Node, and runs it: split into chunks, the resize and the transforms each have a
 * handler file a thread imports and the work leaves the calling thread; in one file, the
 * operations see their handlers folded into the bundle and run inline.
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

/** What `bundled.probe.ts` reports per operation and `thread` setting. */
interface Run {
	/** Milliseconds of the calling thread's CPU time for each of three runs. */
	cpu: number[];
	checksum: number;
}

/** One build of the probe and what running it printed. */
interface Build {
	runtime: "bun" | "node";
	split: boolean;
	/** The package modules of each output file that holds any. */
	chunks: string[][];
	starts: number;
	report: Record<string, Record<"false" | "true", Run>>;
}

let directory = "";
let builds: Build[] = [];

/** The image package's modules a bundled file holds, from the comments `bun build` writes. */
function modules(source: string): string[] {
	return [...source.matchAll(/^\/\/ .*packages\/image\/(src\/.+\.ts)$/gm)].map(
		([, path]) => path ?? "",
	);
}

beforeAll(async () => {
	directory = await mkdtemp(join(tmpdir(), "sdxc-image-bundle-"));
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
					chunks: sources.map(modules).filter((chunk) => chunk.length > 0),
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
	test("never runs again on a thread, and gets the same pixels threaded and inline", () => {
		for (let build of builds) {
			expect(build.starts, `${build.runtime} split=${build.split}`).toBe(1);
			for (let [name, runs] of Object.entries(build.report)) {
				expect(runs.true.checksum, name).toBe(runs.false.checksum);
			}
		}
	});

	test("split into chunks, gives the resize and the transforms a handler file each", () => {
		for (let build of builds.filter((each) => each.split)) {
			expect(build.chunks, build.runtime).toContainEqual(["src/resize/resize.task.ts"]);
			expect(build.chunks, build.runtime).toContainEqual(["src/transform/transform.task.ts"]);
		}
	});

	/**
	 * The calling thread's CPU time, which other work on a loaded machine leaves alone. The
	 * best threaded run counts, since noise only adds time, and half the inline cost separates
	 * the outcomes: copying pixels stays under it, and an operation run inline costs all of it.
	 */
	test("split into chunks, runs the operations off the calling thread", () => {
		for (let build of builds.filter((each) => each.split)) {
			for (let [name, runs] of Object.entries(build.report)) {
				let label = `${build.runtime} ${name}`;
				expect(Math.min(...runs.true.cpu), label).toBeLessThan(median(runs.false.cpu) / 2);
			}
		}
	});

	test("in one file, runs inline because the handlers share the application's file", () => {
		for (let build of builds.filter((each) => !each.split)) {
			expect(build.chunks, build.runtime).toHaveLength(1);
			for (let [name, runs] of Object.entries(build.report)) {
				let label = `${build.runtime} ${name}`;
				expect(median(runs.true.cpu), label).toBeGreaterThan(median(runs.false.cpu) / 2);
			}
		}
	});
});
