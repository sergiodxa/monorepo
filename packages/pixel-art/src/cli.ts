#!/usr/bin/env node
/**
 * The `sdxc-pixel-art` command-line program: the contract in `cli-contract.ts` with each command
 * mapped onto its handler, which loads only when that command runs. Exit codes: 0 done, 2 usage, or
 * a drawing, an image or a file that cannot be read or written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCLI, lazy } from "@sdxc/cli";

import { PIXEL_ART_COMMANDS } from "./cli-contract.js";

/** The `sdxc-pixel-art` program, run by the bin entry below and by tests through `invoke()`. */
export const cli = createCLI({ name: "sdxc-pixel-art", commands: PIXEL_ART_COMMANDS });

cli.map(
	PIXEL_ART_COMMANDS.render,
	lazy(() => import("./cli-render.js")),
);
cli.map(
	PIXEL_ART_COMMANDS.import,
	lazy(() => import("./cli-import.js")),
);

if (import.meta.main) {
	process.exit(await cli.run(process.argv.slice(2)));
}
