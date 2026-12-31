/**
 * Decode and encode throughput of this package against omggif, gifuct-js and gifenc on the
 * cases in `cases.ts`, under Vitest while iterating. The README's table comes from
 * `bun run bench --only gif`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_000);
