/**
 * Decode and encode throughput of this package against jpeg-js and pdf.js's `JpegImage`, the
 * fastest maintained pure-JavaScript JPEG codecs, on the same files in the same runtime. Run
 * with `vp test bench --run --project packages packages/jpeg/bench`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { bench, describe } from "vitest";

import { DECODE_CASES, DECODERS, ENCODE_CASES, ENCODERS } from "./cases.js";

/** How long each library runs per case. */
const BENCH_TIME_MS = 2_000;

for (let { name, bytes } of DECODE_CASES) {
	describe(`decode ${name}`, () => {
		for (let decoder of DECODERS) {
			bench(decoder.name, async () => void (await decoder.decode(bytes)), {
				time: BENCH_TIME_MS,
			});
		}
	});
}

for (let { name, image } of ENCODE_CASES) {
	describe(`encode ${name}`, () => {
		for (let encoder of ENCODERS) {
			bench(encoder.name, async () => void (await encoder.encode(image)), {
				time: BENCH_TIME_MS,
			});
		}
	});
}
