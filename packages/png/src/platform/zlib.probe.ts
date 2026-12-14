/**
 * Run with Bun by `zlib.test.ts`: resolves `#platform/zlib` under Bun's own conditions, runs
 * every shared case against it and prints the variant and the outcomes as JSON, so the
 * expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/zlib";

import { ZLIB_CASES } from "./zlib.cases.js";

let outcomes = [];
for (let check of ZLIB_CASES) outcomes.push({ name: check.name, ...(await check.run(platform)) });
process.stdout.write(JSON.stringify({ variant: platform.variant, outcomes }));
