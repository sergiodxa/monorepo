/**
 * Tests for the MusicKit wrappers: the message each catalog, library and player call sends,
 * how refs reach Swift, the typed failures, and how `player.watch` follows `music` events.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { MusicPlayerState, MusicSearchResults, Song } from "./music.js";

import * as music from "./music.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A library song as Swift answers it. */
const SONG: Song = {
	kind: "song",
	id: "1152921504606846977",
	source: "library",
	title: "Clair de Lune",
	artist: "Claude Debussy",
	album: "Suite bergamasque",
	duration: 301.5,
	isrc: "USXXX0000001",
	artworkURL: null,
	url: null,
};

/** The player paused on nothing. */
const IDLE: MusicPlayerState = {
	status: "stopped",
	currentTime: 0,
	duration: null,
	rate: 1,
	shuffle: false,
	repeat: "off",
	current: null,
};

describe("music", () => {
	test("search sends the term with its options and answers results by kind", async () => {
		let results: MusicSearchResults = { songs: [SONG], albums: [], artists: [], playlists: [] };
		let native = stubNative({ "music.search": { value: results } });
		STUB.native = native;
		let found = await music.search("debussy", { kinds: ["song", "album"], limit: 5, offset: 5 });
		await music.search("satie");

		expect(isSuccess(found) && found.data).toEqual(results);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ term: "debussy", kinds: ["song", "album"], limit: 5, offset: 5 },
			{ term: "satie" },
		]);
	});

	test("library reads one kind a page at a time", async () => {
		let native = stubNative({ "music.library": { value: [SONG] } });
		STUB.native = native;
		let songs = await music.library("song", { limit: 20, offset: 40 });
		await music.library("playlist");

		expect(isSuccess(songs) && songs.data).toEqual([SONG]);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ kind: "song", limit: 20, offset: 40 },
			{ kind: "playlist" },
		]);
	});

	test("get and tracks send only the ref, defaulting to the catalog", async () => {
		let native = stubNative({ "music.get": { value: SONG }, "music.tracks": { value: [SONG] } });
		STUB.native = native;
		await music.get(SONG);
		await music.tracks({ kind: "album", id: "1440857000" });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ item: { kind: "song", id: SONG.id, source: "library" } },
			{ item: { kind: "album", id: "1440857000", source: "catalog" } },
		]);
	});

	test("play sends library songs with their source, so Swift reads them from the library", async () => {
		let native = stubNative({ "music.play": {} });
		STUB.native = native;
		await music.player.play([SONG, { kind: "playlist", id: "pl.u-123" }]);

		expect(native.calls[0]?.args).toEqual({
			items: [
				{ kind: "song", id: SONG.id, source: "library" },
				{ kind: "playlist", id: "pl.u-123", source: "catalog" },
			],
		});
	});

	test("resume is its own call, and the queue adds last unless told next", async () => {
		let native = stubNative({ "music.resume": {}, "music.enqueue": {}, "music.dequeue": {} });
		STUB.native = native;
		await music.player.resume();
		await music.player.queue.add([SONG]);
		await music.player.queue.add([SONG], { position: "next" });
		await music.player.queue.remove("entry-1");

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["resume", {}],
			["enqueue", { items: [{ kind: "song", id: SONG.id, source: "library" }], position: "last" }],
			["enqueue", { items: [{ kind: "song", id: SONG.id, source: "library" }], position: "next" }],
			["dequeue", { id: "entry-1" }],
		]);
	});

	test("player controls send their settings", async () => {
		let native = stubNative({ "music.seek": {}, "music.set": {} });
		STUB.native = native;
		await music.player.seek(42);
		await music.player.set({ shuffle: true, repeat: "all" });

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["seek", { seconds: 42 }],
			["set", { shuffle: true, repeat: "all" }],
		]);
	});

	test("a catalog play without a subscription fails with subscription-required", async () => {
		STUB.native = stubNative({ "music.play": { error: { code: "subscription-required" } } });
		let result = await music.player.play([{ kind: "song", id: "1440857781" }]);

		expect(isFailure(result) && result.error.code).toBe("subscription-required");
	});

	test("an app without the capability fails with undeclared", async () => {
		STUB.native = stubNative({ "music.state": { error: { code: "undeclared" } } });
		let result = await music.player.state();

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("watch yields the state now, then each music event, and cancels on abort", async () => {
		let native = stubNative({ "music.watch": { value: IDLE }, "music.cancel": {} });
		STUB.native = native;
		let controller = new AbortController();
		let watched = await music.player.watch({ signal: controller.signal });
		if (!isSuccess(watched)) throw new Error("watch failed");
		let seen: MusicPlayerState["status"][] = [];
		for await (let state of watched.data) {
			seen.push(state.status);
			if (seen.length === 1) sendEvent("music", { ...IDLE, status: "playing" });
			else controller.abort();
		}

		expect(seen).toEqual(["stopped", "playing"]);
		expect(native.calls.map((message) => message.method)).toEqual(["watch", "cancel"]);
	});
});
