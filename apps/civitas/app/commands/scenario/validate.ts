/**
 * `scenario validate`: founds a scenario file the way a game would and reports the city it
 * builds, or the first reason it cannot start. It reads files only, so it is safe to run again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, failure, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import commandset from "~/app/commands";
import { resolveStart } from "~/app/services/content/files";
import { foundScenario } from "~/app/services/simulation/founding";
import { toUnits } from "~/app/services/simulation/money";

/** The city a valid scenario founds, as `--json` prints it. */
export interface ScenarioSummary {
	id: string;
	name: string;
	buildings: number;
	residents: number;
	housing: number;
	jobs: number;
	/** The player government's balance, in currency units. */
	treasury: number;
}

export default createCommand(commandset.scenario.validate, async (ctx) => {
	let start = await resolveStart({
		content: ctx.flags.content,
		scenario: ctx.arguments.file,
		cwd: ctx.cwd,
	});
	if (isFailure(start)) return failure(start.error);
	let { content, id, scenario } = start.data;
	let founded = foundScenario({ seed: ctx.flags.seed }, scenario, {
		content,
		trackChanges: false,
	});
	if (isFailure(founded)) return failure(founded.error);

	let { world } = founded.data;
	let { stats, governments, player } = world.data;
	let summary: ScenarioSummary = {
		id,
		name: scenario.name,
		buildings: world.buildings().length,
		residents: stats.population,
		housing: stats.housingCapacity,
		jobs: stats.jobs,
		treasury: Math.round(toUnits(world.balance(governments[player.government]?.account ?? ""))),
	};
	if (ctx.flags.json) {
		ctx.stdout(`${JSON.stringify(summary, null, 2)}\n`);
		return success();
	}
	ctx.stdout(
		`${summary.id} (${summary.name}) is valid: ${summary.buildings} buildings, ` +
			`${summary.residents} residents in ${summary.housing} homes, ${summary.jobs} jobs, ` +
			`treasury ${summary.treasury.toLocaleString("en-US")}\n`,
	);
	return success();
});
