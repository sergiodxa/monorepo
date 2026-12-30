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

import type { Aids } from "~/app/services/game/engine";

import type { Language } from "./language";
import type { Lesson } from "./lessons";

import { LANGUAGES } from "./language";
import { LESSONS } from "./lessons";

/** Where the browser keeps the options. */
export const OPTIONS_KEY = "dungeon-game:options";

/** The loudest volume; zero is silence. */
export const LOUDEST = 10;

/**
 * The volumes are the only way to silence the game, so one press too many never does it unnoticed. An
 * on and off switch kept by an earlier version is left behind when the options are read.
 */
const OPTIONS = s.object({
	volume: s.number().pipe(min(0), max(LOUDEST)),
});

/** Read apart from the sounds, since a browser from before the game had music keeps no volume for it. */
const MUSIC = s.object({
	music: s.number().pipe(min(0), max(LOUDEST)),
});

/** Read apart from the volume, so a damaged one of the two never costs the player the other. */
const CHOSEN = s.object({ language: s.enum_(LANGUAGES) });

/** Read apart too; the name of a lesson this version does not have costs only the list. */
const TAUGHT = s.object({ learned: s.array(s.enum_(LESSONS)) });

/** Read apart too, since a browser from before the gamepad shook keeps nothing for it. */
const SHAKEN = s.object({ vibration: s.boolean() });

/** Read apart too, since a browser where nobody found the cheats keeps nothing for them. */
const TRICKS = s.object({
	tricks: s.object({
		heads: s.defaulted(s.boolean(), false),
		greens: s.defaulted(s.boolean(), false),
	}),
});

/** Read apart too, since a browser where nobody entered its code keeps nothing for it. */
const GAUGED = s.object({ gauge: s.boolean() });

/** Read apart too, since a browser from before the aids keeps nothing for them. */
const HELPED = s.object({
	aids: s.object({
		warnings: s.defaulted(s.boolean(), false),
		fires: s.defaulted(s.boolean(), false),
	}),
});

/** The colors a player can give to everything that warns of a blow. */
export const WARNING_COLORS = ["usual", "blue", "white"] as const;

/** The color of what warns of a blow. */
export type WarningColor = (typeof WARNING_COLORS)[number];

/** The sizes of what is read while playing. The windows keep theirs, which fills the smallest screens already. */
export const WORD_SIZES = ["usual", "large"] as const;

/** The size of what is read while playing. */
export type WordSize = (typeof WORD_SIZES)[number];

/** Each read apart too, so a color this version does not have never costs the size of the texts. */
const COLORED = s.object({ colors: s.enum_(WARNING_COLORS) });
const SIZED = s.object({ words: s.enum_(WORD_SIZES) });

/** What only changes how the game looks, for whoever found the cheats on this device. */
export interface Tricks {
	/** Giant heads. */
	heads: boolean;
	/** The four greens of the first Game Boy. */
	greens: boolean;
}

/** What the player can set, and what the game remembers about them. */
export interface Options {
	/** How loud the sounds are. */
	volume: number;
	/** How loud the music is, which starts lower so the sounds are heard over it. */
	music: number;
	/** Whether the gamepad shakes; missing until the player says, which is a yes. */
	vibration?: boolean;
	/** The language the player picked; until then the game follows the browser's. */
	language?: Language;
	/** The controls already taught; missing in a browser from before the game taught them. */
	learned?: ReadonlyArray<Lesson>;
	/** The cheats of the look; missing until the sequence of the title opens the cheats here. */
	tricks?: Tricks;
	/** The aids the player has on; missing until they turn one on, which is none. */
	aids?: Aids;
	/** The color of what warns of a blow; missing until the player picks one, which is the usual. */
	colors?: WarningColor;
	/** The size of what is read while playing; missing until they pick one, which is the usual. */
	words?: WordSize;
	/** Whether the panel of how well the game runs shows; missing until its code, which is a no. */
	gauge?: boolean;
}

/** The options of a first visit. */
export const DEFAULT_OPTIONS: Options = { volume: 8, music: 5 };

/**
 * Reads the options the browser kept, with the first visit's for each one missing or damaged. Missing
 * music is never louder than the sounds, so a game the player silenced stays silent.
 */
export async function readOptions(stored: string | null): Promise<Options> {
	if (stored === null) return DEFAULT_OPTIONS;
	let parsed = wrap(() => JSON.parse(stored) as Record<string, unknown>);
	if (isFailure(parsed)) return DEFAULT_OPTIONS;
	let [read, heard, shaken, chosen, taught, tricked, gauged, helped, colored, sized] =
		await Promise.all([
			validate(parsed.data, OPTIONS),
			validate(parsed.data, MUSIC),
			validate(parsed.data, SHAKEN),
			validate(parsed.data, CHOSEN),
			validate(parsed.data, TAUGHT),
			validate(parsed.data, TRICKS),
			validate(parsed.data, GAUGED),
			validate(parsed.data, HELPED),
			validate(parsed.data, COLORED),
			validate(parsed.data, SIZED),
		]);
	let { volume } = isSuccess(read) ? read.data : DEFAULT_OPTIONS;
	return {
		volume,
		music: isSuccess(heard) ? heard.data.music : Math.min(volume, DEFAULT_OPTIONS.music),
		...(isSuccess(shaken) && { vibration: shaken.data.vibration }),
		...(isSuccess(chosen) && { language: chosen.data.language }),
		...(isSuccess(taught) && { learned: taught.data.learned }),
		...(isSuccess(tricked) && { tricks: tricked.data.tricks }),
		...(isSuccess(gauged) && { gauge: gauged.data.gauge }),
		...(isSuccess(helped) && { aids: helped.data.aids }),
		...(isSuccess(colored) && { colors: colored.data.colors }),
		...(isSuccess(sized) && { words: sized.data.words }),
	};
}

/** Whether the player turned every sound off. */
export function isSilenced({ music, volume }: Options): boolean {
	return volume === 0 && music === 0;
}

/** Whether the player wants the gamepad to shake. */
export function wantsVibration({ vibration = true }: Options): boolean {
	return vibration;
}

/** The aids of whoever turned none on. */
const NO_AIDS: Aids = { warnings: false, fires: false };

/** The aids the player has on. */
export function aidsOf({ aids = NO_AIDS }: Options): Aids {
	return aids;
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
	if (field.name === "vibration") return { ...options, vibration: field.value === "on" };
	if (field.name === "colors") {
		let colors = WARNING_COLORS.find((one) => one === field.value);
		return colors === undefined ? options : { ...options, colors };
	}
	if (field.name === "words") {
		let words = WORD_SIZES.find((one) => one === field.value);
		return words === undefined ? options : { ...options, words };
	}
	if (field.name === "warnings" || field.name === "fires")
		return { ...options, aids: { ...aidsOf(options), [field.name]: field.value === "on" } };
	if (field.name !== "volume" && field.name !== "music") return options;
	return { ...options, [field.name]: Math.min(LOUDEST, Math.max(0, Number(field.value) || 0)) };
}
