/**
 * Glyph lookup, measuring and shaping throughput of this package against opentype.js and
 * fontkit on the cases in `cases.ts`, under Vitest. Run with
 * `vp test bench --run --project packages packages/font/bench`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "../../../scripts/bench-images/vitest.js";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_000);
