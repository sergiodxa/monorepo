/**
 * The story of each adventurer of the Guild, a chapter at a time: each one opens by the deepest floor
 * reached and the days passed, is told line by line with the button, and counts as heard once its last
 * line was. Whoever walks away in the middle hears it from the beginning another day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Progress } from "../types";

import { STORIES } from "../balance";

import type { GuildmateId } from "./cast";

/** A chapter of a story, which the texts name by its place in it. */
export interface Chapter {
	/** The deepest floor the character has to have reached. */
	from: number;
	/** The day of the playthrough it opens on. */
	after: number;
	/** How many lines it has. */
	lines: 2 | 3;
}

/** What the character has heard from one adventurer. */
export interface HeardStory {
	who: GuildmateId;
	/** How many chapters, from the first. */
	chapters: number;
	/** The day of the last one. */
	day: number;
}

/** What the character has lived with the adventurers of the Guild. */
export interface GuildmatesProgress {
	stories: HeardStory[];
}

/** The chapters of each story, in the order they are told. */
export const CHAPTERS: Readonly<Record<GuildmateId, ReadonlyArray<Chapter>>> = {
	"adventurer-1": [
		{ from: 4, after: 3, lines: 2 },
		{ from: 8, after: 6, lines: 3 },
		{ from: 16, after: 14, lines: 2 },
		{ from: 30, after: 24, lines: 3 },
	],
	"adventurer-2": [
		{ from: 8, after: 5, lines: 2 },
		{ from: 18, after: 12, lines: 2 },
		{ from: 33, after: 22, lines: 2 },
		{ from: 50, after: 32, lines: 2 },
	],
	"adventurer-3": [
		{ from: 6, after: 4, lines: 2 },
		{ from: 12, after: 9, lines: 2 },
		{ from: 22, after: 16, lines: 2 },
		{ from: 35, after: 24, lines: 2 },
	],
	"adventurer-4": [
		{ from: 3, after: 2, lines: 2 },
		{ from: 10, after: 7, lines: 2 },
		{ from: 20, after: 15, lines: 2 },
		{ from: 40, after: 28, lines: 3 },
	],
	"adventurer-5": [
		{ from: 5, after: 3, lines: 2 },
		{ from: 10, after: 6, lines: 2 },
		{ from: 18, after: 14, lines: 2 },
		{ from: 32, after: 24, lines: 2 },
	],
	"adventurer-6": [
		{ from: 4, after: 3, lines: 2 },
		{ from: 17, after: 10, lines: 2 },
		{ from: 36, after: 22, lines: 2 },
		{ from: 63, after: 36, lines: 3 },
	],
	"adventurer-7": [
		{ from: 6, after: 4, lines: 2 },
		{ from: 10, after: 7, lines: 2 },
		{ from: 22, after: 16, lines: 2 },
		{ from: 34, after: 25, lines: 2 },
	],
	"adventurer-8": [
		{ from: 7, after: 5, lines: 2 },
		{ from: 16, after: 11, lines: 2 },
		{ from: 28, after: 20, lines: 2 },
		{ from: 42, after: 29, lines: 3 },
	],
	"adventurer-9": [
		{ from: 4, after: 3, lines: 2 },
		{ from: 9, after: 6, lines: 2 },
		{ from: 24, after: 17, lines: 2 },
		{ from: 36, after: 26, lines: 2 },
	],
	"adventurer-10": [
		{ from: 5, after: 4, lines: 2 },
		{ from: 26, after: 13, lines: 2 },
		{ from: 38, after: 23, lines: 2 },
		{ from: 55, after: 33, lines: 3 },
	],
};

/** What a new playthrough has lived with them: nothing yet. */
export function newGuildmates(): GuildmatesProgress {
	return { stories: [] };
}

/** How many chapters of somebody's story the character has heard. */
export function chaptersHeard({ stories }: GuildmatesProgress, who: GuildmateId): number {
	return stories.find((one) => one.who === who)?.chapters ?? 0;
}

/** The chapter somebody has to tell now, counted from 0, or null for whoever has nothing new today. */
export function nextChapter(
	{ day, deepest, guildmates }: Pick<Progress, "day" | "deepest" | "guildmates">,
	who: GuildmateId,
): number | null {
	let heard = guildmates.stories.find((one) => one.who === who);
	let index = heard?.chapters ?? 0;
	let chapter = CHAPTERS[who][index];
	if (chapter === undefined || deepest < chapter.from || day < chapter.after) return null;
	if (heard !== undefined && day - heard.day < STORIES.rest) return null;
	return index;
}

/** Keeps that a chapter was heard to its end; hearing it again changes nothing. */
export function hearChapter(
	guildmates: GuildmatesProgress,
	who: GuildmateId,
	{ chapter, day }: { chapter: number; day: number },
): GuildmatesProgress {
	if (chapter < chaptersHeard(guildmates, who)) return guildmates;
	let others = guildmates.stories.filter((one) => one.who !== who);
	return { ...guildmates, stories: [...others, { who, chapters: chapter + 1, day }] };
}
