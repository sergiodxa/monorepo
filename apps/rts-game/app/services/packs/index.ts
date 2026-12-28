/**
 * The games this app plays. Each one is a pack of plain data over the same engine; one more can be read
 * from a file, and is held to the same checks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { Pack } from "~/app/services/engine/pack";

import { ALWAYS, OPTIONAL } from "~/app/services/engine/extensions";
import { loadPack, PackError } from "~/app/services/engine/pack";
import { lookProblems } from "~/resources/art/look";

import { FUTURE } from "./future";
import { MEDIEVAL } from "./medieval";

/** The packs that come with the app, as data. */
export const SOURCES = [MEDIEVAL, FUTURE];

/** Checks a pack, its drawings included. */
export function readPack(source: unknown): Result<Pack, PackError> {
	let pack = loadPack(source, { always: ALWAYS, optional: OPTIONAL });
	if (isFailure(pack)) return pack;
	let { entities, looks, shots } = pack.data.data;
	let problems = [...lookProblems(looks)];
	for (let [id, entity] of Object.entries(entities)) {
		let { shot } =
			((entity as Record<string, unknown>)["attack"] as { shot?: { look: string } } | undefined) ??
			{};
		if (shot !== undefined && !(shot.look in shots)) {
			problems.push(`entities.${id}: attack.shot.look "${shot.look}" is not in shots`);
		}
	}
	return problems.length > 0 ? failure(new PackError(problems)) : success(pack.data);
}

/** Reads a pack from the text of a JSON file. */
export function parsePack(text: string): Result<Pack, PackError> {
	let parsed = wrap(() => JSON.parse(text) as unknown);
	if (isFailure(parsed)) return failure(new PackError(["This file is not JSON."]));
	return readPack(parsed.data);
}
