/**
 * Run with Bun by `v4.test.ts`: resolves `#platform/v4` under Bun's own conditions, runs every
 * shared case through `@sdxc/uuid/v4` and prints the variant and what each case observed as
 * JSON, so the expectations stay in the Vitest file.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import platform from "#platform/v4";

import { generateUUID } from "../v4.js";

import { V4_CASES } from "./v4.cases.js";

let observed = V4_CASES.map((entry) => entry.run(generateUUID).actual);

process.stdout.write(JSON.stringify({ variant: platform.variant, observed }));
