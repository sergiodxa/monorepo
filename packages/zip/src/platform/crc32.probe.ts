/**
 * Run with Bun by `crc32.test.ts`: resolves `#platform/crc32` under Bun's own conditions, runs
 * every shared case against it and prints the variant and the outcomes as JSON, so the
 * expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/crc32";

import { CRC32_CASES } from "./crc32.cases.js";

process.stdout.write(
	JSON.stringify({
		variant: platform.variant,
		outcomes: CRC32_CASES.map((check) => ({ name: check.name, ...check.run(platform) })),
	}),
);
