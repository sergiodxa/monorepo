#!/usr/bin/env node
/**
 * The `@sdxc/bench` command-line program (`sdxc-bench`): weigh an entry, sample HTTP
 * latency against a running URL, or compare a package with its rivals (under Bun).
 * Exit codes: 0 done, 1 budget, request or comparison failure, 2 usage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCLI, lazy } from "@sdxc/cli";

import { BENCH_COMMANDS } from "./cli-contract.js";

/** The `sdxc-bench` program, run by the bin entry below and by tests through `invoke()`. */
export const cli = createCLI({ name: "sdxc-bench", commands: BENCH_COMMANDS });

cli.map(
	BENCH_COMMANDS.weigh,
	lazy(() => import("./cli-weigh.js")),
);
cli.map(
	BENCH_COMMANDS.http,
	lazy(() => import("./cli-http.js")),
);
cli.map(
	BENCH_COMMANDS.compare,
	lazy(() => import("./cli-compare.js")),
);

if (import.meta.main) {
	process.exit(await cli.run(process.argv.slice(2)));
}
