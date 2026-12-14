/**
 * Bundles an application that writes documents with their image work on threads with `bun
 * build`, for Bun and Node, and runs it: split into chunks, the image task is a file a thread
 * imports and the work leaves the calling thread; in one file, it runs inline.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFile } from "node:child_process";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { afterAll, beforeAll, describe, expect, test } from "vitest";

const run = promisify(execFile);

/** What `bundled.probe.ts` reports for each `thread` setting. */
interface Report {
	/** Milliseconds of the calling thread's CPU time during each of three posters. */
	cpu: number[];
	length: number;
	sum: number;
}

/** One build of the probe and what running it printed. */
interface Build {
	runtime: "bun" | "node";
	split: boolean;
	files: string[];
	starts: number;
	report: Record<"false" | "true", Report>;
}

let directory = "";
let builds: Build[] = [];

beforeAll(async () => {
	directory = await mkdtemp(join(tmpdir(), "sdxc-pdf-bundle-"));
	let entry = new URL("./bundled.probe.ts", import.meta.url).pathname;
	builds = await Promise.all(
		(["bun", "node"] as const).flatMap((runtime) =>
			[true, false].map(async (split) => {
				let outdir = join(directory, `${runtime}-${split ? "split" : "single"}`);
				let flags = [`--target=${runtime}`, `--outdir=${outdir}`, "--format=esm"];
				await run("bun", ["build", entry, ...flags, ...(split ? ["--splitting"] : [])]);
				let { stdout } = await run(runtime, [join(outdir, "bundled.probe.js")], {
					timeout: 60_000,
				});
				let lines = stdout.trim().split("\n");
				return {
					runtime,
					split,
					files: await readdir(outdir),
					starts: lines.filter((line) => line === "started").length,
					report: JSON.parse(lines.at(-1) ?? "{}") as Build["report"],
				};
			}),
		),
	);
}, 120_000);

afterAll(async () => {
	await rm(directory, { recursive: true, force: true });
});

/** The middle of three or more numbers. */
function median(values: number[]): number {
	return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
}

describe("a bundled application", () => {
	test("never runs again on a thread, and writes the same bytes everywhere", () => {
		for (let build of builds) {
			expect(build.starts, `${build.runtime} split=${build.split}`).toBe(1);
			expect(build.report.true.length).toBeGreaterThan(0);
			expect(build.report.true.length).toBe(build.report.false.length);
			expect(build.report.true.sum).toBe(build.report.false.sum);
		}
	});

	/**
	 * The calling thread's CPU time, which other work on a loaded machine leaves alone: images
	 * prepared on a thread cost it a fraction of the same work inline.
	 */
	test("split into chunks, prepares the images off the calling thread", () => {
		for (let build of builds.filter((each) => each.split)) {
			expect(build.files.length, build.runtime).toBeGreaterThan(2);
			let { true: threaded, false: inline } = build.report;
			expect(median(threaded.cpu), build.runtime).toBeLessThan(median(inline.cpu) / 3);
		}
	});

	test("in one file, runs inline because the task shares the application's file", () => {
		for (let build of builds.filter((each) => !each.split)) {
			expect(build.files, build.runtime).toEqual(["bundled.probe.js"]);
			let { true: threaded, false: inline } = build.report;
			expect(median(threaded.cpu), build.runtime).toBeGreaterThan(median(inline.cpu) / 2);
		}
	});
});
