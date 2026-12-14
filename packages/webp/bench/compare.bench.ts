/**
 * Decoding speed of this package against the pure-JavaScript WebP decoders on npm, on the
 * files in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project packages packages/webp/bench`; the README's table comes from
 * `bun run bench:images`, which times the same cases bundled and adds native libwebp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "../../../scripts/bench-images/vitest.js";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 2_000);
