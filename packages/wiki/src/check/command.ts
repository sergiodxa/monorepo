/**
 * The checker as a command an app adds to its own command line. The app declares it in its contract and maps
 * the handler over its wiki; the checker itself loads only when the command runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CommandAction } from "@sdxc/cli";

import { command, createCommand, exit, flag, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import type { CheckWikiOptions, WikiProblem } from "./index.js";

/** How many pages a problem names before counting the rest. */
const NAMED_PAGES = 5;

/**
 * The command's declaration, for the app's contract.
 *
 * @example export default commands({ wiki: commands({ check: checkCommand }) });
 */
export const checkCommand = command({
	description: "Report broken links, invalid pages and theme problems of the wiki",
	flags: { json: flag.boolean("json", { description: "Print the problems as JSON" }) },
	examples: ["wiki check", "wiki check --json"],
});

/**
 * The command's handler. It exits 1 when there are errors, and 0 when there are only warnings.
 *
 * @param wiki - The wiki the app configures
 * @param options - What its pages should cover
 * @returns What the command line maps to {@link checkCommand}
 * @example export default checkHandler(wiki, { ids: ENEMIES.map((enemy) => enemy.id) });
 */
export function checkHandler(
	wiki: Parameters<typeof import("./index.js").checkWiki>[0],
	options: CheckWikiOptions = {},
): CommandAction<typeof checkCommand> {
	return createCommand(checkCommand, async (ctx) => {
		let { checkWiki } = await import("./index.js");
		let checked = await checkWiki(wiki, options);
		if (isFailure(checked)) return checked;

		let problems = checked.data;
		ctx.stdout(ctx.flags.json ? `${JSON.stringify(problems, null, 2)}\n` : report(problems));
		return problems.some((problem) => problem.severity === "error") ? exit(1) : success();
	});
}

/** Every problem on its own line, with its pages below it, and how many there are. */
function report(problems: WikiProblem[]): string {
	if (problems.length === 0) return "The wiki has no problems.\n";
	let lines = problems.flatMap(({ kind, message, pages, severity }) => {
		let named = pages.slice(0, NAMED_PAGES).map((page) => `    ${page.slug} (${page.language})`);
		let rest = pages.length - named.length;
		return [
			`${severity}  ${kind}  ${message.replaceAll("\n", "\n    ")}`,
			...named,
			...(rest > 0 ? [`    and ${rest} more`] : []),
		];
	});
	let errors = problems.filter((problem) => problem.severity === "error").length;
	let warnings = problems.length - errors;
	return `${lines.join("\n")}\n\n${count(errors, "error")}, ${count(warnings, "warning")}\n`;
}

/** `1 error` or `2 errors`. */
function count(total: number, name: string): string {
	return `${total} ${name}${total === 1 ? "" : "s"}`;
}
