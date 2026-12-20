/**
 * `engine status`: fingerprints the working tree's engine and compares it with the newest archived
 * one. It writes nothing, and exits 1 when the engine changed, since shipping it then needs a
 * freeze first.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createCommand, failure, success } from "@sdxc/cli";

import commandset from "~/app/commands";
import { ARCHIVED_ENGINES } from "~/app/services/engines/catalog";
import { compareWithArchive, currentIdentity } from "~/app/services/engines/fingerprint";

/** Prints the identity, then one line on what a release of the working tree needs. */
export default createCommand(commandset.engine.status, async (ctx) => {
	let identity = await currentIdentity();
	let comparison = compareWithArchive(ARCHIVED_ENGINES, identity);
	if (ctx.flags.json) {
		ctx.stdout(`${JSON.stringify({ identity, ...comparison }, null, 2)}\n`);
	} else {
		ctx.stdout(`Fingerprint ${identity.fingerprint}\nProtocol ${identity.protocol}\n`);
		ctx.stdout(`Features ${identity.features.join(", ")}\n\n${summary(comparison)}\n`);
	}
	if (comparison.status !== "changed") return success();
	return failure(new Error("The engine changed; run `sdxc run engine freeze` before deploying"));
});

/** What the comparison means for the next release. */
function summary(comparison: ReturnType<typeof compareWithArchive>): string {
	if (comparison.status === "unarchived") {
		return "No engine is archived yet, so saves are not kept across releases.";
	}
	let version = comparison.newest?.version ?? "";
	if (comparison.status === "current") return `Matches the archived engine ${version}.`;
	return `Differs from the archived engine ${version}: ${comparison.changes.join("; ")}.`;
}
