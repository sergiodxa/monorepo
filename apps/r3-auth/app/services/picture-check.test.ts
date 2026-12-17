/**
 * Tests of the check on uploaded pictures: that it stays out of the way while it is off, and
 * what the log says of a match, which is all that is kept of one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Log } from "@sdxc/logger";
import { MemoryMediaSafety } from "@sdxc/media-safety/providers/memory";
import { isFailure } from "@sdxc/result";
import { expect, test } from "vitest";

import { checkPicture } from "~/app/services/picture-check";
import { makePicture } from "~/app/test/pictures";

test("passes everything while the check is off", async () => {
	let log = new Log({ kind: "request", sink: () => {} });
	let file = await makePicture("png", 4, 4);

	expect(isFailure(await checkPicture({ mediaSafety: null, log }, file))).toBe(false);
});

test("records a match by its digest and category", async () => {
	let records: Record<string, unknown>[] = [];
	let log = new Log({ kind: "request", sink: (record) => void records.push(record) });
	let mediaSafety = new MemoryMediaSafety().matchNext({ kind: "near" });
	let file = await makePicture("png", 4, 4);

	await log.run(async () => {
		let checked = await checkPicture({ mediaSafety, log }, file);
		expect(isFailure(checked) && checked.error.problem).toBe("matched");
	});

	let record = JSON.stringify(records);
	expect(record).toContain("picture.matched");
	expect(record).toContain('"csam"');
	expect(record).toMatch(/[0-9a-f]{64}/);
});
