/**
 * Run with Bun by `base64.test.ts`: resolves `#platform/base64` under Bun's own
 * conditions, runs every shared case and prints the variant and what each case observed
 * as JSON, so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/base64";

import { BASE64_CASES } from "./base64.cases.js";

let observed = BASE64_CASES.map((entry) => entry.run(platform).actual);

process.stdout.write(JSON.stringify({ variant: platform.variant, observed }));
