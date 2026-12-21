/**
 * Decoding speed of this package against the pure-JavaScript WebP decoders on npm, on the
 * files in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/webp/bench`; the README's table comes from
 * `bun run bench --only webp`, which times the same cases bundled and adds native libwebp.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 2_000);
