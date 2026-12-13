/**
 * The process side of `bench/run.ts`: bundled with the cases and run under Node or Bun, it
 * times one library on one case and records the longest stretch the event loop could not run,
 * watched by a 1 ms interval, then prints both as one line of JSON.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Suite } from "../../../scripts/bench-images/suite.js";

/** One library on one case: milliseconds per call and the longest block per call. */
export interface Measurement {
	median: number;
	p95: number;
	/** The median over calls of each call's longest event-loop block, in milliseconds. */
	block: number;
	/** The worst block any timed call had. */
	blockMax: number;
	samples: number;
	size?: number;
	/** Why the library was not timed. */
	verdict?: string;
}

/** Discarded calls before timing, then the timed window and the fewest timed calls. */
const SAMPLES = { warmupMs: 500, timeMs: 3_000, minSamples: 10, maxSamples: 400 };

/** The value at `at` (0–1) of `sorted`. */
function quantile(sorted: number[], at: number): number {
	return sorted[Math.min(sorted.length - 1, Math.floor(at * sorted.length))] ?? Number.NaN;
}

/** Resolves after `ms` milliseconds, giving the probe a turn. */
function sleep(ms: number): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * A 1 ms interval that remembers the widest gap between its ticks since the last `reset()`;
 * a gap is time the event loop spent in someone's synchronous work.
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

/** Times `run` until the window closes, recording each call's duration and longest block. */
async function sample(run: () => unknown): Promise<{ times: number[]; blocks: number[] }> {
	let start = performance.now();
	for (let calls = 0; calls < 2 || performance.now() - start < SAMPLES.warmupMs; calls++)
		await run();
	let loop = probe();
	let times: number[] = [];
	let blocks: number[] = [];
	start = performance.now();
	while (times.length < SAMPLES.minSamples || performance.now() - start < SAMPLES.timeMs) {
		await sleep(2);
		loop.reset();
		let before = performance.now();
		await run();
		let took = performance.now() - before;
		await sleep(2);
		times.push(took);
		blocks.push(Math.min(loop.widest(), took));
		if (times.length >= SAMPLES.maxSamples) break;
	}
	loop.stop();
	return { times, blocks };
}

/**
 * Prints one measurement for `<case> <library>` as a line of JSON on stdout.
 *
 * @param suite - The cases, bundled into this process.
 * @param argv - The case and library indexes.
 */
export async function runChild(suite: Suite, argv: string[]): Promise<void> {
	let [caseIndex, libraryIndex] = argv.map(Number);
	let benchCase = suite.cases[caseIndex ?? -1];
	let library = benchCase?.libraries[libraryIndex ?? -1];
	let tasks = await benchCase?.prepare();
	let task = tasks?.find((candidate) => candidate.library === library?.name);
	let none = { median: Number.NaN, p95: Number.NaN, block: Number.NaN, blockMax: Number.NaN };
	let result: Measurement = { ...none, samples: 0, verdict: "unavailable" };
	if (task?.run) {
		let run = task.run;
		let first = await Promise.resolve()
			.then(run)
			.then(
				(output) => ({ output }),
				(error: unknown) => ({ error }),
			);
		if ("error" in first) result = { ...none, samples: 0, verdict: "unsupported" };
		else {
			let { times, blocks } = await sample(run);
			let sortedTimes = [...times].sort((a, b) => a - b);
			let sortedBlocks = [...blocks].sort((a, b) => a - b);
			result = {
				median: quantile(sortedTimes, 0.5),
				p95: quantile(sortedTimes, 0.95),
				block: quantile(sortedBlocks, 0.5),
				blockMax: sortedBlocks.at(-1) ?? Number.NaN,
				samples: times.length,
				size: first.output instanceof Uint8Array ? first.output.byteLength : undefined,
			};
		}
	}
	process.stdout.write(`${JSON.stringify(result)}\n`);
	process.exit(0);
}
