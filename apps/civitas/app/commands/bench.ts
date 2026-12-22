/**
 * `bench`: times the simulation engine headless on fixed, seeded workloads and prints days per
 * second, ms per tick, time per system, peak heap, save size and change-stream size. It writes
 * nothing, so it is safe to repeat; timings vary between runs and machines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, failure, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import commandset from "~/app/commands";
import { resolveStart } from "~/app/services/content/files";
import { formatBenchReport, overCeiling, runBench } from "~/app/services/experiments/benchmark";

/**
 * Runs the selected workloads in turn; with `--json` the report prints as one document. A full
 * run whose heap rose past a workload's ceiling fails, naming each one; a quick run never does.
 */
export default createCommand(commandset.bench, async (ctx) => {
	let only = ctx.flags.only?.split(",").map((name) => name.trim());
	let start = await resolveStart({
		content: ctx.flags.content,
		scenario: ctx.flags.scenario,
		cwd: ctx.cwd,
	});
	if (isFailure(start)) return failure(start.error);
	let report = runBench({ quick: ctx.flags.quick, only, start: start.data });
	if (isFailure(report)) return failure(report.error);
	if (ctx.flags.json) ctx.stdout(`${JSON.stringify(report.data, null, 2)}\n`);
	else ctx.stdout(formatBenchReport(report.data));
	let over = report.data.quick ? [] : report.data.workloads.filter(overCeiling);
	if (over.length === 0) return success();
	let names = over.map(
		(workload) =>
			`${workload.name} (${Math.round(workload.peakHeapBytes / 1024 / 1024)} of ${workload.heapCeilingMB} MB)`,
	);
	return failure(new Error(`Heap rose past its ceiling in ${names.join(", ")}`));
});
