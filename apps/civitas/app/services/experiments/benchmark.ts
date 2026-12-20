/**
 * Headless benchmarks of the simulation engine: fixed, seeded workloads timed tick by tick and
 * system by system, with peak heap, save size and the change stream a renderer would receive.
 * They measure the engine alone, so a result never includes drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "~/app/services/simulation/system";
import type { WorldConfig } from "~/app/services/simulation/types";

import { DAY, YEAR } from "~/app/services/simulation/calendar";
import { SYSTEMS, Simulation } from "~/app/services/simulation/engine";

import type { StepRejection } from "./city";

import { layoutGridCity } from "./city";

/** Every workload `runBench` knows, in the order it runs them. */
export const BENCH_WORKLOADS = [
	"empty-year",
	"city-20y",
	"city-128x96",
	"city-256x192",
	"city-512x384",
] as const;

/** One workload's name. */
export type BenchWorkloadName = (typeof BENCH_WORKLOADS)[number];

/** Whether `name` is a workload `runBench` can run. */
export function isBenchWorkload(name: string): name is BenchWorkloadName {
	return (BENCH_WORKLOADS as ReadonlyArray<string>).includes(name);
}

/** A fixed, seeded run to time. */
export interface Workload {
	name: string;
	description: string;
	config: Partial<WorldConfig>;
	/** Whether to lay out the grid city before the clock starts. */
	city: boolean;
	/** Simulated minutes to run. */
	minutes: number;
	/** Simulated days to record the change stream for, after the timed run. */
	changeDays: number;
	/** Whether the workload is one of a series that differs only in map size. */
	scaling?: boolean;
}

/** Wall time one system spent across a workload. */
export interface SystemTiming {
	name: string;
	runs: number;
	totalMs: number;
	meanMs: number;
	/** Its share of the time spent in ticks, between 0 and 1. */
	share: number;
}

/** The cost of saving and resuming a world, and of the changes it streams to a renderer. */
export interface PersistenceResult {
	snapshotMs: number;
	stringifyMs: number;
	parseMs: number;
	restoreMs: number;
	/** UTF-8 bytes of the save as JSON. */
	saveBytes: number;
	/** UTF-8 bytes of each simulated day's changes as JSON. */
	changeBytesPerDay: { mean: number; p95: number; max: number };
	changesPerDay: number;
}

/** What one workload measured. */
export interface WorkloadResult {
	name: string;
	description: string;
	map: { width: number; height: number };
	simulatedDays: number;
	ticks: number;
	wallMs: number;
	daysPerSecond: number;
	/** Most ticks run only hourly systems; the daily and monthly ones show at p99 and max. */
	tickMs: { p50: number; p95: number; p99: number; max: number };
	systems: SystemTiming[];
	/** The largest heap in use, sampled at the start and after every simulated day. */
	peakHeapBytes: number;
	/** Residents when the run ends, so a reader sees how developed the city was. */
	population: number;
	scaling: boolean;
	persistence: PersistenceResult;
	/** Layout steps the engine refused, which the workload ran without. */
	rejections: StepRejection[];
}

/** A whole benchmark run. */
export interface BenchReport {
	/** The JavaScript runtime and its version, since timings only compare within one. */
	runtime: string;
	quick: boolean;
	workloads: WorkloadResult[];
}

/** Options for `runBench`. */
export interface BenchOptions {
	/** Shrinks every workload to a few simulated days, to check the harness rather than time it. */
	quick?: boolean;
	/** The workloads to run; all of them when left out. */
	only?: ReadonlyArray<string>;
}

/** The seed every workload founds its world from, so runs compare across machines and commits. */
const BENCH_SEED = "civitas-bench";

/** Simulated days of change stream each workload records after its timed run. */
const CHANGE_DAYS = 30;

/** The map sizes the scaling series runs, from the default map up to sixteen times its area. */
const SCALING_MAPS: ReadonlyArray<{ width: number; height: number }> = [
	{ width: 128, height: 96 },
	{ width: 256, height: 192 },
	{ width: 512, height: 384 },
];

/** The workloads, full length or shrunk to a few days with `quick`. */
export function benchWorkloads(quick = false): Workload[] {
	let changeDays = quick ? 1 : CHANGE_DAYS;
	return [
		{
			name: "empty-year",
			description: "An empty 512×384 world stepped through one year",
			config: { seed: BENCH_SEED, width: 512, height: 384 },
			city: false,
			minutes: quick ? 2 * DAY : YEAR,
			changeDays,
		},
		{
			name: "city-20y",
			description: "The grid city on the default map, run for 20 years",
			config: { seed: BENCH_SEED },
			city: true,
			minutes: quick ? 2 * DAY : 20 * YEAR,
			changeDays,
		},
		...SCALING_MAPS.map(({ width, height }) => ({
			name: `city-${width}x${height}`,
			description: `The grid city on a ${width}×${height} map, run for 2 years`,
			config: { seed: BENCH_SEED, width, height },
			city: true,
			minutes: quick ? 2 * DAY : 2 * YEAR,
			changeDays,
			scaling: true,
		})),
	];
}

/** Runs the workloads `options` select, one after another, each from a fresh world. */
export function runBench(options: BenchOptions = {}): BenchReport {
	let quick = options.quick ?? false;
	let workloads = benchWorkloads(quick).filter(
		(workload) => options.only === undefined || options.only.includes(workload.name),
	);
	return { runtime: runtime(), quick, workloads: workloads.map(runWorkload) };
}

/**
 * Times `workload`: founds its world, lays out its city, then steps tick by tick with every
 * system's `run` wrapped in a timer, which is put back when the run ends. After the timed run
 * it saves, restores and streams changes from the world it reached.
 */
export function runWorkload(workload: Workload): WorkloadResult {
	collectGarbage();
	let sim = Simulation.create(workload.config, { trackChanges: false });
	let rejections = workload.city ? layoutGridCity(sim) : [];
	let timings = SYSTEMS.map((system) => ({ name: system.name, runs: 0, totalMs: 0 }));
	let originals = SYSTEMS.map((system) => Object.getOwnPropertyDescriptor(system, "run"));
	let tickMs: number[] = [];
	let peakHeapBytes = heapUsed();
	let end = sim.time + workload.minutes;
	let started = performance.now();
	try {
		SYSTEMS.forEach((system, index) => {
			let run = originals[index]?.value as System["run"] | undefined;
			let timing = timings[index];
			if (run === undefined) return;
			system.run = (world) => {
				let before = performance.now();
				run.call(system, world);
				if (timing === undefined) return;
				timing.totalMs += performance.now() - before;
				timing.runs++;
			};
		});
		while (sim.time < end) {
			let before = performance.now();
			sim.step();
			tickMs.push(performance.now() - before);
			if (sim.time % DAY === 0) peakHeapBytes = Math.max(peakHeapBytes, heapUsed());
		}
	} finally {
		SYSTEMS.forEach((system, index) => {
			let original = originals[index];
			if (original !== undefined) Object.defineProperty(system, "run", original);
		});
	}
	let wallMs = performance.now() - started;
	let tickTotal = tickMs.reduce((sum, ms) => sum + ms, 0);
	let simulatedDays = workload.minutes / DAY;
	let { width, height } = sim.world.data.config;
	return {
		name: workload.name,
		description: workload.description,
		map: { width, height },
		simulatedDays,
		ticks: tickMs.length,
		wallMs,
		daysPerSecond: simulatedDays / (wallMs / 1000),
		tickMs: {
			p50: percentile(tickMs, 0.5),
			p95: percentile(tickMs, 0.95),
			p99: percentile(tickMs, 0.99),
			max: Math.max(0, ...tickMs),
		},
		systems: timings.map((timing) => ({
			...timing,
			meanMs: timing.runs === 0 ? 0 : timing.totalMs / timing.runs,
			share: tickTotal === 0 ? 0 : timing.totalMs / tickTotal,
		})),
		peakHeapBytes,
		population: sim.world.data.stats.population,
		scaling: workload.scaling ?? false,
		persistence: measurePersistence(sim, workload.changeDays),
		rejections,
	};
}

/**
 * Times a snapshot, its JSON save and a restore from that save, then resumes the restored world
 * with change tracking on and sizes each simulated day's changes as the renderer receives them.
 */
function measurePersistence(sim: Simulation, changeDays: number): PersistenceResult {
	let started = performance.now();
	let state = sim.snapshot();
	let snapshotMs = performance.now() - started;

	started = performance.now();
	let save = JSON.stringify(state);
	let stringifyMs = performance.now() - started;

	started = performance.now();
	let parsed = JSON.parse(save) as Parameters<typeof Simulation.restore>[0];
	let parseMs = performance.now() - started;

	started = performance.now();
	let restored = Simulation.restore(parsed, { trackChanges: true });
	let restoreMs = performance.now() - started;

	restored.takeChanges();
	let bytes: number[] = [];
	let changes = 0;
	for (let day = 1; day <= changeDays; day++) {
		restored.advanceTo(restored.time + DAY);
		let taken = restored.takeChanges();
		changes += taken.length;
		bytes.push(byteLength(JSON.stringify(taken)));
	}
	return {
		snapshotMs,
		stringifyMs,
		parseMs,
		restoreMs,
		saveBytes: byteLength(save),
		changeBytesPerDay: {
			mean: bytes.length === 0 ? 0 : bytes.reduce((sum, size) => sum + size, 0) / bytes.length,
			p95: percentile(bytes, 0.95),
			max: Math.max(0, ...bytes),
		},
		changesPerDay: changeDays === 0 ? 0 : changes / changeDays,
	};
}

/** The nearest-rank `fraction` percentile of `values`, 0 for none. */
export function percentile(values: ReadonlyArray<number>, fraction: number): number {
	if (values.length === 0) return 0;
	let sorted = [...values].sort((a, b) => a - b);
	let rank = Math.ceil(fraction * sorted.length) - 1;
	return sorted[Math.min(sorted.length - 1, Math.max(0, rank))] ?? 0;
}

/** The report as tables: throughput and memory, time per system, persistence and scaling. */
export function formatBenchReport(report: BenchReport): string {
	let sections: string[] = [
		`Civitas engine benchmark on ${report.runtime}${report.quick ? " (quick: harness check, not a timing)" : ""}\n`,
		table(
			[
				"Workload",
				"Map",
				"Days",
				"Days/s",
				"Tick p50 ms",
				"Tick p95 ms",
				"Tick p99 ms",
				"Tick max ms",
				"Peak heap MB",
				"Population",
			],
			report.workloads.map((workload) => [
				workload.name,
				`${workload.map.width}×${workload.map.height}`,
				fixed(workload.simulatedDays, 0),
				fixed(workload.daysPerSecond, 1),
				fixed(workload.tickMs.p50, 3),
				fixed(workload.tickMs.p95, 3),
				fixed(workload.tickMs.p99, 3),
				fixed(workload.tickMs.max, 3),
				fixed(workload.peakHeapBytes / 1024 / 1024, 1),
				String(workload.population),
			]),
		),
		"Time per system, ms per simulated day (share of tick time)\n",
		table(
			["System", ...report.workloads.map((workload) => workload.name)],
			SYSTEMS.map((system) => [
				system.name,
				...report.workloads.map((workload) => {
					let timing = workload.systems.find((entry) => entry.name === system.name);
					if (timing === undefined) return "–";
					let perDay = timing.totalMs / workload.simulatedDays;
					return `${fixed(perDay, 3)} (${fixed(timing.share * 100, 0)}%)`;
				}),
			]),
		),
		"Saves and the change stream\n",
		table(
			[
				"Workload",
				"Save KB",
				"Snapshot ms",
				"Stringify ms",
				"Parse ms",
				"Restore ms",
				"Changes/day",
				"Change KB/day",
				"p95 KB/day",
			],
			report.workloads.map(({ name, persistence }) => [
				name,
				fixed(persistence.saveBytes / 1024, 1),
				fixed(persistence.snapshotMs, 2),
				fixed(persistence.stringifyMs, 2),
				fixed(persistence.parseMs, 2),
				fixed(persistence.restoreMs, 2),
				fixed(persistence.changesPerDay, 1),
				fixed(persistence.changeBytesPerDay.mean / 1024, 2),
				fixed(persistence.changeBytesPerDay.p95 / 1024, 2),
			]),
		),
	];
	let scaling = report.workloads.filter((workload) => workload.scaling);
	let [smallest] = scaling;
	if (smallest !== undefined && scaling.length > 1) {
		sections.push(
			"Scaling: ms per simulated day, and growth over the smallest map\n",
			table(
				["System", ...scaling.map((workload) => `${workload.map.width}×${workload.map.height}`)],
				[
					["tiles", ...scaling.map((workload) => growth(tiles(workload), tiles(smallest)))],
					...[...SYSTEMS.map((system) => system.name), "total"].map((name) => [
						name,
						...scaling.map((workload) =>
							growth(msPerDay(workload, name), msPerDay(smallest, name), 3),
						),
					]),
				],
			),
		);
	}
	let rejected = report.workloads.flatMap((workload) =>
		workload.rejections.map((entry) => `  ${workload.name}: ${entry.step} (${entry.code})\n`),
	);
	if (rejected.length > 0) sections.push(`Layout steps refused\n${rejected.join("")}`);
	return sections.join("\n");
}

/** `name`'s wall time per simulated day in `workload`, or every system's together for `total`. */
function msPerDay(workload: WorkloadResult, name: string): number {
	let systems = workload.systems.filter((entry) => name === "total" || entry.name === name);
	return systems.reduce((sum, entry) => sum + entry.totalMs, 0) / workload.simulatedDays;
}

/** A workload's map area in tiles. */
function tiles(workload: WorkloadResult): number {
	return workload.map.width * workload.map.height;
}

/** `value` with how many times `base` it is, as `12.3 (×4.0)`. */
function growth(value: number, base: number, digits = 0): string {
	let factor = base === 0 ? "–" : `×${fixed(value / base, 1)}`;
	return `${fixed(value, digits)} (${factor})`;
}

/** Right-aligned columns under a heading line. */
function table(headings: string[], rows: string[][]): string {
	let lines = [headings, ...rows];
	let widths = headings.map((_, index) =>
		Math.max(...lines.map((line) => line[index]?.length ?? 0)),
	);
	return lines
		.map((line) => `${line.map((cell, index) => cell.padStart(widths[index] ?? 0)).join("  ")}\n`)
		.join("");
}

/** `value` with `digits` decimals. */
function fixed(value: number, digits: number): string {
	return value.toFixed(digits);
}

/** UTF-8 bytes `text` takes, which is what a save file or a worker message costs. */
function byteLength(text: string): number {
	return new TextEncoder().encode(text).length;
}

/** Bytes of JavaScript heap in use now. */
function heapUsed(): number {
	return process.memoryUsage().heapUsed;
}

/** Collects garbage when the runtime allows it, so one workload's heap starts clean of another's. */
function collectGarbage() {
	let host = globalThis as { Bun?: { gc(force: boolean): void }; gc?: () => void };
	if (host.Bun !== undefined) host.Bun.gc(true);
	else host.gc?.();
}

/** The runtime this process runs on, as `bun 1.3.0` or `node 24.1.0`. */
function runtime(): string {
	let bun = process.versions.bun;
	return bun === undefined ? `node ${process.versions.node}` : `bun ${bun}`;
}
