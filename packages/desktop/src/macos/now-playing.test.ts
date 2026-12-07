/**
 * Tests for the Now Playing wrappers: the message each sends, artwork read from a URL into
 * base64, and each chosen action reaching only the handler set for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { http as mock, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import { sendEvent, stubNative } from "../test.js";

import type { MediaCommandEvent } from "./now-playing.js";

import * as nowPlaying from "./now-playing.js";

/** Bytes whose base64 is `AQID`. */
const BYTES = new Uint8Array([1, 2, 3]);

const SERVER = setupServer(
	mock.get("https://artwork.com/large.png", () => HttpResponse.arrayBuffer(BYTES.buffer)),
	mock.get("https://artwork.com/missing.png", () => new HttpResponse(null, { status: 404 })),
);

/** Every native method the module calls, answered with success. */
const DONE = {
	"nowPlaying.setMetadata": {},
	"nowPlaying.setPlaybackState": {},
	"nowPlaying.setPositionState": {},
	"nowPlaying.setActionHandler": {},
	"nowPlaying.clear": {},
};

/** Lets `data:` URLs through to `fetch`, which decodes them itself, and refuses any other. */
beforeAll(() =>
	SERVER.listen({
		onUnhandledRequest(request, print) {
			if (request.url.startsWith("http")) print.error();
		},
	}),
);
/** Drops every handler a test set, so the next test starts with none listening. */
afterEach(async () => {
	let native = stubNative(DONE);
	await nowPlaying.clear();
	native.restore();
	SERVER.resetHandlers();
});
afterAll(() => SERVER.close());

describe("nowPlaying", () => {
	test("setMetadata sends the item without artwork as given", async () => {
		let native = stubNative(DONE);
		let result = await nowPlaying.setMetadata({ title: "Notes", artist: "Me", mediaType: "video" });
		native.restore();

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([
			{
				module: "nowPlaying",
				method: "setMetadata",
				args: { title: "Notes", artist: "Me", mediaType: "video" },
			},
		]);
	});

	test("setMetadata reads the largest artwork and sends it as base64", async () => {
		let native = stubNative(DONE);
		let result = await nowPlaying.setMetadata({
			title: "Notes",
			artwork: [
				{ src: "https://artwork.com/missing.png", sizes: "96x96" },
				{ src: "https://artwork.com/large.png", sizes: "128x128 512x512" },
			],
		});
		native.restore();

		expect(isSuccess(result)).toBe(true);
		expect(native.calls[0]?.args).toEqual({ title: "Notes", artwork: "AQID" });
	});

	test("setMetadata reads a data: URL", async () => {
		let native = stubNative(DONE);
		await nowPlaying.setMetadata({ artwork: [{ src: "data:image/png;base64,AQID" }] });
		native.restore();

		expect(native.calls[0]?.args).toEqual({ artwork: "AQID" });
	});

	test("artwork that answers 404 fails with not-found before reaching Swift", async () => {
		let native = stubNative(DONE);
		let result = await nowPlaying.setMetadata({
			artwork: [{ src: "https://artwork.com/missing.png" }],
		});
		native.restore();

		expect(isFailure(result) && result.error.code).toBe("not-found");
		expect(native.calls).toEqual([]);
	});

	test("state and position are sent on their own", async () => {
		let native = stubNative(DONE);
		await nowPlaying.setPositionState({ duration: 90, position: 12, playbackRate: 1.5 });
		await nowPlaying.setPlaybackState("paused");
		await nowPlaying.setPositionState();
		native.restore();

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["setPositionState", { duration: 90, position: 12, playbackRate: 1.5 }],
			["setPlaybackState", { state: "paused" }],
			["setPositionState", {}],
		]);
	});

	test("setActionHandler turns an action on with its options and off with null", async () => {
		let native = stubNative(DONE);
		await nowPlaying.setActionHandler("seekforward", () => {}, { seekOffset: 30 });
		await nowPlaying.setActionHandler("changeplaybackrate", () => {}, { playbackRates: [1, 2] });
		await nowPlaying.setActionHandler("seekforward", null);
		native.restore();

		expect(native.calls.map(({ args }) => args)).toEqual([
			{ action: "seekforward", enabled: true, seekOffset: 30 },
			{ action: "changeplaybackrate", enabled: true, playbackRates: [1, 2] },
			{ action: "seekforward", enabled: false },
		]);
	});

	test("each chosen action reaches only its own handler", async () => {
		let native = stubNative(DONE);
		let seen: MediaCommandEvent[] = [];
		await nowPlaying.setActionHandler("pause", (details) => seen.push(details));
		await nowPlaying.setActionHandler("seekto", (details) => seen.push(details));
		native.restore();
		sendEvent("media-command", { action: "pause" });
		sendEvent("media-command", { action: "seekto", seekTime: 42.5 });
		sendEvent("media-command", { action: "nexttrack" });
		await Promise.resolve();

		expect(seen).toEqual([{ action: "pause" }, { action: "seekto", seekTime: 42.5 }]);
	});

	test("a handler Swift refused, or one cleared, never runs", async () => {
		let refusing = stubNative({ "nowPlaying.setActionHandler": { error: { code: "invalid" } } });
		let seen: string[] = [];
		let result = await nowPlaying.setActionHandler("play", () => seen.push("refused"));
		refusing.restore();
		let native = stubNative(DONE);
		await nowPlaying.setActionHandler("stop", () => seen.push("cleared"));
		await nowPlaying.clear();
		native.restore();
		sendEvent("media-command", { action: "play" });
		sendEvent("media-command", { action: "stop" });
		await Promise.resolve();

		expect(isFailure(result) && result.error.code).toBe("invalid");
		expect(seen).toEqual([]);
	});
});
