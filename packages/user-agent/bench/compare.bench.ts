/**
 * Reading user agents with this package against ua-parser-js, bowser, detect-browser and isbot on
 * the cases in `cases.ts`, under Vitest while iterating. Run with
 * `vp test bench --run --project "packages (bench)" packages/user-agent/bench`; the README's table comes from
 * `bun run bench --only user-agent`, which times the same cases bundled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { benchSuite } from "@sdxc/bench/vitest";

import { SUITE } from "./cases.js";

await benchSuite(SUITE, 1_500);
