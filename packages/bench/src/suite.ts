/**
 * The shape a package's `bench/cases.ts` exports, read by both `sdxc-bench compare` and the
 * `@sdxc/bench/vitest` registration, so one list of cases and libraries drives the README table
 * measured on bundled code and the quick Vitest benchmarks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, wrap } from "@sdxc/result";

/** How long a measurement runs, shared by the JavaScript loop and any native harness. */
export interface SampleOptions {
	/** Milliseconds of calls discarded before timing starts. */
	warmupMs: number;
	/** Milliseconds of timed calls, extended until `minSamples` calls are timed. */
	timeMs: number;
	minSamples: number;
}

/** A column of the README table: one library, described without its work. */
export interface Library {
	/** Identifies the library across cases, and heads its column when no `title` is set. */
	name: string;
	/** The column header with `{version}` where the version goes, e.g. "pdf.js {version} `JpegImage`". */
	title?: string;
	/** The npm package whose installed version labels the column. */
	package?: string;
	/** Runs outside JavaScript, so its time is the same in every runtime and measured once. */
	native?: boolean;
	/** The version a native library reports, or `undefined` when it is not installed. */
	version?: () => string | undefined;
}

/** A library's work on one case, with the case's input already bound. */
export interface Task {
	library: string;
	/** One call of the timed work; resolves to its output (pixels, or an encoded file). */
	run?: () => unknown;
	/** Milliseconds per call timed by a harness outside JavaScript, `undefined` when unavailable. */
	measure?: (options: SampleOptions) => Promise<number[] | undefined>;
}

/** One row of the README table: the same input handed to every library. */
export interface BenchCase {
	name: string;
	/** Every library writes a file, so the README also compares the bytes each one wrote. */
	encodes?: boolean;
	libraries: Library[];
	/** Builds the input and binds every library to it; `undefined` drops the row on this machine. */
	prepare(): Promise<Task[] | undefined>;
}

/** Every case a package compares, and how its README lays them out. */
export interface Suite {
	/**
	 * `tables` writes one table per runtime with the runtime in its corner; `rows` writes one
	 * table with a Runtime column, two rows per case.
	 */
	layout: "tables" | "rows";
	/** The header of the case column in the `rows` layout. */
	rowHeader?: string;
	cases: BenchCase[];
	/**
	 * Also records each call's longest event-loop block, watched by a 1 ms interval, for work a
	 * server runs between requests, where the longest stall matters as much as the total.
	 */
	blocking?: boolean;
	/** Why `output` disqualifies a library, or `undefined` when it matches the first library's. */
	verify?: (output: unknown, reference: unknown) => string | undefined;
	/**
	 * Packages loaded from node_modules instead of bundled: native addons, and libraries that read
	 * data files beside their own code, as a consumer's bundler also leaves them out.
	 */
	external?: string[];
}

/** A library defined against one case's input, before the input exists. */
export interface LibraryDefinition<Input> extends Library {
	run?: (input: Input) => unknown;
	measure?: (input: Input, options: SampleOptions) => Promise<number[] | undefined>;
}

/**
 * A case whose input is built only when a process prepares it, so a run that measures one
 * library on one case builds one input.
 *
 * @param definition - The row name, how to build its input, and each library's work on it.
 * @returns The case with its input type erased into the tasks `prepare` binds.
 * @example defineCase({ name: "decode card", input: () => file, libraries: [{ name: "x", run: decode }] })
 */
export function defineCase<Input>(definition: {
	name: string;
	encodes?: boolean;
	input: () => Input | undefined | Promise<Input | undefined>;
	libraries: LibraryDefinition<Input>[];
}): BenchCase {
	return {
		name: definition.name,
		encodes: definition.encodes,
		libraries: definition.libraries.map(({ run: _run, measure: _measure, ...library }) => library),
		async prepare() {
			let input = await definition.input();
			if (input === undefined) return undefined;
			return definition.libraries.map(({ name, run, measure }) => ({
				library: name,
				run: run && (() => run(input)),
				measure: measure && ((options: SampleOptions) => measure(input, options)),
			}));
		},
	};
}

/**
 * Runs `task` once and checks its output against `reference`'s with the suite's `verify`,
 * before any timing: a library that throws, or returns different pixels, is never timed. A task
 * timed outside JavaScript has nothing to check and passes.
 *
 * @returns The verdict that disqualifies the task, or the output it produced.
 */
export async function verifyTask(
	suite: Suite,
	task: Task,
	reference: Task | undefined,
): Promise<{ verdict: string } | { output: unknown }> {
	if (!task.run) return { output: undefined };
	let output = await wrap(async () => task.run?.());
	if (isFailure(output)) return { verdict: "fails" };
	if (!suite.verify || !reference?.run || reference === task) return { output: output.data };
	let expected = await wrap(async () => reference.run?.());
	if (isFailure(expected)) return { verdict: "reference fails" };
	let verdict = suite.verify(output.data, expected.data);
	return verdict ? { verdict } : { output: output.data };
}
