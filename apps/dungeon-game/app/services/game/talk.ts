/**
 * Talking in the streets: each person goes through their lines, some of them tell what happened below to
 * whoever has been deep enough, an adventurer may bring back something lost, and walking away ends it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Telling } from "./bestiary/state";
import type { Game } from "./engine";
import type { Fate } from "./guildmates/lost";
import type { Person, PersonId, Progress, Speech } from "./types";
import type { FragmentId } from "./world/types";

import { returnLost } from "./bags";
import { PEOPLE } from "./balance";
import { tellingOf, toldToday } from "./bestiary/hearsay";
import { directionTo, facingOf } from "./combat";
import { newsFrom } from "./economy/adventurers";
import { ADVENTURERS } from "./economy/state";
import { returnKnownBy } from "./foes/fury";
import { isGuildmate } from "./guildmates/cast";
import { absentNews, fateOf, hearWord, wordFrom } from "./guildmates/lost";
import { hearRemembered, rememberedBy } from "./guildmates/others/meeting";
import { CHAPTERS, hearChapter, nextChapter } from "./guildmates/stories";
import { awayToday, calendarOf } from "./guildmates/whereabouts";
import { scarcityFrom } from "./life/wild";
import { speakOfTown } from "./neighborhood/sayings";
import { speakOfRequest } from "./requests/talking";
import { rivalKnownBy } from "./rivals/rivals";
import { trophyHintedBy } from "./trophies";
import { hear, nextLegend } from "./world/story";

/** Who tells each legend of the one who went before. */
const TELLERS: Readonly<Partial<Record<FragmentId, PersonId>>> = {
	"legend-1": "neighbor-1",
	"legend-2": "neighbor-5",
	"legend-3": "neighbor-4",
};

/** The lines in whose place somebody tells of a rival, of a boss that is back, and of whatever still goes on. */
export const NEWS_LINES = { rival: 0, boss: 1, last: 2 } as const;

/** Days from one with hints of the bosses' trophies to the next. */
export const HINT_EVERY = 2;

/** What each person has said so far, which picks their next line. */
export type Spoken = Map<PersonId, number>;

/** Whether an adventurer has a warning the character has not heard, which goes before their own story. */
function hasNews({ progress, seed }: Game, id: PersonId): boolean {
	let friend = ADVENTURERS.find((one) => one === id);
	if (friend === undefined) return false;
	let away = awayToday(calendarOf(seed, progress));
	let [first] = newsFrom(progress.economy, friend, away);
	return (first ?? scarcityFrom(progress.economy, friend, away))?.isKnown === false;
}

/** Whether a line gives way to news today, which nothing told of the bestiary takes the place of. */
function isForNews({ progress, seed }: Game, id: PersonId, line: number): boolean {
	if (line === NEWS_LINES.rival && rivalKnownBy(id, progress) !== null) return true;
	let friend = ADVENTURERS.find((one) => one === id);
	if (friend === undefined) return false;
	let away = awayToday(calendarOf(seed, progress));
	if (line === NEWS_LINES.boss) return returnKnownBy(friend, seed, progress, away) !== null;
	if (line !== NEWS_LINES.last) return false;
	let isHint = progress.day % HINT_EVERY === 0;
	if (isHint && trophyHintedBy(friend, seed, progress, away) !== null) return true;
	if (scarcityFrom(progress.economy, friend, away) !== null) return true;
	return newsFrom(progress.economy, friend, away).length > 0;
}

/** On which of their turns each person last told of the bestiary, by the day. */
const TOLD_AT = new WeakMap<Game, Map<string, number>>();

/**
 * What somebody tells of a foe in place of their line, or null. It waits for a line without news, for one
 * round at most, and is said again the same day each time their own lines go around.
 */
function tellingFor(game: Game, { id }: Person, times: number): Telling | null {
	let { building, progress, seed } = game;
	if (building === "church" || hasNews(game, id)) return null;
	let told = TOLD_AT.get(game) ?? new Map<string, number>();
	TOLD_AT.set(game, told);
	let key = `${progress.day}/${id}`;
	let last = told.get(key);
	if (last !== undefined && times - last < PEOPLE.lines) return null;
	let isLate = last === undefined && times >= PEOPLE.lines;
	if (!isLate && isForNews(game, id, times % PEOPLE.lines)) return null;
	let telling = toldToday(progress, id) ?? tellingOf(seed, progress, id);
	if (telling === null || telling.standing === "wrong") return null;
	told.set(key, times);
	return telling;
}

/**
 * The chapter somebody begins now, or null. Nobody tells stories in the church, nor before a warning.
 */
function storyOf(game: Game, { id }: Person): NonNullable<Speech["story"]> | null {
	let { building, progress } = game;
	if (!isGuildmate(id) || building === "church") return null;
	if (hasNews(game, id)) return null;
	let telling = nextChapter(progress, id, { fate: fateOf(progress), seed: game.seed });
	return telling === null ? null : { ...telling, part: 0 };
}

/** What an adventurer says about whoever did not come back, before their own story and after a warning. */
function wordOf(game: Game, { id }: Person): Fate | null {
	if (!isGuildmate(id) || game.building === "church" || hasNews(game, id)) return null;
	return wordFrom(game.progress, id);
}

/** Keeps a chapter as heard once its last line is being said. */
function keepStory(
	progress: Progress,
	id: PersonId,
	{ chapter, part }: NonNullable<Speech["story"]>,
): void {
	if (!isGuildmate(id) || part + 1 < CHAPTERS[id][chapter]!.lines) return;
	progress.guildmates = hearChapter(progress.guildmates, id, { chapter, day: progress.day });
}

/**
 * Starts a talk: both look at each other, and the person says a legend, what they
 * bring back, a word about whoever is lost or how they met below, their story, what they know of a foe or their next line.
 */
export function speakTo(game: Game, person: Person, spoken: Spoken): void {
	let { hero, progress } = game;
	person.talking = true;
	person.goal = null;
	person.facing = facingOf(directionTo(person, hero));
	hero.facing = facingOf(directionTo(hero, person));
	let times = spoken.get(person.id) ?? 0;
	let line = times % PEOPLE.lines;
	let legend = nextLegend(progress.world, progress.deepest);
	let friend = ADVENTURERS.find((id) => id === person.id);
	let returned = friend === undefined ? null : returnLost(progress, friend, absentNews(progress));
	let word = wordOf(game, person);
	let later = game.building === "church" ? null : rememberedBy(progress, person.id);
	let story = storyOf(game, person);
	if (legend !== null && TELLERS[legend] === person.id) {
		progress.world = hear(progress.world, legend);
		game.speech = { person: person.id, line, fragment: legend };
	} else if (returned) {
		game.speech = { person: person.id, line, returned };
		game.emit("returned", person, { item: returned.item });
	} else if (word !== null && isGuildmate(person.id)) {
		game.speech = { person: person.id, line, word };
		hearWord(progress, person.id, word);
	} else if (speakOfRequest(game, person)) {
		if (game.speech === null) return;
	} else if (later !== null) {
		game.speech = { person: person.id, line, later };
		hearRemembered(progress, person.id);
	} else if (speakOfTown(game, person)) {
		if (game.speech === null) return;
	} else if (story !== null) {
		game.speech = { person: person.id, line, story };
		keepStory(progress, person.id, story);
	} else {
		let telling = tellingFor(game, person, times);
		if (telling === null) spoken.set(person.id, times + 1);
		game.speech = { person: person.id, line, ...(telling === null ? {} : { telling }) };
		if (telling !== null && !progress.bestiary.told.includes(telling)) {
			progress.bestiary.told.push(telling);
			game.emit("bestiary-told", person);
		}
	}
	game.emit("talked", person);
}

/**
 * Answers the button while somebody talks: whoever is in the middle of a chapter says its next line, and
 * anyone else is done.
 */
export function goOnTalking(game: Game): void {
	let { progress, speech } = game;
	let speaker = game.people.find((person) => person.talking);
	let story = speech?.story;
	if (speech === null || speaker === undefined || story === undefined || !isGuildmate(speaker.id)) {
		return hush(game);
	}
	if (story.part + 1 >= CHAPTERS[speaker.id][story.chapter]!.lines) return hush(game);
	let next = { ...story, part: story.part + 1 };
	game.speech = { ...speech, story: next };
	keepStory(progress, speaker.id, next);
	game.emit("talked", speaker);
}

/** Ends what someone was saying, and lets them go on with their day. */
export function hush(game: Game): void {
	game.speech = null;
	for (let person of game.people) {
		if (person.talking) person.pause = PEOPLE.pause.from;
		person.talking = false;
	}
}

/** Ends the talk once the character has walked away from whoever was speaking. */
export function endFarTalk(game: Game): void {
	let speaker = game.people.find((person) => person.talking);
	if (speaker === undefined) return;
	let distance = Math.hypot(speaker.x - game.hero.x, speaker.y - game.hero.y);
	if (distance > PEOPLE.leave) hush(game);
}
