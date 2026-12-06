/**
 * Tests for the MusicKit wrappers: the message each sends, the defaults it leaves to
 * Swift, and how authorization and catalog failures map.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import type { MusicSearchResults, Song } from "./music.js";

import * as music from "./music.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A catalog song as Swift answers it. */
const SONG: Song = {
	id: "1440857781",
	title: "Clair de Lune",
	artist: "Claude Debussy",
	album: "Suite bergamasque",
	duration: 301.5,
	isrc: "USXXX0000001",
	artworkURL: "https://is1-ssl.mzstatic.com/image/thumb/a.jpg",
	url: "https://music.apple.com/us/song/1440857781",
};

describe("music", () => {
	test("authorization and authorize answer the status", async () => {
		STUB.native = stubNative({
			"music.authorization": { value: "not-determined" },
			"music.authorize": { value: "authorized" },
		});
		let before = await music.authorization();
		let after = await music.authorize();

		expect(isSuccess(before) && before.data).toBe("not-determined");
		expect(isSuccess(after) && after.data).toBe("authorized");
	});

	test("search sends the query with its options and answers results by kind", async () => {
		let results: MusicSearchResults = { songs: [SONG], albums: [], artists: [], playlists: [] };
		let native = stubNative({ "music.search": { value: results } });
		STUB.native = native;
		let found = await music.search("debussy", { types: ["songs", "albums"], limit: 5 });
		await music.search("satie");

		expect(isSuccess(found) && found.data).toEqual(results);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ query: "debussy", types: ["songs", "albums"], limit: 5 },
			{ query: "satie" },
		]);
	});

	test("library reads send their limit", async () => {
		let native = stubNative({
			"music.librarySongs": { value: [SONG] },
			"music.libraryPlaylists": { value: [] },
		});
		STUB.native = native;
		let songs = await music.librarySongs({ limit: 20 });
		await music.libraryPlaylists();

		expect(isSuccess(songs) && songs.data).toEqual([SONG]);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["librarySongs", { limit: 20 }],
			["libraryPlaylists", {}],
		]);
	});

	test("play sends the ids, and resumes with none", async () => {
		let native = stubNative({ "music.play": {} });
		STUB.native = native;
		await music.play([SONG.id]);
		await music.play();

		expect(native.calls.map((message) => message.args)).toEqual([{ ids: [SONG.id] }, { ids: [] }]);
	});

	test("calls before authorize fail with denied", async () => {
		STUB.native = stubNative({ "music.next": { error: { code: "denied" } } });
		let result = await music.next();

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("an app without the capability fails with undeclared", async () => {
		STUB.native = stubNative({ "music.nowPlaying": { error: { code: "undeclared" } } });
		let result = await music.nowPlaying();

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});
});
