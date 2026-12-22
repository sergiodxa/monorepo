/**
 * Headless benchmarks of the simulation engine: fixed, seeded workloads timed tick by tick and
 * system by system, with peak heap, save size and the change stream a renderer would receive.
 * They measure the engine alone, so a result never includes drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { iife } from "@sdxc/iife";
import { isFailure, success } from "@sdxc/result";

import type { ScenarioStart } from "~/app/services/content/files";
import type { FoundingRefused } from "~/app/services/simulation/founding";
import type { StepRejection } from "~/app/services/simulation/opening";
import type { WorldConfig } from "~/app/services/simulation/types";

import { defaultStart } from "~/app/services/content/files";
import { DAY, YEAR } from "~/app/services/simulation/calendar";
import { SYSTEMS, Simulation } from "~/app/services/simulation/engine";
import { foundScenario, isDeveloped } from "~/app/services/simulation/founding";
import { layoutGridCity } from "~/app/services/simulation/opening";

import type { MetropolisOptions } from "./metropolis";

import { METROPOLIS_SETTINGS, buildMetropolis } from "./metropolis";

/** Every workload `runBench` knows, in the order it runs them. */
export const BENCH_WORKLOADS = [
	"empty-year",
	"city-20y",
	"city-128x96",
	"city-256x192",
	"city-512x384",
	"metropolis-1m",
	"metropolis-4m",
	"metropolis-10m",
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
	/** A large city built before the clock starts, in place of the default grid. */
	metropolis?: MetropolisOptions;
	/** Runs only when `only` names it, since it takes minutes to build and run. */
	optIn?: boolean;
	/**
	 * The most heap the run may reach, in MiB: about a third over what it measured when set, so
	 * growth in memory fails the bench as it happens rather than when a browser tab runs out.
	 */
	heapCeilingMB: number;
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
	heapCeilingMB: number;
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
	/**
	 * The content and scenario every workload founds; a developed scenario replaces the grid
	 * city. The core content's default scenario when left out.
	 */
	start?: ScenarioStart;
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

/** Each scaling map's heap ceiling, in MiB. */
const SCALING_CEILINGS: Readonly<Record<string, number>> = {
	"128x96": 40,
	"256x192": 60,
	"512x384": 120,
};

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
			heapCeilingMB: 40,
		},
		{
			name: "city-20y",
			description: "The grid city on the default map, run for 20 years",
			config: { seed: BENCH_SEED },
			city: true,
			minutes: quick ? 2 * DAY : 20 * YEAR,
			changeDays,
			heapCeilingMB: 60,
		},
		...SCALING_MAPS.map(({ width, height }) => ({
			name: `city-${width}x${height}`,
			description: `The grid city on a ${width}×${height} map, run for 2 years`,
			config: { seed: BENCH_SEED, width, height },
			city: true,
			minutes: quick ? 2 * DAY : 2 * YEAR,
			changeDays,
			scaling: true,
			heapCeilingMB: SCALING_CEILINGS[`${width}x${height}`] ?? 120,
		})),
		{
			name: "metropolis-1m",
			description: "About a million residents in apartments on a 1,000×1,000 grid, run for a week",
			config: { seed: BENCH_SEED, width: 1000, height: 1000, settings: METROPOLIS_SETTINGS },
			city: false,
			metropolis: { columns: 95, rows: 48, fill: "apartments" },
			minutes: quick ? DAY : 7 * DAY,
			changeDays: 1,
			optIn: true,
			heapCeilingMB: 600,
		},
		{
			name: "metropolis-4m",
			description: "About four million residents in towers on a 1,000×1,000 grid, run for a week",
			config: { seed: BENCH_SEED, width: 1000, height: 1000, settings: METROPOLIS_SETTINGS },
			city: false,
			metropolis: { columns: 95, rows: 48, fill: "towers" },
			minutes: quick ? DAY : 7 * DAY,
			changeDays: 1,
			optIn: true,
			heapCeilingMB: 650,
		},
		{
			name: "metropolis-10m",
			description:
				"About ten million residents in a balanced city of mixed densities, avenues, its own " +
				"schools and care, grid contracts and estuary water plants on a 1,420×1,420 grid, run " +
				"for a week",
			config: { seed: BENCH_SEED, width: 1420, height: 1420, settings: METROPOLIS_SETTINGS },
			city: false,
			metropolis: { columns: 105, rows: 72, fill: "balanced", supply: "major" },
			minutes: quick ? DAY : 7 * DAY,
			changeDays: 1,
			optIn: true,
			heapCeilingMB: 2_300,
		},
	];
}

/** The workloads a run times: those `only` names, or every one but the opt-in ones. */
export function selectWorkloads(quick: boolean, only?: ReadonlyArray<string>): Workload[] {
	return benchWorkloads(quick).filter((workload) =>
		only === undefined ? !workload.optIn : only.includes(workload.name),
	);
}

/**
 * Runs the workloads `options` select, one after another, each from a fresh world; a scenario
 * that cannot be founded refuses the whole bench.
 */
export function runBench(options: BenchOptions = {}): Result<BenchReport, FoundingRefused> {
	let quick = options.quick ?? false;
	let workloads = selectWorkloads(quick, options.only);
	let results: WorkloadResult[] = [];
	for (let workload of workloads) {
		let result = runWorkload(workload, options.start);
		if (isFailure(result)) return result;
		results.push(result.data);
	}
	return success({ runtime: runtime(), quick, workloads: results });
}

/**
 * Times `workload`: founds its world from `start`, lays out the grid city unless the scenario
 * starts developed, then steps tick by tick timing every system's phase handlers through the
 * engine's `around` hook. After the timed run it saves, restores and streams changes.
 */
export function runWorkload(
	workload: Workload,
	start: ScenarioStart = defaultStart(),
): Result<WorkloadResult, FoundingRefused> {
	collectGarbage();
	let timings = SYSTEMS.map((system) => ({ name: system.name, runs: 0, totalMs: 0 }));
	let timingOf = new Map(timings.map((timing) => [timing.name, timing]));
	let timed = false;
	let founded = foundScenario(workload.config, start.scenario, {
		content: start.content,
		trackChanges: false,
		around(actor, phase, run) {
			if (!timed || phase === "request") return run();
			let before = performance.now();
			run();
			let timing = timingOf.get(actor.name);
			if (timing === undefined) return;
			timing.totalMs += performance.now() - before;
			timing.runs++;
		},
	});
	if (isFailure(founded)) return founded;
	let sim = founded.data;
	let rejections = iife(() => {
		if (workload.metropolis !== undefined) return buildMetropolis(sim, workload.metropolis);
		return workload.city && !isDeveloped(start.scenario) ? layoutGridCity(sim) : [];
	});
	let tickMs: number[] = [];
	let peakHeapBytes = heapUsed();
	let end = sim.time + workload.minutes;
	let started = performance.now();
	timed = true;
	while (sim.time < end) {
		let before = performance.now();
		sim.step();
		tickMs.push(performance.now() - before);
		if (sim.time % DAY === 0) peakHeapBytes = Math.max(peakHeapBytes, heapUsed());
	}
	timed = false;
	let wallMs = performance.now() - started;
	let tickTotal = tickMs.reduce((sum, ms) => sum + ms, 0);
	let simulatedDays = workload.minutes / DAY;
	let { width, height } = sim.world.data.config;
	return success({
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
		heapCeilingMB: workload.heapCeilingMB,
		population: sim.world.data.stats.population,
		scaling: workload.scaling ?? false,
		persistence: measurePersistence(sim, workload.changeDays),
		rejections,
	});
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

/** Whether a workload's heap rose past its ceiling. */
export function overCeiling(workload: WorkloadResult): boolean {
	return workload.peakHeapBytes / 1024 / 1024 > workload.heapCeilingMB;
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
				"Heap ceiling MB",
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
				`${workload.heapCeilingMB}${overCeiling(workload) ? " (over)" : ""}`,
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
