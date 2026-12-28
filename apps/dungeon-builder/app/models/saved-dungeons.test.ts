/**
 * The saves of a browser: each stands alone, so nothing that goes wrong with one reaches another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { SavedDungeon } from "./saved-dungeons";

import { SavedDungeons } from "./saved-dungeons";

/** A storage that holds this many characters, like the one of a browser. */
class SmallStorage implements Storage {
	#entries = new Map<string, string>();

	constructor(public room = 100_000) {}

	get length(): number {
		return this.#entries.size;
	}

	key(index: number): string | null {
		return [...this.#entries.keys()][index] ?? null;
	}

	getItem(key: string): string | null {
		return this.#entries.get(key) ?? null;
	}

	setItem(key: string, value: string): void {
		let used = 0;
		for (let [other, text] of this.#entries) if (other !== key) used += text.length;
		if (used + value.length > this.room) throw new DOMException("Full", "QuotaExceededError");
		this.#entries.set(key, value);
	}

	removeItem(key: string): void {
		this.#entries.delete(key);
	}

	clear(): void {
		this.#entries.clear();
	}
}

function savedAt(time: number, more: Partial<SavedDungeon> = {}): SavedDungeon {
	return {
		savedAt: time,
		played: 60_000,
		ether: 120,
		tally: { groups: 2, killed: 1, escaped: 3, stolen: 50, drained: 8, lost: 1 },
		floor: 0,
		view: { x: 1, y: 2, zoom: 2 },
		told: ["born"],
		game: { version: 1 },
		...more,
	};
}

let storage: SmallStorage;
let saves: SavedDungeons;

beforeEach(() => {
	storage = new SmallStorage();
	saves = new SavedDungeons(() => storage);
});

describe("SavedDungeons", () => {
	test("keeps the automatic save apart from the one made by hand", () => {
		saves.write("a", "hand", "Cellar", savedAt(1, { ether: 10 }));
		saves.write("a", "auto", "Cellar", savedAt(2, { ether: 20 }));
		saves.write("a", "auto", "Cellar", savedAt(3, { ether: 30 }));
		expect(unwrap(saves.read("a", "hand"), () => null)?.ether).toBe(10);
		expect(unwrap(saves.read("a", "auto"), () => null)).toEqual(savedAt(3, { ether: 30 }));
	});

	test("lists the newest first, with what tells them apart", () => {
		saves.write("a", "hand", "Cellar", savedAt(1));
		saves.write("b", "auto", "Crypt", savedAt(5));
		saves.write("a", "auto", "Cellar", savedAt(3));
		storage.setItem("something-else", "1");
		expect(saves.list().map(({ kind, name }) => `${name} ${kind}`)).toEqual([
			"Crypt auto",
			"Cellar auto",
			"Cellar hand",
		]);
		expect(saves.list()[0]?.summary).toMatchObject({ savedAt: 5, ether: 120, played: 60_000 });
	});

	test.each(["", "{", "null", '{"savedAt":1}'])("a save that says %j spoils no other", (text) => {
		saves.write("a", "hand", "Cellar", savedAt(1));
		saves.write("b", "hand", "Crypt", savedAt(9));
		storage.setItem("dungeon-builder:1:b:hand", text);
		expect(isFailure(saves.read("b", "hand"))).toBe(true);
		expect(saves.list()).toMatchObject([
			{ id: "a", summary: { savedAt: 1 } },
			{ id: "b", name: "Crypt", summary: null },
		]);
	});

	test("a save from when there was one floor opens on it", () => {
		let { floor: _, ...before } = savedAt(1);
		storage.setItem("dungeon-builder:1:a:hand", JSON.stringify(before));
		expect(unwrap(saves.read("a", "hand"), () => null)?.floor).toBe(0);
	});

	test("a full storage says so and keeps what was there", () => {
		saves.write("a", "hand", "Cellar", savedAt(1));
		storage.room = 500;
		let result = saves.write("a", "hand", "Cellar", savedAt(2, { game: "x".repeat(900) }));
		expect(isFailure(result) && result.error.reason).toBe("full");
		expect(unwrap(saves.read("a", "hand"), () => null)).toEqual(savedAt(1));
	});

	test("a blocked storage answers as if it were empty, and says so when writing", () => {
		let blocked = new SavedDungeons(() => {
			throw new DOMException("No", "SecurityError");
		});
		expect(blocked.list()).toEqual([]);
		expect(isFailure(blocked.read("a", "hand"))).toBe(true);
		let result = blocked.write("a", "hand", "Cellar", savedAt(1));
		expect(isFailure(result) && result.error.reason).toBe("blocked");
	});

	test("both saves of a dungeon take its new name", () => {
		saves.write("a", "hand", "Cellar", savedAt(1));
		saves.write("a", "auto", "Cellar", savedAt(2));
		expect(isSuccess(saves.rename("a", "Crypt"))).toBe(true);
		expect(saves.list().map(({ name }) => name)).toEqual(["Crypt", "Crypt"]);
	});

	test("deletes one save and leaves the other, and nothing behind the last", () => {
		saves.write("a", "hand", "Cellar", savedAt(1));
		saves.write("a", "auto", "Cellar", savedAt(2));
		saves.delete("a", "auto");
		expect(saves.list()).toMatchObject([{ kind: "hand", name: "Cellar" }]);
		saves.delete("a", "hand");
		expect(storage.length).toBe(0);
	});
});
