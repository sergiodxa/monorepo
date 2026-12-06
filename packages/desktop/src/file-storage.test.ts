/**
 * Tests for the file-backed key-value storage the Bun runtime uses: values survive a new
 * storage over the same file, the file is private to the user, and an unreadable file
 * starts empty.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterEach, beforeEach, describe, expect, test } from "vitest";

import { createFileStorage } from "./file-storage.js";

/** The folder each test writes in. */
const FOLDER = { path: "" };

beforeEach(() => {
	FOLDER.path = mkdtempSync(join(tmpdir(), "sdxc-desktop-storage-"));
});

afterEach(() => {
	rmSync(FOLDER.path, { recursive: true, force: true });
});

describe("createFileStorage", () => {
	test("keeps values across storages over the same file", () => {
		let file = join(FOLDER.path, "nested", "storage.json");
		let first = createFileStorage(file);
		first.setItem("theme", "dark");
		first.setItem("gone", "soon");
		first.removeItem("gone");
		let second = createFileStorage(file);

		expect(second.getItem("theme")).toBe("dark");
		expect(second.getItem("gone")).toBeNull();
		expect(JSON.parse(readFileSync(file, "utf8"))).toEqual({ theme: "dark" });
		expect(statSync(file).mode & 0o777).toBe(0o600);
	});

	test("starts empty from a file that is not a JSON object of strings", () => {
		let file = join(FOLDER.path, "storage.json");
		writeFileSync(file, "not json");
		let broken = createFileStorage(file);
		writeFileSync(file, JSON.stringify({ kept: "yes", dropped: 1 }));
		let mixed = createFileStorage(file);

		expect(broken.getItem("kept")).toBeNull();
		expect(mixed.getItem("kept")).toBe("yes");
		expect(mixed.getItem("dropped")).toBeNull();
	});

	test("lasts as long as the object with no file and no data folder", () => {
		let storage = createFileStorage();
		storage.setItem("key", "value");

		expect(storage.getItem("key")).toBe("value");
	});
});
