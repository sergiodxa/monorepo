/**
 * Run with Bun by `reader.test.ts`: resolves `#platform/reader` under Bun's own conditions, runs
 * every shared case through `parse` and prints the variant and what each case observed as
 * JSON, so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/reader";

import { outcome, READER_CASES, throughParse } from "./reader.cases.js";

let observed = READER_CASES.map((entry) => outcome(throughParse, entry));

process.stdout.write(JSON.stringify({ variant: platform.variant, observed }));
