/**
 * What reaches the character by itself: the news an adventurer tells in the street, the letters that
 * arrive in the morning, and the blessing the statue offers after a prayer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";

import type { AdventurerId, BlessingId, Letter, Stirring } from "~/app/services/game/economy/state";
import type { GameEvent, Speech } from "~/app/services/game/types";

import { hear, newsFrom, readLetter } from "~/app/services/game/economy/adventurers";
import { blessingsToday, takeBlessing } from "~/app/services/game/economy/home";
import { ADVENTURERS } from "~/app/services/game/economy/state";

import type { Play } from "../play";

import { carry } from "./dealing";
import { letterText, newsText, returnedText } from "./news";

/** The last of the lines somebody has, in whose place an adventurer repeats what still goes on. */
const LAST_LINE = 2;

/** The news of one page. */
export class Tidings {
	/** The screen waiting to open by itself. */
	calls: "letters" | "blessing" | null = null;
	/** What an adventurer is telling, with the line it takes the place of. */
	#told: { person: string; line: number; stirring: Stirring } | null = null;
	#play: Play;

	/** Brings news to the character of a page. */
	constructor(play: Play) {
		this.#play = play;
	}

	/** The letters kept at home, the newest first. */
	get letters(): ReadonlyArray<Letter> {
		return this.#play.engine.progress.economy.letters;
	}

	/** The blessings the statue offers today. */
	get blessings(): BlessingId[] {
		let { progress, seed } = this.#play.engine;
		return blessingsToday(seed, progress);
	}

	/** What a letter says. */
	textOf(letter: Letter): string {
		return letterText(this.#play.t, letter);
	}

	/** What somebody says instead of their own line, or null when they bring nothing back and have no news. */
	lineFor({ line, person, returned }: Speech): string | null {
		let friend = ADVENTURERS.find((id) => id === person);
		if (returned !== undefined && friend !== undefined) {
			return returnedText(this.#play.t, friend, returned);
		}
		let told = this.#told;
		if (told === null || told.person !== person || told.line !== line) return null;
		return newsText(this.#play.t, told.stirring);
	}

	/**
	 * Follows what happened: whoever starts to talk may have news, and a prayer may bring a blessing. New
	 * letters wait at home, so one that came on a trip or in the street opens on the way in.
	 */
	react(events: ReadonlyArray<GameEvent>): void {
		let { place, progress } = this.#play.engine;
		let { economy } = progress;
		for (let { kind } of events) {
			if (kind === "talked") this.#listen();
			let isPrayer = kind === "prayed" || kind === "unmoved" || kind === "heard";
			if (isPrayer && economy.blessing === null) this.calls = "blessing";
		}
		let hasMail = place === "home" && economy.letters.some(({ isRead }) => !isRead);
		if (hasMail) this.calls ??= "letters";
	}

	/** Marks every letter as read, once they are put away. */
	putAway(): void {
		let patron = this.#play.engine.progress;
		for (let { id, isRead } of patron.economy.letters) {
			if (!isRead) carry(patron, readLetter(patron, id));
		}
		this.calls = null;
		this.#play.playthrough.save();
	}

	/** Takes a blessing for the next trip. */
	bless(blessing: BlessingId): void {
		let { engine, notices, playthrough, sounds, t } = this.#play;
		let patron = engine.progress;
		let taken = takeBlessing(patron, engine.seed, blessing);
		carry(patron, taken);
		this.calls = null;
		if (!isSuccess(taken)) return;
		sounds.play("accept", 0.5);
		playthrough.save();
		notices.say(() => t("economy.blessings.taken", { name: t(`economy.blessings.${blessing}`) }));
	}

	/** Lets an adventurer tell the first news the character has not heard, or repeat the rest now and then. */
	#listen(): void {
		let { engine } = this.#play;
		let { progress, speech } = engine;
		this.#told = null;
		let adventurer = ADVENTURERS.find((id): id is AdventurerId => id === speech?.person);
		if (speech === null || adventurer === undefined || speech.returned !== undefined) return;
		let patron = progress;
		let [stirring] = newsFrom(patron.economy, adventurer);
		if (stirring === undefined || (stirring.isKnown && speech.line !== LAST_LINE)) return;
		this.#told = { person: speech.person, line: speech.line, stirring };
		patron.economy = hear(patron.economy, stirring.id);
	}
}
