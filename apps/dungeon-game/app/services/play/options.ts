/**
 * The player's options, kept apart from the playthrough so starting over never changes them. What the
 * browser kept may have been edited or written by another version, so it is validated on the way in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess, wrap } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { max, min } from "remix/data-schema/checks";

import type { Language } from "./language";
import type { Lesson } from "./lessons";

import { LANGUAGES } from "./language";
import { LESSONS } from "./lessons";

/** Where the browser keeps the options. */
export const OPTIONS_KEY = "dungeon-game:options";

/** The loudest volume; zero is silence. */
export const LOUDEST = 10;

/**
 * The volume is the only way to silence the game, so one press too many never does it unnoticed. An
 * on and off switch kept by an earlier version is left behind when the options are read.
 */
const OPTIONS = s.object({
	volume: s.number().pipe(min(0), max(LOUDEST)),
});

/** Read apart from the volume, so a damaged one of the two never costs the player the other. */
const CHOSEN = s.object({ language: s.enum_(LANGUAGES) });

/** Read apart too; the name of a lesson this version does not have costs only the list. */
const TAUGHT = s.object({ learned: s.array(s.enum_(LESSONS)) });

/** What the player can set, and what the game remembers about them. */
export interface Options {
	volume: number;
	/** The language the player picked; until then the game follows the browser's. */
	language?: Language;
	/** The controls already taught; missing in a browser from before the game taught them. */
	learned?: ReadonlyArray<Lesson>;
}

/** The options of a first visit. */
export const DEFAULT_OPTIONS: Options = { volume: 8 };

/** Reads the options the browser kept, with the first visit's for each one missing or damaged. */
export async function readOptions(stored: string | null): Promise<Options> {
	if (stored === null) return DEFAULT_OPTIONS;
	let parsed = wrap(() => JSON.parse(stored) as Record<string, unknown>);
	if (isFailure(parsed)) return DEFAULT_OPTIONS;
	let [read, chosen, taught] = await Promise.all([
		validate(parsed.data, OPTIONS),
		validate(parsed.data, CHOSEN),
		validate(parsed.data, TAUGHT),
	]);
	let { volume } = isSuccess(read) ? read.data : DEFAULT_OPTIONS;
	return {
		volume,
		...(isSuccess(chosen) && { language: chosen.data.language }),
		...(isSuccess(taught) && { learned: taught.data.learned }),
	};
}

/** The options after a change of one of their controls; a control of something else changes nothing. */
export function pickOption(
	options: Options,
	field: Pick<HTMLInputElement, "name" | "value">,
): Options {
	if (field.name === "language") {
		let language = LANGUAGES.find((one) => one === field.value);
		return language === undefined ? options : { ...options, language };
	}
	if (field.name !== "volume") return options;
	return { ...options, volume: Math.min(LOUDEST, Math.max(0, Number(field.value) || 0)) };
}
