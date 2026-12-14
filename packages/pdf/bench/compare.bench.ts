/**
 * Document throughput of this package against PDFKit, pdf-lib and react-pdf on the cases in
 * `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project packages packages/pdf/bench`; the README's table, with each
 * library's longest event-loop block, comes from `bun run bench:images --only pdf`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "../../../scripts/bench-images/vitest.js";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
