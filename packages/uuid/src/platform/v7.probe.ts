/**
 * Run with Bun by `v7.test.ts`: resolves `#platform/v7` under Bun's own conditions, writes every
 * shared case with it and prints the variant and the strings as JSON, so the expectations stay
 * in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/v7";

import { V7_CASES } from "./v7.cases.js";

let written = V7_CASES.map((entry) => entry.run(platform).actual);

process.stdout.write(JSON.stringify({ variant: platform.variant, written }));
