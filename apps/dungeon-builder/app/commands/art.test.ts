/**
 * The `art` command: what it draws is what the app keeps, so a drawing changed without running it again is
 * noticed here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { decode } from "@sdxc/png/decode";
import { isFailure } from "@sdxc/result";
import { afterAll, beforeAll, expect, test } from "vitest";

import { cli } from "~/app/initializers/cli";

const KEPT = join(import.meta.dirname, "../../resources/art/atlas");

let folder = "";

beforeAll(async () => {
	folder = await mkdtemp(join(tmpdir(), "dungeon-builder-art-"));
});

afterAll(async () => {
	await rm(folder, { recursive: true, force: true });
});

/** The pixels of a sheet, which stay the same whichever runtime compressed them. */
async function pixels(path: string): Promise<string> {
	let image = await decode(new Uint8Array(await readFile(path))).image();
	if (isFailure(image)) return image.error.message;
	return Buffer.from(image.data.data).toString("base64");
}

test("draws the sheets and the index the app keeps", { timeout: 120_000 }, async () => {
	let run = await invoke(cli, ["art", "--out", folder]);

	expect(run.code).toBe(0);
	expect(run.stdout).toContain("8 sheets");
	let written = (await readdir(folder)).toSorted();
	expect(written).toEqual((await readdir(KEPT)).toSorted());
	expect(await readFile(join(folder, "frames.ts"), "utf8")).toBe(
		await readFile(join(KEPT, "frames.ts"), "utf8"),
	);
	for (let name of written.filter((file) => file.endsWith(".png"))) {
		let same = (await pixels(join(folder, name))) === (await pixels(join(KEPT, name)));
		expect(same, `${name} is not what the code draws now; run \`sdxc run art\``).toBe(true);
	}
});
