/**
 * Registers the highlight comparison suite with `vp test bench`, for a quick unbundled read of
 * the cases `bun run bench --only highlight` times for the README.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
