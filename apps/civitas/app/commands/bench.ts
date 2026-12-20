/**
 * `bench`: times the simulation engine headless on fixed, seeded workloads and prints days per
 * second, ms per tick, time per system, peak heap, save size and change-stream size. It writes
 * nothing, so it is safe to repeat; timings vary between runs and machines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, success } from "@sdxc/cli";

import commandset from "~/app/commands";
import { formatBenchReport, runBench } from "~/app/services/experiments/benchmark";

/** Runs the selected workloads in turn; with `--json` the report prints as one document. */
export default createCommand(commandset.bench, (ctx) => {
	let only = ctx.flags.only?.split(",").map((name) => name.trim());
	let report = runBench({ quick: ctx.flags.quick, only });
	if (ctx.flags.json) {
		ctx.stdout(`${JSON.stringify(report, null, 2)}\n`);
		return success();
	}
	ctx.stdout(formatBenchReport(report));
	return success();
});
