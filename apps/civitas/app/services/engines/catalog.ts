/**
 * The engines a page can run and how a save picks one. Every archived engine stays served at its
 * own immutable path, and a save names the engine that wrote it, so a game always runs on the
 * rules it started with; only new games take the newest engine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";
import * as s from "remix/data-schema";

import type { SavedWorldState } from "~/app/services/simulation/types";

import ARCHIVE from "~/config/engines.json";

/** An engine frozen by `sdxc run engine freeze`, oldest first in the archive. */
export interface ArchivedEngine {
	version: string;
	protocol: number;
	/** SHA-256 of the canonical runs' final states, which changes when results do. */
	fingerprint: string;
	features: string[];
	/** The served path of its worker bundle, which never changes once written. */
	worker: string;
	/** The UTC day it was frozen, as `YYYY-MM-DD`. */
	frozen: string;
}

/** Every archived engine, oldest first. */
export const ARCHIVED_ENGINES: ReadonlyArray<ArchivedEngine> = ARCHIVE.engines;

/** The version a build of the working tree reports, and that saves from before any archive name. */
export const DEV_ENGINE = "dev";

/** What a page stores and exports: a world's state and the engine that wrote it. */
export interface SaveFile {
	format: 1;
	engine: string;
	state: SavedWorldState;
}

/** Why a page could not start a game's engine. */
export type EngineErrorCode =
	| "unknown-engine"
	| "engine-mismatch"
	| "unsupported-protocol"
	| "worker-failed"
	| "cancelled";

/** A refusal to start an engine, with a code the page can explain. */
export class EngineError extends Error {
	code: EngineErrorCode;

	constructor(code: EngineErrorCode, message: string) {
		super(message);
		this.code = code;
	}
}

/** The engine a game runs on: an archived bundle's path, or null for the page's own build. */
export interface EngineChoice {
	version: string;
	worker: string | null;
}

/** A saved file's envelope; the state inside keeps every field for the engine to migrate. */
const SAVE_FILE = s.object({
	format: s.literal(1),
	engine: s.string(),
	state: s.object({ version: s.number() }, { unknownKeys: "passthrough" }),
});

/** A state saved before saves carried their engine. */
const BARE_STATE = s.object({ version: s.number() }, { unknownKeys: "passthrough" });

/** Wraps a state an engine saved in a save file naming that engine. */
export function saveFile(engine: string, state: SavedWorldState): SaveFile {
	return { format: 1, engine, state };
}

/**
 * A stored or imported save as a save file, or null when it is neither a save file nor a world
 * state. A bare state predates saves naming their engine, so it runs on the page's own build.
 */
export function readSaveFile(value: unknown): SaveFile | null {
	let file = s.parseSafe(SAVE_FILE, value);
	if (file.success) return file.value as SaveFile;
	let bare = s.parseSafe(BARE_STATE, value);
	if (bare.success) return saveFile(DEV_ENGINE, bare.value as SavedWorldState);
	return null;
}

/**
 * The engine a game runs on. A save runs on the engine it names, and a new game on the newest
 * archived engine; during development, and before any engine is archived, new games and saves
 * naming `dev` run on the page's own build.
 */
export function chooseEngine(
	save: Pick<SaveFile, "engine"> | null,
	options: { dev: boolean; archive?: ReadonlyArray<ArchivedEngine> },
): Result<EngineChoice, EngineError> {
	let archive = options.archive ?? ARCHIVED_ENGINES;
	let own = { version: DEV_ENGINE, worker: null };
	if (save === null) {
		let newest = archive.at(-1);
		if (options.dev || newest === undefined) return success(own);
		return success({ version: newest.version, worker: newest.worker });
	}
	if (save.engine === DEV_ENGINE) return success(own);
	let named = archive.find((engine) => engine.version === save.engine);
	if (named === undefined) {
		return failure(
			new EngineError(
				"unknown-engine",
				`This save needs engine ${save.engine}, which is not served`,
			),
		);
	}
	return success({ version: named.version, worker: named.worker });
}
