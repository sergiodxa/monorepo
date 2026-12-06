/**
 * Tests for the Shazam wrappers: the message each source sends, aborting a recognition,
 * songs reaching a `listen` iterable until it is aborted or left, and saving to the library.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { Song } from "./shazam.js";

import * as shazam from "./shazam.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => {
	STUB.native?.restore();
	vi.restoreAllMocks();
});

/** A song as Swift answers it. */
const SONG: Song = {
	title: "Clair de Lune",
	artist: "Claude Debussy",
	album: "Suite bergamasque",
	genres: ["Classical"],
	artworkURL: "https://is1-ssl.mzstatic.com/image/thumb/a.jpg",
	appleMusicURL: "https://music.apple.com/us/album/1?i=2",
	appleMusicID: "2",
	webURL: "https://www.shazam.com/track/3",
	isrc: "USXXX0000001",
	shazamID: "3",
	explicit: false,
	matchOffset: 31.2,
};

/** Lets pending event deliveries and native replies settle. */
async function settle() {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("shazam.recognize", () => {
	test("listens on the microphone for the given seconds and answers the song", async () => {
		let native = stubNative({ "shazam.recognize": { value: SONG } });
		STUB.native = native;
		let result = await shazam.recognize({ seconds: 8 });

		expect(isSuccess(result) && result.data).toEqual(SONG);
		expect(native.calls[0]?.args).toEqual({ seconds: 8 });
	});

	test("answers null when nothing matched", async () => {
		STUB.native = stubNative({ "shazam.recognize": { value: null } });
		let result = await shazam.recognize();

		expect(isSuccess(result) && result.data).toBeNull();
	});

	test("without a declared microphone fails with undeclared", async () => {
		STUB.native = stubNative({ "shazam.recognize": { error: { code: "undeclared" } } });
		let result = await shazam.recognize();

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("a file sends its path", async () => {
		let native = stubNative({ "shazam.recognize": { value: SONG } });
		STUB.native = native;
		await shazam.recognize({ file: "~/Music/clip.m4a" });

		expect(native.calls[0]?.args).toEqual({ path: "~/Music/clip.m4a" });
	});

	test("audio bytes cross as base64", async () => {
		let native = stubNative({ "shazam.recognize": { value: SONG } });
		STUB.native = native;
		await shazam.recognize({ audio: new Uint8Array([0x49, 0x44, 0x33]) });

		expect(native.calls[0]?.args).toEqual({ audio: "SUQz" });
	});

	test("an already aborted signal fails with aborted without calling Swift", async () => {
		let native = stubNative();
		STUB.native = native;
		let result = await shazam.recognize({ signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("aborting mid-recognition fails with aborted and cancels that call by its callId", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"shazam.recognize": async () => {
				controller.abort();
				await settle();
				return { value: SONG };
			},
			"shazam.cancel": {},
		});
		STUB.native = native;
		let result = await shazam.recognize({ signal: controller.signal });
		await settle();

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls.map((message) => message.method)).toEqual(["recognize", "cancel"]);
		expect(native.calls[0]?.args.callId).toEqual(expect.any(String));
		expect(native.calls[1]?.args).toEqual({ callId: native.calls[0]?.args.callId });
	});
});

describe("shazam.listen", () => {
	test("yields the songs of its own session until the loop breaks, then cancels it", async () => {
		let native = stubNative({ "shazam.listen": {}, "shazam.cancel": {} });
		STUB.native = native;
		let songs = await shazam.listen();
		expect(isSuccess(songs)).toBe(true);
		if (!isSuccess(songs)) return;
		let id = native.calls[0]?.args.id;
		sendEvent("shazam", { id: "someone-else", song: { ...SONG, title: "Other" } });
		sendEvent("shazam", { id, song: SONG });
		let seen: Song[] = [];
		for await (let song of songs.data) {
			seen.push(song);
			break;
		}
		await settle();

		expect(seen).toEqual([SONG]);
		expect(native.calls.map((message) => message.method)).toEqual(["listen", "cancel"]);
		expect(native.calls[1]?.args).toEqual({ callId: native.calls[0]?.args.callId });
	});

	test("ends after the songs already heard once the signal aborts", async () => {
		let controller = new AbortController();
		let native = stubNative({ "shazam.listen": {}, "shazam.cancel": {} });
		STUB.native = native;
		let songs = await shazam.listen({ signal: controller.signal });
		expect(isSuccess(songs)).toBe(true);
		if (!isSuccess(songs)) return;
		let id = native.calls[0]?.args.id;
		let seen: Song[] = [];
		let reading = (async () => {
			for await (let song of songs.data) seen.push(song);
		})();
		sendEvent("shazam", { id, song: SONG });
		await settle();
		controller.abort();
		await reading;

		expect(seen).toEqual([SONG]);
		expect(native.calls.map((message) => message.method)).toEqual(["listen", "cancel"]);
	});

	test("an already aborted signal fails with aborted without calling Swift", async () => {
		let native = stubNative();
		STUB.native = native;
		let songs = await shazam.listen({ signal: AbortSignal.abort() });

		expect(isFailure(songs) && songs.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("runs on a WebKit without AbortSignal.any, ending when the caller's signal aborts", async () => {
		vi.spyOn(AbortSignal, "any").mockImplementation(() => {
			throw new TypeError("not a function");
		});
		let controller = new AbortController();
		let native = stubNative({ "shazam.listen": {}, "shazam.cancel": {} });
		STUB.native = native;
		let songs = await shazam.listen({ signal: controller.signal });
		expect(isSuccess(songs)).toBe(true);
		if (!isSuccess(songs)) return;
		let seen: Song[] = [];
		let reading = (async () => {
			for await (let song of songs.data) seen.push(song);
		})();
		sendEvent("shazam", { id: native.calls[0]?.args.id, song: SONG });
		await settle();
		controller.abort();
		await reading;

		expect(seen).toEqual([SONG]);
		expect(native.calls.map((message) => message.method)).toEqual(["listen", "cancel"]);
	});

	test("a refused microphone fails to start", async () => {
		STUB.native = stubNative({ "shazam.listen": { error: { code: "denied" } } });
		let songs = await shazam.listen();

		expect(isFailure(songs) && songs.error.code).toBe("denied");
	});
});

describe("shazam.addToLibrary", () => {
	test("sends the song", async () => {
		let native = stubNative({ "shazam.addToLibrary": {} });
		STUB.native = native;
		let saved = await shazam.addToLibrary(SONG);

		expect(isSuccess(saved)).toBe(true);
		expect(native.calls[0]?.args).toEqual({ song: SONG });
	});

	test("a song without a shazamID fails with invalid without calling Swift", async () => {
		let native = stubNative();
		STUB.native = native;
		let saved = await shazam.addToLibrary({ ...SONG, shazamID: null });

		expect(isFailure(saved) && saved.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});
});
