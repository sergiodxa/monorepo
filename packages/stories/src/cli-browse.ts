/**
 * `sdxc-stories`: serves the stories until Ctrl+C, restarting when a file it loaded changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { once } from "node:events";
import { createServer } from "node:net";

import { createCommand, ExecError, exit, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import { bunCommand, hasBun, NEEDS_BUN } from "./bun.js";
import { STORIES_COMMANDS } from "./cli-contract.js";

/**
 * A port nothing listens on. It is settled here, before the server starts, so a restart keeps
 * the port and the pages already open find the server again.
 */
async function freePort(): Promise<number> {
	let probe = createServer().listen(0, "127.0.0.1");
	await once(probe, "listening");
	let address = probe.address();
	probe.close();
	return typeof address === "object" && address !== null ? address.port : 0;
}

/** Bun's `--watch` follows every module a story reaches, so a save restarts the server. */
export default createCommand(STORIES_COMMANDS, async (ctx) => {
	if (!(await hasBun(ctx))) return exit(2, NEEDS_BUN);

	let port = ctx.flags.port === 0 ? await freePort() : ctx.flags.port;
	let served = await ctx.exec(
		bunCommand(["--watch", "--no-clear-screen"], ["serve", String(port)]),
	);
	if (isFailure(served)) {
		let hasExplained = served.error instanceof ExecError && served.error.code !== null;
		return hasExplained ? exit(1) : served;
	}
	return success();
});
