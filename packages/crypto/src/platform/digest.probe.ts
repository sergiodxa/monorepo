/**
 * Run with Bun by `digest.test.ts`: resolves `#platform/digest` under Bun's own conditions,
 * computes every shared case with it and prints the variant and the hex as JSON, so the
 * expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/digest";

import { DIGEST_CASES } from "./digest.cases.js";

let computed = DIGEST_CASES.map((entry) => entry.run(platform).actual);

process.stdout.write(JSON.stringify({ variant: platform.variant, computed }));
