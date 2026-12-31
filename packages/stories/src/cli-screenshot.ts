/**
 * `sdxc-stories screenshot`: writes a picture of each story it is given and prints where each one is,
 * so a change can be looked at without opening a browser.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, exit, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import type { ScreenshotOptions, ScreenshotReport } from "./server/screenshot.js";

import { bunCommand, hasBun, NEEDS_BUN } from "./bun.js";
import { describeFailure } from "./cli-check.js";
import { STORIES_COMMANDS } from "./cli-contract.js";

/** The report as a person reads it: each picture's path with what its page logged, then failures. */
function describe({ screenshots, failures }: ScreenshotReport): string {
	if (screenshots.length === 0 && failures.length === 0) return "No stories found.\n";
	let lines = screenshots.map(({ path, console }) =>
		[path, ...console.map((message) => message.replaceAll(/^/gm, "  "))].join("\n"),
	);
	return `${[...lines, ...failures.map(describeFailure)].join("\n")}\n`;
}

export default createCommand(STORIES_COMMANDS.screenshot, async (ctx) => {
	if (!(await hasBun(ctx))) return exit(2, NEEDS_BUN);

	let { width, scheme, dir, out, json, ...conditions } = ctx.flags;
	let options: ScreenshotOptions = {
		paths: ctx.arguments.stories,
		widths: width.length > 0 ? width : ["1280"],
		schemes: scheme === "both" ? ["light", "dark"] : [scheme],
		dirs: dir === "both" ? ["ltr", "rtl"] : [dir].filter((one) => one !== undefined),
		conditions,
		out,
	};
	let taken = await ctx.exec(bunCommand([], ["screenshot", JSON.stringify(options)]), {
		stdio: "collect",
	});
	if (isFailure(taken)) return taken;

	let report: ScreenshotReport = JSON.parse(taken.data.stdout);
	if (json) ctx.stdout(`${JSON.stringify(report, null, 2)}\n`);
	if (report.fatal !== undefined) return exit(2, report.fatal);
	if (!json) ctx.stdout(describe(report));
	return report.failures.length > 0 ? exit(1) : success();
});
