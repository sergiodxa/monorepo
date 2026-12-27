/**
 * What reaches the character by itself: the news an adventurer tells in the street, the letters that
 * arrive in the morning, and the blessing the statue offers after a prayer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { isSuccess } from "@sdxc/result";

import type { AdventurerId, BlessingId, Letter } from "~/app/services/game/economy/state";
import type { GameEvent, Speech } from "~/app/services/game/types";

import { hear, newsFrom, readLetter } from "~/app/services/game/economy/adventurers";
import { blessingsToday, takeBlessing } from "~/app/services/game/economy/home";
import { ADVENTURERS } from "~/app/services/game/economy/state";
import { returnKnownBy } from "~/app/services/game/foes/fury";
import { awayToday, calendarOf } from "~/app/services/game/guildmates/whereabouts";
import { trophyHintedBy } from "~/app/services/game/trophies";

import type { Play } from "../play";

import { gossipText, rivalKnownBy } from "../rivals";

import { carry } from "./dealing";
import { bossText, letterText, newsText, returnedText, trophyText } from "./news";

/** The last of the lines somebody has, in whose place an adventurer repeats what still goes on. */
const LAST_LINE = 2;

/** The line in whose place an adventurer tells of a boss that is back. */
const BOSS_LINE = 1;

/** The line in whose place somebody tells of a rival. */
const RIVAL_LINE = 0;

/** Days from one with hints of the bosses' trophies to the next. */
const HINT_EVERY = 2;

/** The news of one page. */
export class Tidings {
	/** The screen waiting to open by itself. */
	calls: "letters" | "blessing" | null = null;
	/** What an adventurer is telling, with the line it takes the place of. */
	#told: { person: string; line: number; tell: (t: I18n["t"]) => string } | null = null;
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
		return told.tell(this.#play.t);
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

	/**
	 * Lets somebody talk of a rival, and an adventurer tell the first news the character has not heard, or repeat the rest now and then.
	 * Between them they say how a boss that is back will fight, and which blow it leaves its trophy for.
	 */
	#listen(): void {
		let { engine } = this.#play;
		let { progress, seed, speech } = engine;
		this.#told = null;
		let adventurer = ADVENTURERS.find((id): id is AdventurerId => id === speech?.person);
		if (speech === null || speech.returned !== undefined) return;
		if ((speech.story ?? speech.word ?? speech.request) !== undefined) return;
		let { line, person } = speech;
		let patron = progress;
		let away = awayToday(calendarOf(seed, progress));
		let [stirring] = adventurer === undefined ? [] : newsFrom(patron.economy, adventurer, away);
		let rival = line === RIVAL_LINE ? rivalKnownBy(person, patron) : null;
		if (rival !== null && stirring?.isKnown !== false) {
			this.#told = { person, line, tell: (t) => gossipText(t, person, rival) };
			return;
		}
		if (adventurer === undefined) return;
		let boss = line === BOSS_LINE ? returnKnownBy(adventurer, seed, patron, away) : null;
		if (boss !== null && stirring?.isKnown !== false) {
			this.#told = { person, line, tell: (t) => bossText(t, boss) };
			return;
		}
		let hinted =
			line === LAST_LINE && progress.day % HINT_EVERY === 0 && stirring?.isKnown !== false
				? trophyHintedBy(adventurer, seed, progress, away)
				: null;
		if (hinted !== null) {
			this.#told = { person, line, tell: (t) => trophyText(t, hinted) };
			return;
		}
		if (stirring === undefined || (stirring.isKnown && line !== LAST_LINE)) return;
		this.#told = { person, line, tell: (t) => newsText(t, stirring) };
		patron.economy = hear(patron.economy, stirring.id);
	}
}
