/**
 * Encoding to a matrix, SVG and PNG with this package against qrcode and qrcode-generator on the
 * cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project packages packages/qr/bench`; the README's table comes from
 * `bun run bench:images`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "../../../scripts/bench-images/vitest.js";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
