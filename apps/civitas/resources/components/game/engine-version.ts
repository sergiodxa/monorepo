/**
 * The words the page uses for engine versions: the label a version shows under, the note that a
 * city keeps the rules it was founded with, and what each refusal to start an engine means for
 * the player. The engines catalog decides which engine runs; this only explains it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ArchivedEngine, EngineError } from "~/app/services/engines/catalog";
import type { EngineFailure } from "~/app/services/simulation/protocol";

import { chooseEngine, DEV_ENGINE } from "~/app/services/engines/catalog";

import type { Locale } from "./language";

/** A version as the player reads it; the page's own build is the development build. */
export function engineLabel(locale: Locale, version: string): string {
	return version === DEV_ENGINE ? locale.t("engineVersion.dev") : version;
}

/**
 * The note under a city's engine when a new city would run on another one: the city keeps the
 * rules it was founded with, and newer rules apply to new cities only. Null when they match.
 */
export function engineNote(
	locale: Locale,
	running: string,
	options: { dev: boolean; archive?: ReadonlyArray<ArchivedEngine> },
): string | null {
	let newest = chooseEngine(null, options);
	if (newest.status !== "success" || newest.data.version === running) return null;
	return locale.t("engineVersion.newer", { engine: engineLabel(locale, newest.data.version) });
}

/** Why an engine did not start, said to the player, naming the engine where the code allows. */
export function engineFailureText(locale: Locale, error: EngineError, engine: string): string {
	let name = engineLabel(locale, engine);
	if (error.code === "unknown-engine") return locale.t("engineVersion.unknown", { engine: name });
	if (error.code === "engine-mismatch") return locale.t("engineVersion.mismatch", { engine: name });
	if (error.code === "unsupported-protocol") {
		return locale.t("engineVersion.protocol", { engine: name });
	}
	if (error.code === "worker-failed") return locale.t("engineVersion.failed");
	return locale.t("engineVersion.cancelled");
}

/**
 * What the stopped engine's window offers to load: the last save, the player's own save when
 * the last one stops again on the same error, or nothing when no other save is kept.
 */
export type FailureRetry = "last" | "save" | null;

/**
 * The notice for an engine that stopped: a crash says when and that the last save is safe, since
 * a crashed engine never saves again; a save it could not restore says the city could not start.
 * A crash that repeats after loading the last save says so, and offers the player's own save.
 */
export function failureNotice(
	locale: Locale,
	failure: EngineFailure,
	options: { repeated?: boolean; save?: number | null } = {},
): { title: string; text: string; retry: FailureRetry } {
	let { t } = locale;
	if (failure.code === "invalid-save") {
		return { title: t("start.failed"), text: t("start.invalidSave"), retry: "last" };
	}
	let title = t("start.crashedTitle");
	if (options.repeated === true) {
		let save = options.save ?? null;
		return {
			title,
			text:
				save === null
					? t("start.repeated")
					: t("start.repeatedWithSave", { date: locale.date(save) }),
			retry: save === null ? null : "save",
		};
	}
	return {
		title,
		text:
			failure.time === null
				? t("start.crashedUndated")
				: t("start.crashed", { date: locale.date(failure.time) }),
		retry: "last",
	};
}

/** The stopped engine's details as the player pastes them into a report: engine, time, error. */
export function failureReport(failure: EngineFailure, engine: string): string {
	let when = failure.time === null ? "no world" : `minute ${failure.time}`;
	return `Civitas ${engine} · ${failure.code} · ${when}\n\n${failure.detail}`;
}
