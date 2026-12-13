/**
 * The process side of `bench:images`: bundled with one package's cases and run under Node or
 * Bun, it lists the cases or times one library on one case and prints the result as JSON, so
 * every measurement starts in a fresh process with nothing else warmed up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { SampleOptions, Suite } from "./suite.js";

import { verifyTask } from "./suite.js";

/** The case and library list the runner reads before measuring anything. */
export interface Listing {
	layout: Suite["layout"];
	rowHeader?: string;
	cases: Array<{
		name: string;
		libraries: Array<{
			name: string;
			title?: string;
			package?: string;
			native?: boolean;
			version?: string;
		}>;
	}>;
}

/** One library's time on one case, in milliseconds per call. */
export interface Measurement {
	median: number;
	p95: number;
	samples: number;
	/** Bytes of the output, when the library writes a file. */
	size?: number;
	/** Why the library was not timed: it threw, or its output differs from the first library's. */
	verdict?: string;
	/** The case's input could not be built on this machine. */
	unavailable?: boolean;
}

/** How long each library runs per case; slow calls still get `minSamples` timed calls. */
const SAMPLE_OPTIONS: SampleOptions = { warmupMs: 500, timeMs: 2_500, minSamples: 10 };

/** Calls kept per measurement, so a sub-millisecond call stops growing the sample array. */
const MAX_SAMPLES = 5_000;

/** The value at `quantile` (0–1) of samples sorted ascending. */
function quantile(sorted: number[], at: number): number {
	return sorted[Math.min(sorted.length - 1, Math.floor(at * sorted.length))] ?? Number.NaN;
}

/** Times `run` after a warmup, at least `minSamples` calls and at least `timeMs` long. */
async function sample(run: () => unknown, options: SampleOptions): Promise<number[]> {
	let start = performance.now();
	for (let calls = 0; calls < 3 || performance.now() - start < options.warmupMs; calls++) {
		await run();
	}
	let samples: number[] = [];
	start = performance.now();
	while (samples.length < options.minSamples || performance.now() - start < options.timeMs) {
		let before = performance.now();
		await run();
		samples.push(performance.now() - before);
		if (samples.length >= MAX_SAMPLES) break;
	}
	return samples;
}

/** The median and 95th percentile of `samples`. */
function summarize(samples: number[]): Pick<Measurement, "median" | "p95" | "samples"> {
	let sorted = [...samples].sort((a, b) => a - b);
	return { median: quantile(sorted, 0.5), p95: quantile(sorted, 0.95), samples: sorted.length };
}

/** Times library `libraryIndex` on case `caseIndex` in this process. */
async function measure(
	suite: Suite,
	caseIndex: number,
	libraryIndex: number,
): Promise<Measurement> {
	let none = { median: Number.NaN, p95: Number.NaN, samples: 0 };
	let tasks = await suite.cases[caseIndex]?.prepare();
	let library = suite.cases[caseIndex]?.libraries[libraryIndex];
	let task = tasks?.find((candidate) => candidate.library === library?.name);
	if (!tasks || !task) return { ...none, unavailable: true };
	if (task.measure) {
		let samples = await task.measure(SAMPLE_OPTIONS);
		return samples && samples.length > 0 ? summarize(samples) : { ...none, unavailable: true };
	}
	if (!task.run) return { ...none, unavailable: true };
	let checked = await verifyTask(suite, task, tasks[0]);
	if ("verdict" in checked) return { ...none, verdict: checked.verdict };
	let size =
		suite.cases[caseIndex]?.encodes && checked.output instanceof Uint8Array
			? checked.output.byteLength
			: undefined;
	return { ...summarize(await sample(task.run, SAMPLE_OPTIONS)), size };
}

/**
 * Prints `suite`'s listing for `list`, or one measurement for `run <case> <library>`, as one
 * line of JSON on stdout; exits 2 on any other arguments.
 *
 * @param suite - The package's cases, bundled into this process.
 * @param argv - The arguments after the bundle's path.
 */
export async function runChild(suite: Suite, argv: string[]): Promise<void> {
	let [mode, caseIndex, libraryIndex] = argv;
	if (mode === "list") {
		let listing: Listing = {
			layout: suite.layout,
			rowHeader: suite.rowHeader,
			cases: suite.cases.map((benchCase) => ({
				name: benchCase.name,
				libraries: benchCase.libraries.map(({ version, ...library }) => ({
					...library,
					version: version?.(),
				})),
			})),
		};
		process.stdout.write(`${JSON.stringify(listing)}\n`);
		return;
	}
	if (mode === "run" && caseIndex !== undefined && libraryIndex !== undefined) {
		let result = await measure(suite, Number(caseIndex), Number(libraryIndex));
		process.stdout.write(`${JSON.stringify(result)}\n`);
		return;
	}
	process.stderr.write("Usage: <bundle> list | run <case> <library>\n");
	process.exitCode = 2;
}
