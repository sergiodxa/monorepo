/**
 * The save store on a real browser's IndexedDB: the engine's binary save round-trips there and in
 * the localStorage fallback, a refused write keeps the slot's last save, and a city saved the old
 * way is moved across only once read back identical, the newer of two copies winning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { failure, success } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { SaveFile } from "~/app/services/engines/catalog";
import type { WorkerMessage } from "~/app/services/simulation/protocol";

import { saveFile } from "~/app/services/engines/catalog";
import { SimulationHost } from "~/app/services/simulation/host";
import { MAP_SIZES } from "~/app/services/simulation/settings";

import type { Saved, SaveStore } from "./save-store";

import { readAutosave } from "./autosave";
import {
	LEGACY_KEYS,
	localSaveStore,
	moveLegacySaves,
	openSaveStore,
	savedFromBytes,
	savedFromFile,
} from "./save-store";

let databases: string[] = [];

afterEach(async () => {
	localStorage.clear();
	for (let name of databases.splice(0)) {
		await new Promise((resolve) => {
			let request = indexedDB.deleteDatabase(name);
			request.addEventListener("success", resolve);
			request.addEventListener("error", resolve);
		});
	}
});

/** A fresh, empty store in a database of its own. */
async function freshStore(): Promise<SaveStore> {
	let name = `civitas-test-${databases.length}-${performance.now()}`;
	databases.push(name);
	let opened = await openSaveStore(name);
	if (opened.status === "failure") throw opened.error;
	return opened.data;
}

/** The small map these saves are founded on, so a save writes in well under the test timeout. */
const SMALL_MAP = MAP_SIZES.classic;

/** The Buenos Aires start as the engine saves it, `hours` of game time in. */
function buenosAires(hours = 0): SaveFile {
	let messages: WorkerMessage[] = [];
	let clock = { now: () => 0, schedule: () => () => {} };
	let host = new SimulationHost((message) => messages.push(message), clock);
	host.handle({
		type: "init",
		config: { seed: "save-store", ...SMALL_MAP },
		scenario: "buenos-aires",
	} as never);
	if (hours > 0) host.handle({ type: "step", ticks: hours * 60 });
	host.handle({ type: "save", id: 1 });
	let saved = messages.find((message) => message.type === "saved");
	if (saved?.type !== "saved") throw new Error("The engine did not save");
	return saveFile("dev", saved.state);
}

/** The Buenos Aires start as the engine's binary save, which it encodes off the page. */
async function buenosAiresBytes(): Promise<Saved> {
	let messages: WorkerMessage[] = [];
	let clock = { now: () => 0, schedule: () => () => {} };
	let host = new SimulationHost((message) => messages.push(message), clock);
	host.handle({
		type: "init",
		config: { seed: "save-store", ...SMALL_MAP },
		scenario: "buenos-aires",
	} as never);
	host.handle({ type: "save-bytes", id: 1 });
	await expect.poll(() => messages.some((message) => message.type === "saved-bytes")).toBe(true);
	let answer = messages.find((message) => message.type === "saved-bytes");
	if (answer?.type !== "saved-bytes") throw new Error("The engine did not save");
	let saved = savedFromBytes(answer.bytes, 0);
	if (saved === null) throw new Error("The engine's binary save did not read");
	return saved;
}

describe("openSaveStore", () => {
	test("keeps the engine's binary save as it was written", async () => {
		let store = await freshStore();
		let saved = await buenosAiresBytes();
		expect((await store.write("autosave", saved)).status).toBe("success");
		let read = await store.read("autosave");
		expect(read?.engine).toBe("dev");
		if (read === null || !("saveBytes" in read.restore) || !("saveBytes" in saved.restore)) {
			return expect.fail("The slot lost its binary save");
		}
		expect([...read.restore.saveBytes]).toEqual([...saved.restore.saveBytes]);
	});

	test("a write the browser refuses keeps the slot's last save", async () => {
		let store = await freshStore();
		let file = buenosAires();
		let first = savedFromFile(file);
		await store.write("save", first);
		let unstorable = {
			...first,
			restore: { save: { ...file.state, refuse: () => 0 } },
		};

		let written = await store.write("save", unstorable as unknown as Saved);

		expect(written.status).toBe("failure");
		expect(JSON.stringify(await store.read("save"))).toBe(JSON.stringify(first));
	}, 60_000);
});

describe("localSaveStore", () => {
	test("keeps a binary save as text and reads the same bytes back", async () => {
		let store = localSaveStore(localStorage);
		let saved = await buenosAiresBytes();
		await store.write("save", saved);
		let read = await store.read("save");
		if (read === null || !("saveBytes" in read.restore) || !("saveBytes" in saved.restore)) {
			return expect.fail("The slot lost its binary save");
		}
		expect([...read.restore.saveBytes]).toEqual([...saved.restore.saveBytes]);
	});
});

describe("moveLegacySaves", () => {
	test("moves a real save from localStorage and resumes it, removing the old copy", async () => {
		let store = await freshStore();
		let file = buenosAires();
		localStorage.setItem(LEGACY_KEYS.autosave, JSON.stringify(file));

		expect(await moveLegacySaves(store, localStorage)).toEqual({ autosave: "moved" });
		expect(localStorage.getItem(LEGACY_KEYS.autosave)).toBeNull();
		let resumed = await readAutosave(store, localStorage);
		expect(JSON.stringify(resumed?.saved)).toBe(JSON.stringify(savedFromFile(file)));
		expect(await moveLegacySaves(store, localStorage)).toEqual({});
	});

	test("keeps an old save it cannot read, and writes nothing", async () => {
		let store = await freshStore();
		localStorage.setItem(LEGACY_KEYS.save, "{broken");

		expect(await moveLegacySaves(store, localStorage)).toEqual({ save: "unreadable" });
		expect(localStorage.getItem(LEGACY_KEYS.save)).toBe("{broken");
		expect(await store.read("save")).toBeNull();
	});

	test("keeps the old save when the new copy is not written or reads back different", async () => {
		let store = await freshStore();
		let text = JSON.stringify(buenosAires());
		localStorage.setItem(LEGACY_KEYS.autosave, text);

		let refusing: SaveStore = {
			read: (slot) => store.read(slot),
			write: async () => failure(new Error("full")),
		};
		expect(await moveLegacySaves(refusing, localStorage)).toEqual({ autosave: "failed" });
		expect(localStorage.getItem(LEGACY_KEYS.autosave)).toBe(text);

		let other = buenosAires(1);
		let written = false;
		let mismatched: SaveStore = {
			read: async () => (written ? savedFromFile(other) : null),
			write: async () => {
				written = true;
				return success(null);
			},
		};
		expect(await moveLegacySaves(mismatched, localStorage)).toEqual({ autosave: "failed" });
		expect(localStorage.getItem(LEGACY_KEYS.autosave)).toBe(text);
	});

	test("a newer copy in the store stays, and an older one is replaced by the old save", async () => {
		let store = await freshStore();
		let early = buenosAires();
		let later = buenosAires(1);

		await store.write("autosave", savedFromFile(later));
		localStorage.setItem(LEGACY_KEYS.autosave, JSON.stringify(early));
		expect(await moveLegacySaves(store, localStorage)).toEqual({ autosave: "kept-newer" });
		expect((await store.read("autosave"))?.time).toBe(later.state.time);
		expect(localStorage.getItem(LEGACY_KEYS.autosave)).toBeNull();

		await store.write("save", savedFromFile(early));
		localStorage.setItem(LEGACY_KEYS.save, JSON.stringify(later));
		expect(await moveLegacySaves(store, localStorage)).toEqual({ save: "moved" });
		expect((await store.read("save"))?.time).toBe(later.state.time);
	});
});
