/**
 * Querying catalogs, API descriptions and the RFC bookstore with this package against its
 * rivals on the cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/jsonpath/bench`; the README's table comes
 * from `bun run bench --only jsonpath`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
