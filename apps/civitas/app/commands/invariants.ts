/**
 * `invariants`: the property harness at length. It makes seeded runs of random commands with
 * every engine and system invariant checked after every step, replays each from founding and
 * from a mid-run save, prints one line per run, and exits 1 when any run broke a promise.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, failure, success } from "@sdxc/cli";

import commandset from "~/app/commands";
import { runProperty } from "~/app/services/simulation/invariants";

/**
 * Runs `--seeds` runs named `<prefix>-1`, `<prefix>-2`… for `--months` each. A failing run's
 * line names its seed, so `vp test` or this command with that prefix replays it exactly.
 */
export default createCommand(commandset.invariants, (ctx) => {
	let { seeds, months, prefix, json } = ctx.flags;
	let reports = Array.from({ length: seeds }, (_, index) =>
		runProperty({ seed: `${prefix}-${index + 1}`, months }),
	);
	let broken = reports.filter((report) => report.violations.length > 0);

	if (json) {
		ctx.stdout(`${JSON.stringify({ months, runs: reports }, null, 2)}\n`);
	} else {
		for (let report of reports) {
			let [first] = report.violations;
			let outcome =
				first === undefined
					? "ok"
					: `${report.violations.length} violations, first ${first.invariant} ${first.at}: ${first.message}`;
			ctx.stdout(
				`${report.seed}  ${report.commands} commands  ${report.ticks} ticks  ${outcome}\n`,
			);
		}
		ctx.stdout(
			`\n${reports.length - broken.length} of ${reports.length} runs kept every invariant\n`,
		);
	}
	if (broken.length === 0) return success();
	let names = broken.map((report) => report.seed).join(", ");
	return failure(
		new Error(`${broken.length} of ${reports.length} runs broke an invariant: ${names}`),
	);
});
