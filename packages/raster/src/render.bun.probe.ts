/**
 * Run with Bun by `render.test.ts`: observes renders on Bun's threads and prints them as one
 * line of JSON, so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { readFile } from "node:fs/promises";

import { observe } from "./render.cases.js";

/** A font fixture of `@sdxc/font`, by its path under the fixtures folder. */
async function fixture(path: string): Promise<Uint8Array> {
	return new Uint8Array(
		await readFile(new URL(`../../font/src/fixtures/${path}`, import.meta.url)),
	);
}

let observations = await observe({
	sans: await fixture("inter-regular.ttf"),
	serif: await fixture("PlayfairDisplay/PlayfairDisplay-Regular.otf"),
});
process.stdout.write(`${JSON.stringify(observations)}\n`);
process.exit(0);
