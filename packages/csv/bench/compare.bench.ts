/**
 * Reading and writing CSV with this package against papaparse, csv-parse, csv-stringify,
 * d3-dsv and fast-csv on the cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/csv/bench`; the README's table comes from
 * `bun run bench --only csv`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
