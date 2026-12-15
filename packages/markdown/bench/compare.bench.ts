/**
 * Registers the markdown comparison suite with `vp test bench`, for a quick unbundled read of
 * the cases `bun run bench --only markdown` times for the README.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
