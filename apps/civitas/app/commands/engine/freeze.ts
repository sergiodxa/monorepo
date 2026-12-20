/**
 * `engine freeze`: archives the working tree's engine as a new version, the step that lets
 * players keep saves across a release that changes results. It writes a bundle and a listing to
 * commit, and refuses when the newest archived engine already matches.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { join, resolve } from "node:path";

import { createCommand, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import commandset from "~/app/commands";
import { freezeEngine } from "~/app/services/engines/archive";
import { currentIdentity } from "~/app/services/engines/fingerprint";

/** The app's root, holding the worker's source. */
const PROJECT_ROOT = join(import.meta.dirname, "../../..");

/** Freezes into `--root`, the app's own directory unless a test points it elsewhere. */
export default createCommand(commandset.engine.freeze, async (ctx) => {
	let archive = resolve(PROJECT_ROOT, ctx.flags.root);
	let identity = await currentIdentity();
	let frozen = await freezeEngine({ source: PROJECT_ROOT, archive, identity, today: new Date() });
	if (isFailure(frozen)) return frozen;
	let { version, worker } = frozen.data;
	ctx.stdout(`Froze engine ${version} at ${worker}\n`);
	ctx.stdout(`Commit public/engines/${version}/ and config/engines.json, then deploy.\n`);
	return success();
});
