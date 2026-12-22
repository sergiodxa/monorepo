/**
 * Tests for starting a game's engine: which engine a save or a new game takes, the handshake, the
 * refusals a page can explain, and a save naming the engine that wrote it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { WorkerMessage } from "~/app/services/simulation/protocol";

import { serve } from "~/app/services/simulation/handshake";
import { PROTOCOL_VERSION } from "~/app/services/simulation/protocol";

import type { ArchivedEngine } from "./catalog";
import type { EngineWorker } from "./session";

import { ADAPTERS } from "./adapters";
import { ARCHIVED_ENGINES, DEV_ENGINE, readSaveFile, saveFile } from "./catalog";
import { openEngine } from "./session";

/** Two archived engines, as a page several releases in would list them. */
const ARCHIVE: ArchivedEngine[] = [archived("2026.12.1"), archived("2026.12.20")];

/** An archived engine served at its usual path. */
function archived(version: string): ArchivedEngine {
	return {
		version,
		protocol: PROTOCOL_VERSION,
		fingerprint: version,
		features: ["diagnostics", "history"],
		worker: `/engines/${version}/worker.js`,
		frozen: "2026-12-20",
	};
}

/** A message event as a worker delivers it. */
type Listener = (event: { data?: unknown }) => void;

/**
 * A worker running the real engine in this thread, reporting `engine`; messages cross a
 * microtask apart, as they would cross threads.
 */
function fakeWorker(
	engine: string,
): EngineWorker & { started: string | null; terminated: boolean } {
	let listeners: Array<{ type: string; listener: Listener; signal?: AbortSignal }> = [];
	let deliver = (type: string, data?: unknown) =>
		queueMicrotask(() => {
			for (let entry of listeners) {
				if (entry.type === type && !entry.signal?.aborted) entry.listener({ data });
			}
		});
	let scope = { postMessage: (message: unknown) => deliver("message", message), onmessage: null };
	serve(scope as Parameters<typeof serve>[0], engine);
	return {
		started: null,
		terminated: false,
		postMessage(message) {
			queueMicrotask(() =>
				(scope.onmessage as ((event: MessageEvent<unknown>) => void) | null)?.({
					data: message,
				} as MessageEvent<unknown>),
			);
		},
		addEventListener(type, listener, options) {
			listeners.push({ type, listener, signal: options?.signal });
		},
		terminate() {
			this.terminated = true;
		},
	};
}

/** Starts fake workers that report the version their path names, or `dev` for the page's own. */
function starter() {
	let started: Array<string | null> = [];
	return {
		started,
		start: (worker: string | null) => {
			started.push(worker);
			return fakeWorker(worker?.split("/")[2] ?? DEV_ENGINE);
		},
	};
}

describe("openEngine", () => {
	test("a new game while developing runs on the page's own build", async () => {
		let { started, start } = starter();
		let session = await openEngine({ save: null, dev: true, start, archive: ARCHIVE });
		if (isFailure(session)) return expect.fail(session.error.message);

		expect(started).toEqual([null]);
		expect(session.data.engine).toBe(DEV_ENGINE);
		expect(session.data.protocol).toBe(PROTOCOL_VERSION);
		expect([...session.data.features]).toEqual([
			"diagnostics",
			"history",
			"flood-risk",
			"save-bytes",
			"land-value",
		]);
	});

	test("a new game in production takes the newest archived engine", async () => {
		let { started, start } = starter();
		let session = await openEngine({ save: null, dev: false, start, archive: ARCHIVE });
		if (isFailure(session)) return expect.fail(session.error.message);

		expect(started).toEqual(["/engines/2026.12.20/worker.js"]);
		expect(session.data.engine).toBe("2026.12.20");
	});

	test("before any engine is archived, a new game runs on the page's own build", async () => {
		let { started, start } = starter();
		let session = await openEngine({ save: null, dev: false, start, archive: [] });

		expect(isFailure(session)).toBe(false);
		expect(started).toEqual([null]);
	});

	test("a save runs on the engine it names, and saving names that engine again", async () => {
		let { started, start } = starter();
		let first = await openEngine({ save: null, dev: false, start, archive: [ARCHIVE[0]!] });
		if (isFailure(first)) return expect.fail(first.error.message);
		let messages: WorkerMessage[] = [];
		first.data.listen((message) => messages.push(message));
		first.data.send({ type: "init", config: { seed: "engines" } });
		first.data.send({ type: "save", id: 1 });
		await expect.poll(() => messages.some((message) => message.type === "saved")).toBe(true);
		let saved = messages.find((message) => message.type === "saved");
		if (saved?.type !== "saved") return expect.fail("no save");
		let file = first.data.saveFile(saved.state);

		let resumed = await openEngine({ save: file, dev: false, start, archive: ARCHIVE });
		if (isFailure(resumed)) return expect.fail(resumed.error.message);

		expect(file.engine).toBe("2026.12.1");
		expect(started).toEqual(["/engines/2026.12.1/worker.js", "/engines/2026.12.1/worker.js"]);
		expect(resumed.data.engine).toBe("2026.12.1");
	});

	test("a save naming dev runs on the page's own build, even in production", async () => {
		let { started, start } = starter();
		let save = saveFile(DEV_ENGINE, { version: 1 } as never);
		let session = await openEngine({ save, dev: false, start, archive: ARCHIVE });

		expect(isFailure(session)).toBe(false);
		expect(started).toEqual([null]);
	});

	test("refuses a save whose engine is no longer served, starting no worker", async () => {
		let { started, start } = starter();
		let save = saveFile("2025.1.1", { version: 1 } as never);
		let session = await openEngine({ save, dev: false, start, archive: ARCHIVE });

		expect(isFailure(session) && session.error.code).toBe("unknown-engine");
		expect(started).toEqual([]);
	});

	test("refuses a bundle that reports another version than its path", async () => {
		let worker = fakeWorker("2026.12.1");
		let session = await openEngine({
			save: null,
			dev: false,
			start: () => worker,
			archive: ARCHIVE,
		});

		expect(isFailure(session) && session.error.code).toBe("engine-mismatch");
		expect(worker.terminated).toBe(true);
	});

	test("refuses an engine whose protocol the page no longer speaks", async () => {
		let worker = fakeWorker(DEV_ENGINE);
		let post = worker.postMessage.bind(worker);
		let start = () => ({
			...worker,
			postMessage: post,
			addEventListener(
				type: "message" | "error",
				listener: Listener,
				options?: { signal?: AbortSignal },
			) {
				worker.addEventListener(
					type,
					(event) => listener({ data: { ...(event.data as object), protocol: 0 } }),
					options,
				);
			},
			terminate: () => worker.terminate(),
		});
		let session = await openEngine({ save: null, dev: true, start });

		expect(isFailure(session) && session.error.code).toBe("unsupported-protocol");
		expect(worker.terminated).toBe(true);
	});

	test("fails when the worker fails to load, and when the page gives up", async () => {
		let listeners: Listener[] = [];
		let broken: EngineWorker = {
			postMessage: () => queueMicrotask(() => listeners.forEach((listener) => listener({}))),
			addEventListener: (type, listener) => void (type === "error" && listeners.push(listener)),
			terminate: () => {},
		};
		let silent: EngineWorker = { postMessage() {}, addEventListener() {}, terminate() {} };
		let controller = new AbortController();

		let failed = await openEngine({ save: null, dev: true, start: () => broken });
		let pending = openEngine({
			save: null,
			dev: true,
			start: () => silent,
			signal: controller.signal,
		});
		controller.abort();
		let cancelled = await pending;

		expect(isFailure(failed) && failed.error.code).toBe("worker-failed");
		expect(isFailure(cancelled) && cancelled.error.code).toBe("cancelled");
	});
});

describe("readSaveFile", () => {
	test("reads a save file and keeps every field of its state", () => {
		let state = { version: 9, time: 60, accounts: { a: { balance: 1 } } };

		expect(readSaveFile({ format: 1, engine: "2026.12.20", state })).toEqual({
			format: 1,
			engine: "2026.12.20",
			state,
		});
	});

	test("reads a bare state from before saves named their engine as a dev save", () => {
		let state = { version: 8, time: 0 };

		expect(readSaveFile(state)).toEqual({ format: 1, engine: DEV_ENGINE, state });
	});

	test("refuses anything else", () => {
		expect(readSaveFile("save")).toBeNull();
		expect(readSaveFile({ format: 2, engine: "x", state: { version: 1 } })).toBeNull();
		expect(readSaveFile(null)).toBeNull();
	});
});

describe("adapters", () => {
	test("the page speaks every protocol an archived engine speaks", () => {
		for (let engine of ARCHIVED_ENGINES) {
			expect(ADAPTERS.has(engine.protocol), `${engine.version} speaks ${engine.protocol}`).toBe(
				true,
			);
		}
	});
});
