/**
 * Run with Bun by `signature.test.ts`: resolves `#platform/signature` under Bun's own
 * conditions, runs every shared case with it and prints the variant and the answers as JSON,
 * so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/signature";

import { SIGNATURE_CASES } from "./signature.cases.js";

let outcomes: unknown[] = [];
for (let entry of SIGNATURE_CASES) outcomes.push((await entry.run(platform)).actual);

process.stdout.write(JSON.stringify({ variant: platform.variant, outcomes }));
