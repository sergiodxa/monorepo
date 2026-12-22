/**
 * `experiment`: runs an experiment's variants from one cloned start and prints how their metrics
 * compare at each checkpoint and at the end, as tables, JSON or CSV. It writes nothing, so it is
 * safe to repeat, and the same definition and flags always print the same figures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, failure, success, usage } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import commandset from "~/app/commands";
import { resolveStart } from "~/app/services/content/files";
import { formatExperiment, runExperiment, toCSV } from "~/app/services/experiments/experiment";
import { loadDefinition } from "~/app/services/experiments/load";

/**
 * Loads the definition from an example's name or a path relative to the working directory,
 * runs it on `--replicates` seeds, and prints one format; `--json` and `--csv` exclude each other.
 */
export default createCommand(commandset.experiment, async (ctx) => {
	if (ctx.flags.json && ctx.flags.csv) return usage("Pass --json or --csv, not both");
	let definition = await loadDefinition(ctx.arguments.definition, ctx.cwd);
	if (isFailure(definition)) return failure(definition.error);
	let { base } = definition.data;
	let start = await resolveStart({
		content: [...(base.content ?? []), ...(ctx.flags.content ?? [])],
		scenario: ctx.flags.scenario ?? base.scenario,
		cwd: ctx.cwd,
	});
	if (isFailure(start)) return failure(start.error);
	let run = runExperiment(definition.data, {
		replicates: ctx.flags.replicates,
		seed: ctx.flags.seed,
		start: start.data,
	});
	if (isFailure(run)) return failure(run.error);
	if (ctx.flags.json) ctx.stdout(`${JSON.stringify(run.data, null, 2)}\n`);
	else if (ctx.flags.csv) ctx.stdout(toCSV(run.data));
	else ctx.stdout(formatExperiment(run.data));
	return success();
});
