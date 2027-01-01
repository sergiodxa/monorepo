/**
 * `sdxc-stories diff`: draws the stories of this version and of another one, and says which look
 * different, so a change to a shared component can be reviewed in every view it reaches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, exit, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import type { DiffOptions, DiffReport } from "./server/diff.js";

import { bunCommand, hasBun, NEEDS_BUN } from "./bun.js";
import { describeFailure } from "./cli-check.js";
import { STORIES_COMMANDS } from "./cli-contract.js";
import { readDrawing } from "./cli-screenshot.js";

/** A heading over the items it counts, or nothing when there are none. */
function list(title: string, items: readonly string[]): string[] {
	return items.length === 0
		? []
		: [`${title} (${items.length})`, ...items.map((one) => `  ${one}`)];
}

/** The report as a person reads it: what changed first, and where to see it last. */
function describe(report: DiffReport, ref: string): string {
	let { changed, added, removed, same, skipped, failures, baseFailures, page } = report;
	return [
		...list(
			"Changed",
			changed.map((change) => change.after),
		),
		...list("New", added),
		...list("Gone", removed),
		...list(`Did not render in ${ref}`, baseFailures.map(describeFailure)),
		...list("Left out", skipped),
		...failures.map(describeFailure),
		`${changed.length} changed, ${same} the same as ${ref} at ${report.base.slice(0, 9)}.`,
		`See them in ${page}`,
		"",
	].join("\n");
}

export default createCommand(STORIES_COMMANDS.diff, async (ctx) => {
	if (!(await hasBun(ctx))) return exit(2, NEEDS_BUN);

	let { json, ...flags } = ctx.flags;
	let { ref, stories } = ctx.arguments;
	let options: DiffOptions = { ref, paths: stories, ...readDrawing(flags) };
	let compared = await ctx.exec(bunCommand([], ["diff", JSON.stringify(options)]), {
		stdio: "collect",
	});
	if (isFailure(compared)) return compared;

	let report: DiffReport = JSON.parse(compared.data.stdout);
	if (json) ctx.stdout(`${JSON.stringify(report, null, 2)}\n`);
	if (report.fatal !== undefined) return exit(2, report.fatal);
	if (!json) ctx.stdout(describe(report, ref));
	return report.failures.length > 0 ? exit(1) : success();
});
