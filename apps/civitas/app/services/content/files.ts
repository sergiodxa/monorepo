/**
 * Content and scenarios from files, for the headless commands: pack files read from disk and
 * loaded beside the core pack, and the scenario a run founds, named by id or by a pack file that
 * holds it. Every command that starts a world resolves its start here, so all of them agree.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Scenario } from "~/app/services/simulation/scenario";
import type { WorldInvalid } from "~/app/services/simulation/start";
import type { SavedWorldState } from "~/app/services/simulation/types";

import { startFromState } from "~/app/services/simulation/start";

import type { ContentSet } from "./load";
import type { ContentPack } from "./schema";

import { CORE_VERSION, coreContent, corePack } from "./core";
import { loadContent } from "./load";
import { PACK_FORMAT, parsePack } from "./schema";

/** The scenario a run founds when it names none. */
export const DEFAULT_SCENARIO = "argentina";

/** Why a run's start cannot be resolved, with the file or id at fault in the message. */
export class StartRefused extends Error {
	readonly code: "unreadable" | "invalid-content" | "unknown-scenario";

	constructor(code: StartRefused["code"], message: string) {
		super(message);
		this.name = "StartRefused";
		this.code = code;
	}
}

/** What a run starts from: the content it plays by and the scenario it founds. */
export interface ScenarioStart {
	content: ContentSet;
	/** The scenario's id in `content`. */
	id: string;
	scenario: Scenario;
}

/** Where a run's content and scenario come from, as the command line names them. */
export interface StartRequest {
	/** Pack files loaded beside the core pack, in order. */
	content?: ReadonlyArray<string>;
	/**
	 * A scenario id in the loaded content, or a path to a pack file holding exactly one scenario,
	 * which loads with the others.
	 * @default "argentina"
	 */
	scenario?: string;
	/** The directory relative file paths resolve against. */
	cwd?: string;
}

/** Reads a JSON pack file and checks it with the pack schema. */
export async function readPackFile(path: string): Promise<Result<ContentPack, StartRefused>> {
	let text = await readFile(path, "utf8").catch(() => null);
	if (text === null) return failure(new StartRefused("unreadable", `Cannot read ${path}`));
	let json = parseJson(text);
	if (json === undefined) return failure(new StartRefused("unreadable", `${path} is not JSON`));
	let pack = await parsePack(json);
	if (isFailure(pack)) {
		return failure(new StartRefused("invalid-content", `${path}: ${pack.error.message}`));
	}
	return success(pack.data);
}

/** The default scenario in the core content: where a run starts when it names nothing. */
export function defaultStart(): ScenarioStart {
	let content = coreContent();
	let scenario = content.scenarios[DEFAULT_SCENARIO];
	if (scenario === undefined) throw new Error(`The core pack lacks ${DEFAULT_SCENARIO}`);
	return { content, id: DEFAULT_SCENARIO, scenario };
}

/**
 * Loads the requested packs with the core pack and picks the scenario. A scenario given as a
 * file is a pack whose one scenario is the start; an id must name a scenario the content holds.
 */
export async function resolveStart(
	request: StartRequest = {},
): Promise<Result<ScenarioStart, StartRefused>> {
	let packs: ContentPack[] = [corePack()];
	for (let path of request.content ?? []) {
		let pack = await readPackFile(resolve(request.cwd ?? ".", path));
		if (isFailure(pack)) return pack;
		packs.push(pack.data);
	}
	let id = request.scenario ?? DEFAULT_SCENARIO;
	if (isPackPath(id)) {
		let pack = await readPackFile(resolve(request.cwd ?? ".", id));
		if (isFailure(pack)) return pack;
		let ids = Object.keys(pack.data.scenarios ?? {});
		if (ids.length !== 1) {
			let message = `${id} holds ${ids.length} scenarios; a scenario file holds exactly one`;
			return failure(new StartRefused("unknown-scenario", message));
		}
		if (!packs.some((loaded) => loaded.id === pack.data.id)) packs.push(pack.data);
		id = ids[0] ?? id;
	}
	let content = loadContent(packs);
	if (isFailure(content)) {
		return failure(new StartRefused("invalid-content", content.error.message));
	}
	let scenario = content.data.scenarios[id];
	if (scenario === undefined) {
		let known = Object.keys(content.data.scenarios).join(", ");
		return failure(new StartRefused("unknown-scenario", `No scenario ${id}; loaded: ${known}`));
	}
	return success({ content: content.data, id, scenario });
}

/**
 * A pack whose one scenario, `<pack>/city`, starts from `state`: the state migrated to the
 * current shape and checked with every invariant, under the default scenario's territories and
 * governments, which the stored start replaces when it founds.
 */
export function capturePack(
	state: SavedWorldState,
	options: { pack: string; name: string },
): Result<ContentPack, WorldInvalid> {
	let started = startFromState(state, { trackChanges: false });
	if (isFailure(started)) return started;
	let { world } = started.data;
	let { aliases: _, ...base } = structuredClone(world.content.scenarios[DEFAULT_SCENARIO]) ?? {};
	let scenario = { ...(base as Scenario), name: options.name, start: started.data.snapshot() };
	return success({
		id: options.pack,
		version: "1.0.0",
		format: PACK_FORMAT,
		name: options.name,
		requires: [{ id: "core", version: `^${CORE_VERSION}` }],
		scenarios: { [`${options.pack}/city`]: scenario },
	});
}

/** Whether a scenario reference names a pack file; ids never end in `.json`. */
function isPackPath(reference: string): boolean {
	return reference.endsWith(".json");
}

/** The parsed JSON, or undefined when the text is not JSON. */
function parseJson(text: string): unknown {
	try {
		return JSON.parse(text) as unknown;
	} catch {
		return undefined;
	}
}
