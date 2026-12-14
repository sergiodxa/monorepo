/**
 * `transcode` on workerd, which has no threads: `thread: true` and the default run the chained
 * calls inline, writing the bytes those calls write.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { jpeg } from "@sdxc/jpeg";
import { png } from "@sdxc/png";
import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { resize } from "../resize/index.js";

import { transcode } from "./transcode.js";

describe("transcode on workerd", () => {
	test("runs inline whatever the thread option says, with the chained calls' bytes", async () => {
		let data = new Uint8ClampedArray(320 * 240 * 4).map((_, index) => (index * 37) & 0xff);
		let input = unwrap(await png.encode({ width: 320, height: 240, data }).bytes());
		let expected = unwrap(
			await jpeg.encode(resize(png.decode(input), { width: 160 }), { quality: 80 }).bytes(),
		);
		for (let thread of [undefined, true]) {
			let output = transcode(input, {
				from: png,
				to: jpeg,
				operations: [["resize", { width: 160 }]],
				encode: { quality: 80 },
				thread,
			});
			expect(unwrap(await output.bytes())).toEqual(expected);
		}
	});
});
