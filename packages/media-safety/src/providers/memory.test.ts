/**
 * Tests of the in-memory provider: what it answers with and without a script, and what it
 * records, since other tests trust both.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { MemoryMediaSafety } from "./memory.js";

/** A file to scan. */
const FILE = { data: new TextEncoder().encode("abc"), type: "image/png" };

test("gives the scripted answers in order, and then finds nothing", async () => {
	let safety = new MemoryMediaSafety().matchNext({ kind: "near" }).failNext();

	expect(unwrap(await safety.scan(FILE)).match).toEqual({
		category: "csam",
		providerCategory: "csam",
		kind: "near",
	});
	let failed = await safety.scan(FILE);
	expect(isFailure(failed) && failed.error.retryable).toBe(true);
	expect(unwrap(await safety.scan(FILE))).toEqual({
		match: null,
		sha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
	});
	expect(safety.scans).toHaveLength(3);
});
