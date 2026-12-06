/**
 * Tests for the Now Playing wrappers: the message each sends and that a chosen control
 * reaches `on("media-command", …)` with its seek position.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { MediaCommandEvent } from "./now-playing.js";

import { on } from "./events.js";
import * as nowPlaying from "./now-playing.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("nowPlaying", () => {
	test("set sends the item as given", async () => {
		let native = stubNative({ "nowPlaying.set": {} });
		STUB.native = native;
		let item = { title: "Meeting notes", artist: "Notes", duration: 90, elapsed: 12, rate: 1 };
		let result = await nowPlaying.set(item);

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([{ module: "nowPlaying", method: "set", args: item }]);
	});

	test("clear and enableCommands send their arguments", async () => {
		let native = stubNative({ "nowPlaying.clear": {}, "nowPlaying.enableCommands": {} });
		STUB.native = native;
		await nowPlaying.enableCommands(["toggle", "seek"]);
		await nowPlaying.clear();

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["enableCommands", { commands: ["toggle", "seek"] }],
			["clear", {}],
		]);
	});

	test("an unknown command fails with invalid", async () => {
		STUB.native = stubNative({ "nowPlaying.enableCommands": { error: { code: "invalid" } } });
		let result = await nowPlaying.enableCommands(["play"]);

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("chosen controls reach the media-command listeners", async () => {
		let seen: MediaCommandEvent[] = [];
		let stop = on("media-command", (detail) => seen.push(detail));
		sendEvent("media-command", { command: "toggle" });
		sendEvent("media-command", { command: "seek", position: 42.5 });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([{ command: "toggle" }, { command: "seek", position: 42.5 }]);
	});
});
