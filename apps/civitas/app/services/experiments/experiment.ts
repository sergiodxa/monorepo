/**
 * Runs an experiment: founds the base world once per seed, clones that start through JSON for
 * every variant so the variant is the only difference, applies each variant's timed changes,
 * samples the metrics and compares every variant with the first, as tables, JSON or CSV.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Command } from "~/app/services/simulation/commands";
import type { Scenario } from "~/app/services/simulation/scenario";
import type { SavedWorldState, WorldState } from "~/app/services/simulation/types";

import { Simulation } from "~/app/services/simulation/engine";
import {
	buildStarterUtilities,
	buildWatersidePump,
	layoutStarterCity,
} from "~/app/services/simulation/layouts";
import { ARGENTINA } from "~/app/services/simulation/scenario";
import { DEFAULT_CONFIG } from "~/app/services/simulation/world";

import type { StepRejection } from "./city";
import type {
	ConfigPatch,
	ExperimentDefinition,
	ScenarioName,
	Step,
	TimedChange,
} from "./definition";
import type { Metrics } from "./metrics";

import { layoutGridCity } from "./city";
import { elapsed, minutes } from "./definition";
import { collectMetrics, metricOrder } from "./metrics";

/** What every report says about its figures, so nobody reads a run as a prediction. */
export const DISCLAIMER =
	"Model output: these figures come from Civitas's simulation rules and seeded runs. They show how the model responds to each variant, not what a real city or economy would do.";

/** The CSV document's columns, in order. */
export const CSV_COLUMNS = ["seed", "variant", "minute", "metric", "value"] as const;

/** The scenario each name in a definition stands for. */
const SCENARIO_BY_NAME: Readonly<Record<ScenarioName, Scenario>> = { argentina: ARGENTINA };

/** One recorded moment of one variant on one seed; `minute` counts from the shared start. */
export interface Sample {
	seed: string;
	variant: string;
	minute: number;
	metrics: Metrics;
}

/** A metric's mean and sample standard deviation across seeds; `sd` is 0 for one seed. */
export interface Stat {
	variant: string;
	mean: number;
	sd: number;
	n: number;
}

/** A variant's difference from the first, paired seed by seed, so shared seed noise cancels. */
export interface Difference extends Stat {
	against: string;
}

/** One metric across every variant at one moment. */
export interface ComparisonRow {
	metric: string;
	variants: Stat[];
	/** One per variant after the first. */
	differences: Difference[];
}

/** Every metric at a checkpoint or at the end. */
export interface Comparison {
	minute: number;
	label: string;
	final: boolean;
	rows: ComparisonRow[];
}

/** A step the engine refused; `variant` is null for the base script. */
export interface RunRejection extends StepRejection {
	seed: string;
	variant: string | null;
	minute: number;
}

/** A whole experiment's outcome, in the shape `--json` prints. */
export interface ExperimentResult {
	experiment: { name: string; description: string };
	disclaimer: string;
	seeds: string[];
	variants: Array<{ name: string; description: string }>;
	rejections: RunRejection[];
	samples: Sample[];
	comparisons: Comparison[];
}

/** Options for `runExperiment`. */
export interface RunOptions {
	/**
	 * Seeds to run every variant with: the base seed, then `<seed>#2`, `<seed>#3`…
	 * @default 1
	 */
	replicates?: number;
	/** Replaces the definition's base seed. */
	seed?: string;
}

/** The start every variant of one seed is cloned from, as a JSON save. */
export interface Start {
	state: string;
	rejections: StepRejection[];
}

/**
 * Runs every variant of `definition` on each seed from one cloned start. A refused base step
 * fails the run, since no variant would start where the definition says; a refused variant
 * step is recorded and the variant runs on without it.
 */
export function runExperiment(
	definition: ExperimentDefinition,
	options: RunOptions = {},
): Result<ExperimentResult, Error> {
	let seed = options.seed ?? definition.base.seed;
	let seeds = Array.from({ length: options.replicates ?? 1 }, (_, index) =>
		index === 0 ? seed : `${seed}#${index + 1}`,
	);
	let samples: Sample[] = [];
	let rejections: RunRejection[] = [];
	let schedule = timeline(definition);

	for (let replicate of seeds) {
		let start = foundStart(definition, replicate);
		if (isFailure(start)) return start;
		for (let variant of definition.variants) {
			let sim = cloneStart(start.data.state);
			let origin = sim.time;
			let changes = (variant.changes ?? [])
				.map((change, order) => ({ change, order, minute: minutes(change.at) }))
				.sort((a, b) => a.minute - b.minute || a.order - b.order);
			for (let minute of schedule.moments(changes.map((entry) => entry.minute))) {
				sim.advanceTo(origin + minute);
				for (let { change } of changes.filter((entry) => entry.minute === minute)) {
					sim = applyChange(sim, change, (rejection) =>
						rejections.push({ ...rejection, seed: replicate, variant: variant.name, minute }),
					);
				}
				if (schedule.samples.has(minute)) {
					samples.push({
						seed: replicate,
						variant: variant.name,
						minute,
						metrics: collectMetrics(sim),
					});
				}
			}
		}
	}

	let variants = definition.variants.map((variant) => variant.name);
	return success({
		experiment: { name: definition.name, description: definition.description },
		disclaimer: DISCLAIMER,
		seeds,
		variants: definition.variants.map((variant) => ({
			name: variant.name,
			description: variant.description ?? "",
		})),
		rejections,
		samples,
		comparisons: schedule.comparisons.map((minute) => ({
			minute,
			label: elapsed(minute),
			final: minute === schedule.end,
			rows: compare(samples, seeds, variants, minute),
		})),
	});
}

/**
 * Founds the base world for `seed`, runs its script at the founding minute and its warm-up,
 * and saves it as JSON, so each variant resumes an identical copy.
 */
export function foundStart(definition: ExperimentDefinition, seed: string): Result<Start, Error> {
	let { scenario = "argentina", config = {}, script = [], warmup } = definition.base;
	let { prices, connections, migration, ...rest } = config;
	let sim = Simulation.create(
		{
			...rest,
			seed,
			prices: { ...DEFAULT_CONFIG.prices, ...prices },
			connections: { ...DEFAULT_CONFIG.connections, ...connections },
			migration: { ...DEFAULT_CONFIG.migration, ...migration },
		},
		{ scenario: SCENARIO_BY_NAME[scenario], trackChanges: false },
	);
	let rejections: StepRejection[] = [];
	for (let step of script) runStep(sim, step, (rejection) => rejections.push(rejection));
	let [refused] = rejections;
	if (refused !== undefined) {
		return failure(
			new Error(
				`The base script's step "${refused.step}" was refused: ${refused.message} (${refused.code})`,
			),
		);
	}
	sim.advanceTo(sim.time + minutes(warmup));
	return success({ state: JSON.stringify(sim.snapshot()), rejections });
}

/** A running copy of `state`, the same world at the same minute with the same random streams. */
export function cloneStart(state: string): Simulation {
	return Simulation.restore(JSON.parse(state) as SavedWorldState, { trackChanges: false });
}

/**
 * Applies a timed change: its config patch first, through a save the world resumes from, so the
 * run continues exactly where it was; then its commands. Returns the simulation to keep running.
 */
function applyChange(
	sim: Simulation,
	change: TimedChange,
	reject: (rejection: StepRejection) => void,
): Simulation {
	let next = change.config === undefined ? sim : patchConfig(sim, change.config);
	for (let step of change.commands ?? []) runStep(next, step, reject);
	return next;
}

/** `sim` resumed from its own save with `patch` merged into its config. */
function patchConfig(sim: Simulation, patch: ConfigPatch): Simulation {
	let state: WorldState = sim.snapshot();
	let { config } = state;
	state.config = {
		...config,
		...(patch.minutesPerTick === undefined ? {} : { minutesPerTick: patch.minutesPerTick }),
		prices: { ...config.prices, ...patch.prices },
		connections: { ...config.connections, ...patch.connections },
		migration: { ...config.migration, ...patch.migration },
	};
	return Simulation.restore(state, { trackChanges: false });
}

/** Runs one script step as the player, reporting each refusal. */
function runStep(sim: Simulation, step: Step, reject: (rejection: StepRejection) => void) {
	switch (step.type) {
		case "layout": {
			if (step.layout === "grid") {
				for (let rejection of layoutGridCity(sim)) reject(rejection);
				return;
			}
			let laid = layoutStarterCity(sim);
			if (isFailure(laid)) reject(refusal("starter layout", laid.error));
			return;
		}
		case "starter-utilities": {
			let built = buildStarterUtilities(sim);
			if (isFailure(built)) reject(refusal("starter utilities", built.error));
			return;
		}
		case "water-pump": {
			let built = buildWatersidePump(sim);
			if (isFailure(built)) reject(refusal("water pump", built.error));
			return;
		}
		case "custom": {
			let executed = sim.execute(step.command(sim));
			if (isFailure(executed)) reject(refusal(step.label, executed.error));
			return;
		}
		default: {
			let command = { ...step, actor: step.actor ?? sim.player } as Command;
			let executed = sim.execute(command);
			if (isFailure(executed)) reject(refusal(describeCommand({ ...command }), executed.error));
		}
	}
}

/** A refusal as plain data. */
function refusal(step: string, error: { code: string; message: string }): StepRejection {
	return { step, code: error.code, message: error.message };
}

/** A command as a short line, such as `set-tax-rate income 0.25`. */
function describeCommand(command: Record<string, unknown>): string {
	let fields = Object.entries(command)
		.filter(([key]) => key !== "type" && key !== "actor")
		.map(([, value]) => (typeof value === "string" ? value : JSON.stringify(value)));
	return [String(command.type), ...fields].join(" ");
}

/** When a definition samples, compares and ends, in minutes from the start. */
interface Timeline {
	end: number;
	samples: Set<number>;
	comparisons: number[];
	/** Every moment a variant stops at, given the minutes its changes apply at, in order. */
	moments(changes: number[]): number[];
}

/**
 * Samples at the start, every `sampleEvery` up to the end, the end itself and each checkpoint;
 * compares at each checkpoint within the run and at the end.
 */
function timeline(definition: ExperimentDefinition): Timeline {
	let end = minutes(definition.duration);
	let interval = minutes(definition.sampleEvery);
	let checkpoints = (definition.checkpoints ?? [])
		.map((span) => minutes(span))
		.filter((minute) => minute > 0 && minute < end);
	let samples = new Set<number>([end, ...checkpoints]);
	for (let minute = 0; minute < end; minute += interval) samples.add(minute);
	return {
		end,
		samples,
		comparisons: [...new Set([...checkpoints, end])].sort((a, b) => a - b),
		moments: (changes) =>
			[...new Set([...samples, ...changes.filter((minute) => minute <= end)])].sort(
				(a, b) => a - b,
			),
	};
}

/** Every metric seen at `minute`, each variant's mean and spread, and its paired difference. */
function compare(
	samples: Sample[],
	seeds: string[],
	variants: string[],
	minute: number,
): ComparisonRow[] {
	let at = samples.filter((sample) => sample.minute === minute);
	let value = (seed: string, variant: string, metric: string) =>
		at.find((sample) => sample.seed === seed && sample.variant === variant)?.metrics[metric] ?? 0;
	let metrics = [...new Set(at.flatMap((sample) => Object.keys(sample.metrics)))].sort(metricOrder);
	let [baseline = ""] = variants;
	return metrics.map((metric) => ({
		metric,
		variants: variants.map((variant) => ({
			variant,
			...summarize(seeds.map((seed) => value(seed, variant, metric))),
		})),
		differences: variants.slice(1).map((variant) => ({
			variant,
			against: baseline,
			...summarize(
				seeds.map((seed) => value(seed, variant, metric) - value(seed, baseline, metric)),
			),
		})),
	}));
}

/** The mean and sample standard deviation of `values`. */
function summarize(values: number[]): { mean: number; sd: number; n: number } {
	let n = values.length;
	let mean = values.reduce((sum, value) => sum + value, 0) / n;
	if (n < 2) return { mean: round(mean), sd: 0, n };
	let variance = values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (n - 1);
	return { mean: round(mean), sd: round(Math.sqrt(variance)), n };
}

/** `value` to two decimals, so means of rounded samples print and compare cleanly. */
function round(value: number): number {
	return Math.round(value * 100) / 100;
}

/** Every sample as CSV, one row per seed, variant, minute and metric, in run order. */
export function toCSV(result: ExperimentResult): string {
	let lines = [CSV_COLUMNS.join(",")];
	for (let sample of result.samples) {
		for (let metric of Object.keys(sample.metrics).sort(metricOrder)) {
			let row = [sample.seed, sample.variant, sample.minute, metric, sample.metrics[metric] ?? 0];
			lines.push(row.map((cell) => csvCell(String(cell))).join(","));
		}
	}
	return `${lines.join("\n")}\n`;
}

/** A CSV cell, quoted when it holds a comma, quote or line break. */
function csvCell(text: string): string {
	return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** The result as text: what ran, what was refused, then one comparison table per moment. */
export function formatExperiment(result: ExperimentResult): string {
	let replicates = result.seeds.length;
	let lines = [
		`Experiment ${result.experiment.name}: ${result.experiment.description}`,
		DISCLAIMER,
		`Seeds: ${result.seeds.join(", ")}${replicates > 1 ? ` (mean ± sd over ${replicates} seeds; differences paired by seed)` : ""}`,
		...result.variants.map(
			(variant) =>
				`  ${variant.name}${variant.description === "" ? "" : `: ${variant.description}`}`,
		),
		"",
	];
	if (result.rejections.length > 0) {
		lines.push("Refused steps (the variant ran without them):");
		for (let rejection of result.rejections) {
			lines.push(
				`  ${rejection.seed} ${rejection.variant ?? "base"} at ${elapsed(rejection.minute)}: ${rejection.step} (${rejection.code})`,
			);
		}
		lines.push("");
	}
	let text = lines.join("\n");
	for (let comparison of result.comparisons) {
		let heading = comparison.final ? "End" : "Checkpoint";
		text += `\n${heading}: ${comparison.label} after the start\n\n${comparisonTable(comparison, replicates > 1)}`;
	}
	return text;
}

/** One comparison as aligned columns: the metric, each variant, then each difference. */
function comparisonTable(comparison: Comparison, spread: boolean): string {
	let first = comparison.rows[0];
	let headings = [
		"Metric",
		...(first?.variants.map((stat) => stat.variant) ?? []),
		...(first?.differences.map((difference) => `${difference.variant} − ${difference.against}`) ??
			[]),
	];
	let cell = (stat: Stat) =>
		spread ? `${number(stat.mean)} ± ${number(stat.sd)}` : number(stat.mean);
	let rows = comparison.rows.map((row) => [
		row.metric,
		...row.variants.map(cell),
		...row.differences.map((difference) => signed(cell(difference), difference.mean)),
	]);
	let all = [headings, ...rows];
	let widths = headings.map((_, index) => Math.max(...all.map((line) => line[index]?.length ?? 0)));
	return all
		.map(
			(line) =>
				`${line
					.map((text, index) =>
						index === 0 ? text.padEnd(widths[index] ?? 0) : text.padStart(widths[index] ?? 0),
					)
					.join("  ")}\n`,
		)
		.join("");
}

/** A number with thousands separators and at most two decimals. */
function number(value: number): string {
	return value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** A difference's text with a leading `+` when it is above zero. */
function signed(text: string, value: number): string {
	return value > 0 ? `+${text}` : text;
}
