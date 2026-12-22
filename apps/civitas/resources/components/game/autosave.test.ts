/**
 * The autosave slot: a real engine's save survives the round trip with the view beside it, a
 * full storage reports failure without throwing, a broken view never loses the city, and a
 * month turning is seen at its boundary.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { saveFile } from "~/app/services/engines/catalog";
import { MONTH } from "~/app/services/simulation/calendar";
import { Simulation } from "~/app/services/simulation/engine";

import type { AutosaveStorage, ViewState } from "./autosave";
import type { LegacyStorage } from "./save-store";

import {
	AUTOSAVE_VIEW_KEY,
	monthTurned,
	readAutosave,
	writeAutosave,
	writeViewState,
} from "./autosave";
import { localSaveStore } from "./save-store";

/** A storage held in memory, which refuses writes once `full` is set. */
function memoryStorage(): AutosaveStorage & LegacyStorage & { full: boolean } {
	let items = new Map<string, string>();
	return {
		full: false,
		getItem: (key) => items.get(key) ?? null,
		removeItem: (key) => void items.delete(key),
		setItem(key, value) {
			if (this.full) throw new DOMException("Storage is full", "QuotaExceededError");
			items.set(key, value);
		},
	};
}

const VIEW: ViewState = {
	camera: { x: 12, y: 8, zoom: 14 },
	speed: 2,
	overlays: { electricity: false, water: true, zoning: true },
};

describe("autosave", () => {
	test("reads back the city it wrote and how the player was looking at it", async () => {
		let storage = memoryStorage();
		let simulation = Simulation.create({ seed: "autosave-test", width: 32, height: 24 });
		simulation.advance(50);
		let file = saveFile("dev", simulation.snapshot());

		await writeAutosave(localSaveStore(storage), file);
		writeViewState(storage, VIEW);
		let restored = await readAutosave(localSaveStore(storage), storage);

		expect(restored?.file.engine).toBe("dev");
		expect(restored?.file.state.time).toBe(simulation.snapshot().time);
		expect(restored?.view).toEqual(VIEW);
	});

	test("remembers the growth notice the player dismissed across a reload", async () => {
		let storage = memoryStorage();
		await writeAutosave(
			localSaveStore(storage),
			saveFile("dev", Simulation.create({ seed: "autosave-test" }).snapshot()),
		);
		writeViewState(storage, { ...VIEW, dismissedHint: "residential,no-road" });

		expect((await readAutosave(localSaveStore(storage), storage))?.view?.dismissedHint).toBe(
			"residential,no-road",
		);
	});

	test("has nothing to resume before the first autosave", async () => {
		let storage = memoryStorage();
		expect(await readAutosave(localSaveStore(storage), storage)).toBeNull();
	});

	test("keeps the city when the saved view no longer reads", async () => {
		let storage = memoryStorage();
		await writeAutosave(
			localSaveStore(storage),
			saveFile("dev", Simulation.create({ seed: "autosave-test" }).snapshot()),
		);
		storage.setItem(AUTOSAVE_VIEW_KEY, "{not json");

		expect((await readAutosave(localSaveStore(storage), storage))?.view).toBeNull();
	});

	test("reports a full storage instead of throwing", async () => {
		let storage = memoryStorage();
		storage.full = true;

		let result = await writeAutosave(
			localSaveStore(storage),
			saveFile("dev", Simulation.create({ seed: "autosave-test" }).snapshot()),
		);

		expect(result.status).toBe("failure");
	});
});

describe("monthTurned", () => {
	test("sees the clock cross a month's boundary, and only then", () => {
		expect(monthTurned(MONTH - 60, MONTH)).toBe(true);
		expect(monthTurned(MONTH, MONTH + 60)).toBe(false);
		expect(monthTurned(10, 2 * MONTH + 10)).toBe(true);
	});
});
