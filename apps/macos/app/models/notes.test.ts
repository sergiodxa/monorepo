/**
 * Tests for the note store's change tracking: every store over one database hears the
 * others' changes and shares their revision, and a store over another database does not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, expect, test, vi } from "vitest";

import { openDatabase } from "~/app/initializers/database";
import { createNoteStore } from "~/app/models/notes";
import { installNative, restoreNative } from "~/app/test/native";

afterEach(() => restoreNative());

test("stores over one database share changes and revisions", async () => {
	installNative();
	let database = await openDatabase();
	let router = createNoteStore(database);
	let listeners = createNoteStore(database);
	let other = createNoteStore(await openDatabase("other"));
	let heard: number[] = [];
	let stop = listeners.subscribe((revision) => heard.push(revision));
	other.subscribe(() => heard.push(-1));

	await router.add("One");
	await router.append((await router.list())[0]?.id ?? 0, "two");
	await router.clear();
	stop();
	await router.add("Unheard");

	await vi.waitFor(() => expect(heard).toEqual([1, 2, 3]));
	expect(listeners.revision()).toBe(4);
	expect(other.revision()).toBe(0);
});

test("list answers each note with its id, newest first", async () => {
	installNative();
	let store = createNoteStore(await openDatabase());
	await store.add("First");
	await store.add("Second");

	expect(await store.list()).toEqual([
		{ id: 2, body: "Second" },
		{ id: 1, body: "First" },
	]);
});
