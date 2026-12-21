/**
 * Canonicalizing JSON with this package against the RFC 8785 and sorted-key serializers on npm
 * on the cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/json-canonical/bench`; the README's table
 * comes from `bun run bench --only json-canonical`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
