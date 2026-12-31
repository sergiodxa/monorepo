/**
 * `sdxc-stories check`: renders every story once and prints what failed and why, as text for a
 * person or as JSON for a script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, exit, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import type { CheckFailure, CheckReport } from "./server/check.js";

import { bunCommand, hasBun, NEEDS_BUN } from "./bun.js";
import { STORIES_COMMANDS } from "./cli-contract.js";

/** A count with its noun, as "1 story" or "3 stories". */
function count(amount: number, one: string, many: string): string {
	return `${amount} ${amount === 1 ? one : many}`;
}

/** A story that does not work, or its whole file, with the reason under it. */
export function describeFailure({ file, story, message }: CheckFailure): string {
	let subject = story === undefined ? file : `${file}, ${story}`;
	return `✗ ${subject}\n${message.replaceAll(/^/gm, "  ")}\n`;
}

/** The report as a person reads it: each failure under the story it is in, then the totals. */
function describe(report: CheckReport): string {
	if (report.files === 0) return "No stories found.\n";
	let lines = report.failures.map(describeFailure);
	let failed = report.failures.length;
	let total = `${count(report.stories, "story", "stories")} in ${count(report.files, "file", "files")}`;
	lines.push(
		failed === 0 ? `✓ ${total} rendered.` : `${total}, ${count(failed, "failure", "failures")}.`,
	);
	return `${lines.join("\n")}\n`;
}

export default createCommand(STORIES_COMMANDS.check, async (ctx) => {
	if (!(await hasBun(ctx))) return exit(2, NEEDS_BUN);

	let checked = await ctx.exec(bunCommand([], ["check"]), { stdio: "collect" });
	if (isFailure(checked)) return checked;

	let report: CheckReport = JSON.parse(checked.data.stdout);
	if (ctx.flags.json) ctx.stdout(`${JSON.stringify(report, null, 2)}\n`);
	if (report.fatal !== undefined) return exit(2, report.fatal);
	if (!ctx.flags.json) ctx.stdout(describe(report));
	return report.failures.length > 0 ? exit(1) : success();
});
