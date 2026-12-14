/**
 * Run with Bun by `decompress.test.ts`: resolves `#platform/decompress` under Bun's own
 * conditions, runs every shared case against it and prints the variant and the outcomes as
 * JSON, so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/decompress";

import { DECOMPRESS_CASES } from "./decompress.cases.js";

process.stdout.write(
	JSON.stringify({
		variant: platform.variant,
		outcomes: DECOMPRESS_CASES.map((check) => ({ name: check.name, ...check.run(platform) })),
	}),
);
