/**
 * Document throughput of this package against PDFKit, pdf-lib and react-pdf on the cases in
 * `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/pdf/bench`; the README's table, with each
 * library's longest event-loop block, comes from `bun run bench --only pdf`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
