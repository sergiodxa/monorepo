/**
 * Checking and masking comments with this package against obscenity, bad-words, `@2toad/profanity`
 * and leo-profanity on the cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/profanity/bench`; the README table
 * comes from `bun run bench --only profanity`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
