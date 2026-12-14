/**
 * The `sdxc-bench compare` handler: times a package against its rivals and prints the README
 * block or writes it between the README's bench markers. It needs Bun to bundle the cases, and
 * says so as a usage error under any other runtime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

import { createCommand, exit, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import type { RuntimeName } from "./compare.js";
import type { Report } from "./table.js";

import { BENCH_COMMANDS } from "./cli-contract.js";
import {
	CASES_FILE,
	FilterError,
	P95_LIMIT,
	RETRIES,
	RUNTIMES,
	compare,
	formatWithVitePlus,
} from "./compare.js";
import { renderReport, replaceBlock } from "./table.js";

/** The report as `--json` prints it, its measurements flattened into one entry each. */
function reportJson(report: Report) {
	let { results, ...rest } = report;
	let measurements = [...results].map(([key, measurement]) => {
		let [runtime, benchCase, library] = key.split("\u0000");
		return { runtime, case: benchCase, library, ...measurement };
	});
	return { ...rest, results: measurements };
}

/**
 * Exits 2 when not run under Bun, on an unknown `--runtime`, when `bench/cases.ts` is missing,
 * on a `--case` or `--library` matching nothing, and on a filter without `--check`, since a
 * partial table is never published; 1 when the README lacks its markers or a process fails.
 * Progress and noisy rows go to stderr; the block, or under `--json` the report, to stdout.
 */
export default createCommand(BENCH_COMMANDS.compare, async (ctx) => {
	let filter = { cases: ctx.flags.case, libraries: ctx.flags.library };
	if (!ctx.flags.check && (filter.cases.length > 0 || filter.libraries.length > 0)) {
		return exit(
			2,
			"--case and --library measure part of the table, which is never written to the README: add --check.",
		);
	}
	if (process.versions.bun === undefined) {
		return exit(
			2,
			"sdxc-bench compare bundles the cases with Bun.build and runs under Bun only: run it with `bunx --bun sdxc-bench compare`, since the bin's node shebang otherwise starts Node.",
		);
	}
	let runtimes = ctx.flags.runtime.length > 0 ? ctx.flags.runtime : [...RUNTIMES];
	let unknown = runtimes.find((name) => !(RUNTIMES as readonly string[]).includes(name));
	if (unknown !== undefined) return exit(2, `Unknown --runtime ${unknown}; use bun or node.`);
	let directory = resolve(ctx.cwd, ctx.arguments.directory ?? ".");
	if (!existsSync(join(directory, CASES_FILE))) {
		return exit(2, `${join(directory, CASES_FILE)} does not exist.`);
	}
	let readmePath = join(directory, "README.md");
	let readme = ctx.flags.check ? "" : await readFile(readmePath, "utf8").catch(() => "");
	if (!ctx.flags.check && replaceBlock(readme, "") === null) {
		return exit(1, `${readmePath} has no <!-- bench:start --> / <!-- bench:end --> markers.`);
	}

	let compared = await compare(directory, {
		runtimes: RUNTIMES.filter((name): name is RuntimeName => runtimes.includes(name)),
		retries: ctx.flags.check ? 0 : RETRIES,
		filter,
		progress: ctx.stderr,
	});
	if (isFailure(compared)) {
		return exit(compared.error instanceof FilterError ? 2 : 1, compared.error.message);
	}
	let { report, noisy } = compared.data;
	let block = renderReport(report);

	if (!ctx.flags.check) {
		await writeFile(readmePath, replaceBlock(readme, block) ?? readme);
		let formatted = formatWithVitePlus(readmePath);
		if (isFailure(formatted)) return exit(1, formatted.error.message);
		ctx.stderr(`Rewrote the benchmark table in ${readmePath}.\n`);
	}
	if (noisy.length > 0) {
		let reruns = ctx.flags.check ? "without reruns" : `after ${RETRIES} reruns`;
		ctx.stderr(
			`\nNoisy ${reruns} (p95 above ${P95_LIMIT}× the median):\n  ${noisy.join("\n  ")}\n`,
		);
	}
	if (ctx.flags.json) {
		ctx.stdout(
			`${JSON.stringify({ ok: true, directory, written: !ctx.flags.check, block, noisy, report: reportJson(report) })}\n`,
		);
	} else if (ctx.flags.check) {
		ctx.stdout(`${block}\n`);
	}
	return success();
});
