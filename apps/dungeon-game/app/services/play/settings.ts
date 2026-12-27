/**
 * What the player set and what the game already taught them, kept in the browser apart from any
 * playthrough, and applied to the sounds, the music and every text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { isSuccess, wrap } from "@sdxc/result";

import type { Language } from "./language";
import type { Lesson } from "./lessons";
import type { MusicPlayer } from "./music-player";
import type { Options, Tricks } from "./options";
import type { SoundPlayer } from "./sound-player";

import { Gauge } from "./gauge";
import { chooseLanguage, translatorFor } from "./language";
import { Teacher } from "./lessons";
import { DEFAULT_OPTIONS, isSilenced, OPTIONS_KEY, pickOption, readOptions } from "./options";

/** The settings of one page. */
export class Settings {
	options: Options = DEFAULT_OPTIONS;
	/** The language in use, picked by the player or by the browser. */
	language: Language = "en";
	/** Writes a text in that language. */
	t: I18n["t"] = translatorFor("en");
	teacher = new Teacher();
	/** Measures how well the game runs, or null while nobody asked to see it. */
	gauge: Gauge | null = null;
	#sounds: SoundPlayer;
	#music: MusicPlayer;

	/** Governs the sounds and the music of a page. */
	constructor(sounds: SoundPlayer, music: MusicPlayer) {
		this.#sounds = sounds;
		this.#music = music;
	}

	/** Whether the player turned every sound off. */
	get isSilenced(): boolean {
		return isSilenced(this.options);
	}

	/** Applies the options the browser keeps. */
	async read(): Promise<void> {
		let kept = wrap(() => localStorage.getItem(OPTIONS_KEY));
		this.apply(await readOptions(isSuccess(kept) ? kept.data : null));
		this.teacher = new Teacher(this.options.learned);
	}

	/** Applies the options to the sound and to every text, in the browser's language until one is picked. */
	apply(next: Options): void {
		this.options = next;
		this.gauge = next.gauge === true ? (this.gauge ?? new Gauge()) : null;
		this.#sounds.volume = next.volume;
		this.#music.volume = next.music;
		this.language = next.language ?? chooseLanguage(navigator.languages);
		this.t = translatorFor(this.language);
		document.documentElement.lang = this.language;
	}

	/** Applies and keeps a change of a field, answering whether it was one of the options. */
	change(field: HTMLInputElement): boolean {
		let next = pickOption(this.options, field);
		if (next === this.options) return false;
		this.apply(next);
		this.#keep();
		return true;
	}

	/** The cheats of the look as they are now, or null while nobody found them on this device. */
	get tricks(): Tricks | null {
		return this.options.tricks ?? null;
	}

	/** Opens the cheats on this device for good, answering whether they were still to be found. */
	unlockTricks(): boolean {
		if (this.tricks !== null) return false;
		this.options = { ...this.options, tricks: { heads: false, greens: false } };
		this.#keep();
		return true;
	}

	/** Turns a cheat of the look on, or off when it was on. */
	flipTrick(name: keyof Tricks): void {
		if (this.tricks === null) return;
		this.options = { ...this.options, tricks: { ...this.tricks, [name]: !this.tricks[name] } };
		this.#keep();
	}

	/** Shows the panel of how well the game runs, or hides it, answering whether it shows now. */
	flipGauge(): boolean {
		this.apply({ ...this.options, gauge: this.gauge === null });
		this.#keep();
		return this.gauge !== null;
	}

	/** Starts a teacher that knows some lessons were learned. */
	remember(learned: ReadonlyArray<Lesson>): void {
		this.options = { ...this.options, learned };
		this.teacher = new Teacher(learned);
		this.#keep();
	}

	/** Keeps what the teacher knows now. */
	keepLessons(): void {
		this.options = { ...this.options, learned: this.teacher.learned };
		this.#keep();
	}

	/** Writes the options. A browser that keeps nothing leaves them lasting as long as the page. */
	#keep(): void {
		wrap(() => localStorage.setItem(OPTIONS_KEY, JSON.stringify(this.options)));
	}
}
