/**
 * Starts the engine a game runs on and speaks to it through its protocol's adapter. The page calls
 * `openEngine` with the save it resumes and gets back a session that names its engine, so every
 * state it saves records the engine that wrote it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { HelloMessage, ReadyMessage } from "~/app/services/simulation/handshake";
import type { ClientMessage, WorkerMessage } from "~/app/services/simulation/protocol";
import type { SavedWorldState } from "~/app/services/simulation/types";

import type { ArchivedEngine, SaveFile } from "./catalog";

import { adapterFor } from "./adapters";
import { chooseEngine, EngineError, saveFile } from "./catalog";

/** The part of a `Worker` a session uses. */
export interface EngineWorker {
	postMessage(message: unknown): void;
	addEventListener(
		type: "message" | "error",
		listener: (event: { data?: unknown }) => void,
		options?: { signal?: AbortSignal },
	): void;
	terminate(): void;
}

/** What `openEngine` needs from the page. */
export interface OpenEngineOptions {
	/** The save the game resumes, by the engine it names, or null for a new game. */
	save: Pick<SaveFile, "engine"> | null;
	/** True while developing, when new games run on the page's own build. */
	dev: boolean;
	/** Starts the worker at an archived bundle's path, or the page's own build for null. */
	start(worker: string | null): EngineWorker;
	signal?: AbortSignal;
	archive?: ReadonlyArray<ArchivedEngine>;
}

/** A running engine and the page's channel to it. */
export interface EngineSession {
	readonly engine: string;
	readonly protocol: number;
	readonly features: ReadonlySet<string>;
	send(message: ClientMessage): void;
	/** Calls `listener` with every message from the engine until `signal` aborts. */
	listen(listener: (message: WorkerMessage) => void, signal?: AbortSignal): void;
	/** A state this engine saved, wrapped in a save file naming it. */
	saveFile(state: SavedWorldState): SaveFile;
	terminate(): void;
}

/**
 * Starts the engine `save` names, or the one a new game takes, and completes the handshake.
 * Refuses when the save names an engine no longer served, when the bundle reports another
 * version, when the page speaks no adapter for its protocol, or when the worker fails to load.
 */
export async function openEngine(
	options: OpenEngineOptions,
): Promise<Result<EngineSession, EngineError>> {
	let choice = chooseEngine(options.save, options);
	if (isFailure(choice)) return choice;
	let worker = options.start(choice.data.worker);
	let ready = await handshake(worker, options.signal);
	if (isFailure(ready)) {
		worker.terminate();
		return ready;
	}
	let { engine, protocol, features } = ready.data;
	if (engine !== choice.data.version) {
		worker.terminate();
		return failure(
			new EngineError("engine-mismatch", `Expected engine ${choice.data.version}, got ${engine}`),
		);
	}
	let adapter = adapterFor(protocol);
	if (isFailure(adapter)) {
		worker.terminate();
		return adapter;
	}
	let protocolAdapter = adapter.data;
	return success({
		engine,
		protocol,
		features: new Set(features),
		send: (message) => worker.postMessage(protocolAdapter.toWorker(message)),
		listen(listener, signal) {
			worker.addEventListener(
				"message",
				(event) => {
					let message = protocolAdapter.fromWorker(event.data);
					if (message !== null) listener(message);
				},
				{ signal },
			);
		},
		saveFile: (state) => saveFile(engine, state),
		terminate: () => worker.terminate(),
	});
}

/** Says `hello` and waits for the engine's `ready`, a load error or `signal`, whichever is first. */
function handshake(
	worker: EngineWorker,
	signal?: AbortSignal,
): Promise<Result<ReadyMessage, EngineError>> {
	return new Promise((resolve) => {
		let done = new AbortController();
		let settle = (result: Result<ReadyMessage, EngineError>) => {
			done.abort();
			resolve(result);
		};
		if (signal?.aborted) return settle(failure(new EngineError("cancelled", "Cancelled")));
		signal?.addEventListener(
			"abort",
			() => settle(failure(new EngineError("cancelled", "Cancelled"))),
			{ signal: done.signal },
		);
		worker.addEventListener(
			"message",
			(event) => {
				let message = event.data as { type?: unknown } | undefined;
				if (message?.type === "ready") settle(success(message as ReadyMessage));
			},
			{ signal: done.signal },
		);
		worker.addEventListener(
			"error",
			() => settle(failure(new EngineError("worker-failed", "The engine's worker failed to load"))),
			{ signal: done.signal },
		);
		let hello: HelloMessage = { type: "hello" };
		worker.postMessage(hello);
	});
}
