/**
 * Password hashing and SHA-256 of this package against `node:crypto`, scrypt-js and
 * `@noble/hashes` on the cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/crypto/bench`; the README's table comes from
 * `bun run bench --only crypto`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
