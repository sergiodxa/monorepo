/**
 * Renders measured codec benchmarks as the Markdown a package README shows between its
 * `<!-- bench:start -->` and `<!-- bench:end -->` markers: the machine, then one time table per
 * runtime (or one with a Runtime column), then the encoded sizes when the cases wrote files.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Measurement } from "./child.js";

/** The marker that opens the generated block. */
export const START_MARKER = "<!-- bench:start -->";

/** The marker that closes the generated block. */
export const END_MARKER = "<!-- bench:end -->";

/** A runtime the benchmarks ran under. */
export interface Runtime {
	id: string;
	/** Its name and version as the table prints them, e.g. `Node 26.15.0`. */
	label: string;
}

/** A column: the library's name as the README prints it, with its version. */
export interface Column {
	name: string;
	label: string;
}

/** Everything one package's block is rendered from. */
export interface Report {
	layout: "tables" | "rows";
	rowHeader: string;
	/** Cells show each call's longest event-loop block in place of the 95th percentile. */
	blocking?: boolean;
	cases: string[];
	columns: Column[];
	runtimes: Runtime[];
	/** Measurements keyed by {@link resultKey}. */
	results: Map<string, Measurement>;
	/** The machine the numbers came from, e.g. `Apple M5 (10 cores), macOS 27.0.1`. */
	machine: string;
	/** The day of the run, `YYYY-MM-DD`. */
	date: string;
}

/** The key a measurement is stored under in {@link Report.results}. */
export function resultKey(runtime: string, benchCase: string, library: string): string {
	return `${runtime}\u0000${benchCase}\u0000${library}`;
}

/** Milliseconds with one decimal, two below 1 ms where one would round most cells to 0.x. */
function milliseconds(value: number): string {
	return value < 1 ? value.toFixed(2) : value.toFixed(1);
}

/**
 * A time cell: the median, then the 95th percentile in parentheses or, for a blocking report,
 * the longest event-loop block after a slash when one was watched; a dash for a disqualified library.
 */
function timeCell(measurement: Measurement | undefined, blocking: boolean): string {
	if (!measurement || measurement.unavailable) return "";
	if (measurement.verdict) return "–";
	if (!measurement.samples) return "";
	if (blocking) {
		let median = milliseconds(measurement.median);
		return measurement.block === undefined
			? median
			: `${median} / ${milliseconds(measurement.block)}`;
	}
	return `${milliseconds(measurement.median)} (${milliseconds(measurement.p95)})`;
}

/** A byte count in KB below a megabyte and MB above, as file sizes are usually read. */
function bytes(size: number): string {
	if (size < 1_000_000) return `${Math.round(size / 1_000)} KB`;
	return `${(size / 1_000_000).toFixed(2)} MB`;
}

/** A Markdown table; numeric columns after `leading` are right-aligned. */
function table(header: string[], rows: string[][], leading: number): string {
	let align = header.map((_, index) => (index < leading ? "---" : "--:"));
	return [header, align, ...rows].map((cells) => `| ${cells.join(" | ")} |`).join("\n");
}

/** The time tables in the report's layout. */
function timeTables(report: Report): string[] {
	let cell = (runtime: string, benchCase: string, column: Column) =>
		timeCell(
			report.results.get(resultKey(runtime, benchCase, column.name)),
			report.blocking ?? false,
		);
	if (report.layout === "rows") {
		let columns = report.columns.filter((column) =>
			report.runtimes.some((runtime) =>
				report.cases.some((benchCase) => cell(runtime.id, benchCase, column) !== ""),
			),
		);
		let rows = report.cases.flatMap((benchCase) =>
			report.runtimes.map((runtime) => [
				benchCase,
				runtime.label,
				...columns.map((column) => cell(runtime.id, benchCase, column)),
			]),
		);
		let header = [report.rowHeader, "Runtime", ...columns.map((column) => column.label)];
		return [table(header, rows, 2)];
	}
	return report.runtimes.map((runtime) => {
		let columns = report.columns.filter((column) =>
			report.cases.some((benchCase) => cell(runtime.id, benchCase, column) !== ""),
		);
		let rows = report.cases.map((benchCase) => [
			benchCase,
			...columns.map((column) => cell(runtime.id, benchCase, column)),
		]);
		return table([runtime.label, ...columns.map((column) => column.label)], rows, 1);
	});
}

/** The encoded-size table, or `undefined` when no case wrote a file. */
function sizeTable(report: Report): string | undefined {
	let size = (benchCase: string, column: Column) => {
		for (let runtime of report.runtimes) {
			let measured = report.results.get(resultKey(runtime.id, benchCase, column.name))?.size;
			if (measured !== undefined) return measured;
		}
		return undefined;
	};
	let cases = report.cases.filter((benchCase) =>
		report.columns.some((column) => size(benchCase, column) !== undefined),
	);
	if (cases.length === 0) return undefined;
	let columns = report.columns.filter((column) =>
		cases.some((benchCase) => size(benchCase, column) !== undefined),
	);
	let rows = cases.map((benchCase) => [
		benchCase,
		...columns.map((column) => {
			let measured = size(benchCase, column);
			return measured === undefined ? "" : bytes(measured);
		}),
	]);
	return table(["File size", ...columns.map((column) => column.label)], rows, 1);
}

/**
 * The generated block, markers included: the run's machine and date, the time tables, and the
 * size table when an encoder ran.
 */
export function renderReport(report: Report): string {
	let runtimes = report.runtimes.map((runtime) => runtime.label).join(" and ");
	let measured = report.blocking
		? "Median milliseconds per call / the longest event-loop block during it, watched by a 1 ms " +
			"interval (median over calls); lower is better. A dash marks a library that cannot do the case. "
		: "Median milliseconds per call, with the 95th percentile in parentheses; lower is better. ";
	let caption =
		measured +
		`Measured on ${report.machine} with ${runtimes} on ${report.date}, each library ` +
		"timed in its own process on the benchmark bundled by `bun build`, as an application ships it.";
	let sizes = sizeTable(report);
	let parts = [caption, ...timeTables(report)];
	if (sizes) parts.push(sizes);
	return [START_MARKER, "", ...parts.flatMap((part) => [part, ""]), END_MARKER].join("\n");
}

/**
 * `readme` with the text between its bench markers replaced by `block`, or `null` when the
 * README lacks either marker.
 */
export function replaceBlock(readme: string, block: string): string | null {
	let start = readme.indexOf(START_MARKER);
	let end = readme.indexOf(END_MARKER, start);
	if (start === -1 || end === -1) return null;
	return readme.slice(0, start) + block + readme.slice(end + END_MARKER.length);
}
