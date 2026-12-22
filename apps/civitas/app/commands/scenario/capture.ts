/**
 * `scenario capture`: wraps a save in a pack whose one scenario starts from it, printed on
 * stdout. The save is migrated to the current shape and checked first, so the file it prints
 * always passes `scenario validate`. It writes nothing, so it is safe to run again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import { createCommand, failure, success } from "@sdxc/cli";
import { isFailure } from "@sdxc/result";

import commandset from "~/app/commands";
import { capturePack } from "~/app/services/content/files";
import { readSaveFile } from "~/app/services/engines/catalog";

export default createCommand(commandset.scenario.capture, async (ctx) => {
	let text = await readFile(resolve(ctx.cwd, ctx.flags.from), "utf8").catch(() => null);
	if (text === null) return failure(new Error(`Cannot read ${ctx.flags.from}`));
	let save = readSaveFile(parseJson(text));
	if (save === null) return failure(new Error(`${ctx.flags.from} is not a save`));
	let pack = capturePack(save.state, { pack: ctx.flags.pack, name: ctx.flags.name });
	if (isFailure(pack)) return failure(pack.error);
	ctx.stdout(`${JSON.stringify(pack.data, null, "\t")}\n`);
	return success();
});

/** The parsed JSON, or null when the text is not JSON. */
function parseJson(text: string): unknown {
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return null;
	}
}
