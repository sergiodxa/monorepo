/**
 * Tests for the Shazam wrappers: the message each sends, a match and a miss as values,
 * and recognized songs reaching `on("shazam", …)` while listening.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { ShazamMatch } from "./shazam.js";

import { on } from "./events.js";
import * as shazam from "./shazam.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A song as Swift answers it. */
const SONG: ShazamMatch = {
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

describe("shazam", () => {
	test("recognize sends the seconds and answers the match", async () => {
		let native = stubNative({ "shazam.recognize": { value: SONG } });
		STUB.native = native;
		let result = await shazam.recognize({ seconds: 8 });

		expect(isSuccess(result) && result.data).toEqual(SONG);
		expect(native.calls[0]?.args).toEqual({ seconds: 8 });
	});

	test("recognize answers null when nothing matched in time", async () => {
		STUB.native = stubNative({ "shazam.recognize": { value: null } });
		let result = await shazam.recognize();

		expect(isSuccess(result) && result.data).toBeNull();
	});

	test("recognize without a declared microphone fails with undeclared", async () => {
		STUB.native = stubNative({ "shazam.recognize": { error: { code: "undeclared" } } });
		let result = await shazam.recognize();

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("match sends the file's path", async () => {
		let native = stubNative({ "shazam.match": { value: SONG } });
		STUB.native = native;
		await shazam.match("~/Music/clip.m4a");

		expect(native.calls[0]?.args).toEqual({ path: "~/Music/clip.m4a" });
	});

	test("songs recognized while listening reach the shazam listeners", async () => {
		let native = stubNative({ "shazam.listen": {}, "shazam.stop": {} });
		STUB.native = native;
		let seen: ShazamMatch[] = [];
		let unsubscribe = on("shazam", (detail) => seen.push(detail));
		await shazam.listen();
		sendEvent("shazam", SONG);
		await Promise.resolve();
		await shazam.stop();
		unsubscribe();

		expect(seen).toEqual([SONG]);
		expect(native.calls.map((message) => message.method)).toEqual(["listen", "stop"]);
	});
});
