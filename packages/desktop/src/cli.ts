#!/usr/bin/env node
/**
 * The `sdxc-desktop` command-line program: the contract in `cli-contract.ts` with each
 * command mapped onto its handler, which loads only when that command runs. Exit codes:
 * 0 done, 1 a build, packaging or upload step failed, 2 usage or unreadable input.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCLI, lazy } from "@sdxc/cli";

import { DESKTOP_COMMANDS } from "./cli-contract.js";

/** The `sdxc-desktop` program, run by the bin entry below and by tests through `invoke()`. */
export const cli = createCLI({ name: "sdxc-desktop", commands: DESKTOP_COMMANDS });

cli.map(
	DESKTOP_COMMANDS.build,
	lazy(() => import("./cli-build.js")),
);
cli.map(
	DESKTOP_COMMANDS.dev,
	lazy(() => import("./cli-dev.js")),
);
cli.map(
	DESKTOP_COMMANDS.package,
	lazy(() => import("./cli-package.js")),
);
cli.map(
	DESKTOP_COMMANDS.notarize,
	lazy(() => import("./cli-notarize.js")),
);
cli.map(
	DESKTOP_COMMANDS.upload,
	lazy(() => import("./cli-upload.js")),
);

if (import.meta.main) {
	process.exit(await cli.run(process.argv.slice(2)));
}
