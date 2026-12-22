/**
 * Tests for binary save files: a world round-trips through bytes, the header names the engine
 * without decompressing, every older form of save still decodes, and damaged bytes are refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Simulation } from "~/app/services/simulation/engine";
import { layoutGridCity } from "~/app/services/simulation/opening";

import { saveFile } from "./catalog";
import { decodeSave, encodeSave, readSaveHeader } from "./save-bytes";

/** A small built city, so the save holds buildings, roads and utility lines. */
function city() {
	let sim = Simulation.create({ seed: "save-bytes" }, { trackChanges: false });
	layoutGridCity(sim, { columns: 2, rows: 1 });
	sim.advance(24);
	return sim.snapshot();
}

describe("binary saves", () => {
	test("a world round-trips through bytes and resumes identically", async () => {
		let state = city();
		let bytes = await encodeSave("2026.12.20", state);
		let file = await decodeSave(bytes);
		if (file === null) return expect.fail("the save did not decode");
		expect(file.engine).toBe("2026.12.20");
		expect(file.state).toEqual(state);
		expect(Simulation.restore(file.state).snapshot()).toEqual(state);
	});

	test("compresses a city to a fraction of its JSON", async () => {
		let state = city();
		let bytes = await encodeSave("dev", state);
		expect(bytes.length).toBeLessThan(JSON.stringify(state).length / 4);
	});

	test("the header names the engine and version without decompressing", async () => {
		let state = city();
		let bytes = await encodeSave("2026.12.1", state);
		expect(readSaveHeader(bytes)).toMatchObject({
			format: 2,
			engine: "2026.12.1",
			version: state.version,
		});
	});

	test("JSON save files, bare states and their text still decode", async () => {
		let state = city();
		let file = saveFile("2026.12.1", state);
		expect(await decodeSave(file)).toEqual(file);
		expect(await decodeSave(JSON.stringify(file))).toEqual(file);
		expect(await decodeSave(new TextEncoder().encode(JSON.stringify(file)))).toEqual(file);
		expect((await decodeSave(JSON.stringify(state)))?.engine).toBe("dev");
	});

	test("truncated or foreign bytes are refused", async () => {
		let bytes = await encodeSave("dev", city());
		expect(await decodeSave(bytes.subarray(0, bytes.length - 40))).toBeNull();
		expect(await decodeSave(bytes.subarray(0, 6))).toBeNull();
		expect(await decodeSave(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]))).toBeNull();
		expect(readSaveHeader(new TextEncoder().encode('{"format":1}'))).toBeNull();
	});
});
