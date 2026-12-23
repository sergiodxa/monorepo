/**
 * `saves write`: writes this version's sample save, gzipped, as `v<version>.json.gz` in the
 * sample saves folder or `--out`. Running it twice writes the same file, so it is safe to repeat;
 * whoever raises the save version runs it in the same commit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

import { createCommand, success } from "@sdxc/cli";

import commandset from "~/app/commands";
import { sampleSave, sampleSaveName } from "~/app/services/simulation/sample-save";

/** Where the sample saves the load test reads are kept. */
const SAVES_FOLDER = fileURLToPath(new URL("../../test/saves/", import.meta.url));

/** Saves the sample game and prints the file it wrote. */
export default createCommand(commandset.saves.write, (ctx) => {
	let save = sampleSave();
	let folder = ctx.flags.out ?? SAVES_FOLDER;
	mkdirSync(folder, { recursive: true });
	let file = join(folder, sampleSaveName(save.version));
	writeFileSync(file, gzipSync(JSON.stringify(save), { level: 9 }));
	ctx.stdout(`${file}\n`);
	return success();
});
