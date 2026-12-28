/**
 * `art`: draws every picture of the game and writes the sheets and their index into `resources/art/atlas`,
 * where the browser loads them from. Run it after changing anything that is drawn, and keep what it wrote.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

import { createCommand, success } from "@sdxc/cli";
import { encode } from "@sdxc/png/encode";
import { isFailure } from "@sdxc/result";

import commandset from "~/app/commands";
import { drawAll, packAll } from "~/resources/art/catalog";

const ATLAS = join(import.meta.dirname, "../../resources/art/atlas");

/** The module with the index; its long line is data, so the formatter leaves it alone. */
function moduleOf(index: unknown): string {
	return `/**
 * Where each picture is in its sheet, written by \`sdxc run art\` together with the sheets. Change the drawings
 * and run it again; an edit made here is lost.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Index } from "../atlas";

/** Every place: x, y, width, height, and the anchor inside it. */
// prettier-ignore
export const FRAMES: Index = ${JSON.stringify(index)};
`;
}

/** Prints the size of each sheet, so a drawing that grew too much is noticed. */
export default createCommand(commandset.art, async (ctx) => {
	let folder = ctx.flags.out ?? ATLAS;
	let started = performance.now();
	let { sheets, index } = packAll(drawAll());
	await mkdir(folder, { recursive: true });
	let total = 0;
	for (let [id, sheet] of sheets) {
		let bytes = await encode(sheet).bytes();
		if (isFailure(bytes)) return bytes;
		await writeFile(join(folder, `${id}.png`), bytes.data);
		total += bytes.data.length;
		ctx.stdout(`${id}.png  ${sheet.width}x${sheet.height}  ${bytes.data.length} bytes\n`);
	}
	await writeFile(join(folder, "frames.ts"), moduleOf(index));
	let seconds = ((performance.now() - started) / 1000).toFixed(1);
	ctx.stdout(`${sheets.size} sheets, ${total} bytes, drawn in ${seconds} s\n`);
	return success();
});
