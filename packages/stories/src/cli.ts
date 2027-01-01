#!/usr/bin/env node
/**
 * The `sdxc-stories` command-line program. Exit codes: 0 when every story renders, 1 when one
 * fails, 2 on a usage error or when the app's config, Remix or Bun itself cannot be used.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCLI, lazy } from "@sdxc/cli";

import { STORIES_COMMANDS } from "./cli-contract.js";

/** The `sdxc-stories` program, run by the bin entry below and by tests through `invoke()`. */
export const cli = createCLI({ name: "sdxc-stories", commands: STORIES_COMMANDS });

cli.map(
	STORIES_COMMANDS,
	lazy(() => import("./cli-browse.js")),
);
cli.map(
	STORIES_COMMANDS.check,
	lazy(() => import("./cli-check.js")),
);
cli.map(
	STORIES_COMMANDS.screenshot,
	lazy(() => import("./cli-screenshot.js")),
);

cli.map(
	STORIES_COMMANDS.diff,
	lazy(() => import("./cli-diff.js")),
);

if (import.meta.main) {
	process.exit(await cli.run(process.argv.slice(2)));
}
