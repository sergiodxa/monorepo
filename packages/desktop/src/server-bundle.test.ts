/**
 * The server bundle step against the real bundler: an entry importing Node built-ins
 * bundles, and runs in a context with nothing but web APIs, as WebKit's server view has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";

import { afterAll, describe, expect, test } from "vitest";

import { serverBundleStep, serverEntrySource } from "./server-bundle.js";

/** An app entry that reaches for the built-ins npm packages import most. */
const ENTRY = `
import assert from "assert";
import { EventEmitter } from "events";
import path from "path";
import qs from "querystring";
import { StringDecoder } from "string_decoder";
import { Readable } from "stream";
import { parse } from "url";
import { format } from "util";

let emitter = new EventEmitter();
let heard = 0;
emitter.on("ping", () => (heard += 1));
emitter.emit("ping");
assert.equal(heard, 1);
globalThis.result = new Promise((resolve) => {
	let chunks = [];
	let stream = Readable.from(["a", "b"]);
	stream.on("data", (chunk) => chunks.push(String(chunk)));
	stream.on("end", () => setImmediate(() => resolve({
		chunks,
		hex: Buffer.from("hi").toString("hex"),
		euro: new StringDecoder("utf8").write(Buffer.from([0xe2, 0x82, 0xac])),
		formatted: format("%s=%d", "a", 1),
		joined: path.posix.join("a", "..", "b"),
		query: qs.stringify({ a: 1, b: "x y" }),
		pathname: parse("https://example.com/a?b=1").pathname,
		platform: process.platform,
		ticked: typeof process.nextTick,
	})));
});
`;

/** The scratch folder the test writes into. */
const SCRATCH: { folder?: string } = {};

afterAll(async () => {
	if (SCRATCH.folder !== undefined) await rm(SCRATCH.folder, { recursive: true, force: true });
});

describe("server bundle", () => {
	test("bundles Node built-ins that run with web APIs alone", async () => {
		let folder = await mkdtemp(join(tmpdir(), "sdxc-desktop-bundle-test-"));
		SCRATCH.folder = folder;
		await writeFile(join(folder, "app.ts"), ENTRY);
		await writeFile(join(folder, "entry.ts"), serverEntrySource(join(folder, "app.ts")));
		let [command, ...args] = serverBundleStep(join(folder, "entry.ts"), join(folder, "out"), {
			asyncContext: false,
		});
		let built = spawnSync(command ?? "bun", args, { encoding: "utf8" });
		expect(built.status, built.stderr).toBe(0);

		let code = await readFile(join(folder, "out", "server.js"), "utf8");
		let context = createContext({
			queueMicrotask,
			setTimeout,
			clearTimeout,
			TextEncoder,
			TextDecoder,
			URL,
			URLSearchParams,
			atob,
			btoa,
		});
		runInContext(code, context);

		expect(await context.result).toEqual({
			chunks: ["a", "b"],
			hex: "6869",
			euro: "€",
			formatted: "a=1",
			joined: "b",
			query: "a=1&b=x%20y",
			pathname: "/a",
			platform: "darwin",
			ticked: "function",
		});
	}, 30_000);
});
