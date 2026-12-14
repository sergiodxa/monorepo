/**
 * The process side of `sdxc-bench compare`: bundled with one package's cases and run under Node
 * or Bun, it lists the cases or times one library on one case and prints the result as JSON, so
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
	blocking?: boolean;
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
	/** The median over calls of each call's longest event-loop block, for a blocking suite. */
	block?: number;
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

/** Resolves after `ms` milliseconds, giving the block probe a turn. */
function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * A 1 ms interval that remembers the widest gap between its ticks since the last `reset()`;
 * a gap is time the event loop spent in synchronous work.
 */
function probe(): { reset(): void; widest(): number; stop(): void } {
	let last = performance.now();
	let widest = 0;
	let timer = setInterval(() => {
		let now = performance.now();
		widest = Math.max(widest, now - last);
		last = now;
	}, 1);
	return {
		reset() {
			last = performance.now();
			widest = 0;
		},
		widest: () => widest,
		stop: () => clearInterval(timer),
	};
}

/**
 * Times `run` as {@link sample} does and records each call's longest event-loop block, capped
 * at the call's own duration; the loop idles 2 ms around each call so the probe sees its edges.
 */
async function sampleBlocking(
	run: () => unknown,
	options: SampleOptions,
): Promise<{ times: number[]; blocks: number[] }> {
	let start = performance.now();
	for (let calls = 0; calls < 3 || performance.now() - start < options.warmupMs; calls++) {
		await run();
	}
	let loop = probe();
	let times: number[] = [];
	let blocks: number[] = [];
	start = performance.now();
	while (times.length < options.minSamples || performance.now() - start < options.timeMs) {
		await sleep(2);
		loop.reset();
		let before = performance.now();
		await run();
		let took = performance.now() - before;
		await sleep(2);
		times.push(took);
		blocks.push(Math.min(loop.widest(), took));
		if (times.length >= MAX_SAMPLES) break;
	}
	loop.stop();
	return { times, blocks };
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
	if (!suite.blocking) return { ...summarize(await sample(task.run, SAMPLE_OPTIONS)), size };
	let { times, blocks } = await sampleBlocking(task.run, SAMPLE_OPTIONS);
	return { ...summarize(times), block: summarize(blocks).median, size };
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
			blocking: suite.blocking,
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
