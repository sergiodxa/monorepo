/**
 * The `@sdxc/image` benchmarks under Vitest while iterating, on the cases in `cases.ts`. Run
 * with `vp test bench --run --project packages packages/image/bench`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "../../../scripts/bench-images/vitest.js";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
