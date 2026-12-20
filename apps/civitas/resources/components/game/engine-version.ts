/**
 * The words the page uses for engine versions: the label a version shows under, the note that a
 * city keeps the rules it was founded with, and what each refusal to start an engine means for
 * the player. The engines catalog decides which engine runs; this only explains it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ArchivedEngine, EngineError } from "~/app/services/engines/catalog";

import { chooseEngine, DEV_ENGINE } from "~/app/services/engines/catalog";

/** A version as the player reads it; the page's own build is the development build. */
export function engineLabel(version: string): string {
	return version === DEV_ENGINE ? "Development build" : version;
}

/**
 * The note under a city's engine when a new city would run on another one: the city keeps the
 * rules it was founded with, and newer rules apply to new cities only. Null when they match.
 */
export function engineNote(
	running: string,
	options: { dev: boolean; archive?: ReadonlyArray<ArchivedEngine> },
): string | null {
	let newest = chooseEngine(null, options);
	if (newest.status !== "success" || newest.data.version === running) return null;
	return `New cities use ${engineLabel(newest.data.version)}. This city keeps the rules it was founded with; newer rules apply to new cities only.`;
}

/** Why an engine did not start, said to the player, naming the engine where the code allows. */
export function engineFailureText(error: EngineError, engine: string): string {
	if (error.code === "unknown-engine") {
		return `This save needs engine ${engineLabel(engine)}, which isn't available here. Found a new city to keep playing.`;
	}
	if (error.code === "engine-mismatch") {
		return `The engine that loaded is not ${engineLabel(engine)}, so the city did not start.`;
	}
	if (error.code === "unsupported-protocol") {
		return `Engine ${engineLabel(engine)} speaks a protocol this page no longer reads.`;
	}
	if (error.code === "worker-failed")
		return "The engine failed to load. Reload the page to try again.";
	return "Starting the engine was cancelled.";
}
