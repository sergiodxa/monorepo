/**
 * Every case the `@sdxc/image` benchmarks time, gathered from each entry point's own list so
 * `vp test bench` and `bun run bench:images` read one suite: the analyses against their
 * reference encoders, pure-JavaScript palette extractors and `sharp`, resizing against pica,
 * jimp, image-js and `sharp`, and the transforms against Jimp, image-js and `sharp`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Suite } from "../../../scripts/bench-images/suite.js";

import { ANALYZE_CASES } from "./analyze.js";
import { QUANTIZE_CASES } from "./quantize.js";
import { RESIZE_CASES } from "./resize.js";
import { TRANSFORM_CASES } from "./transform.js";

/** The cases, one table per runtime. */
export const SUITE: Suite = {
	layout: "tables",
	cases: [...ANALYZE_CASES, ...QUANTIZE_CASES, ...RESIZE_CASES, ...TRANSFORM_CASES],
};
