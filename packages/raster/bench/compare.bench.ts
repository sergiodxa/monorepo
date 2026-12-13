/**
 * Drawing time of this package against pureimage and the native `@napi-rs/canvas` and
 * `@resvg/resvg-js` on the cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project packages packages/raster/bench`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "../../../scripts/bench-images/vitest.js";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
