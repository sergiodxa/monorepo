/**
 * The words of the stories the adventurers of the Guild tell, by the chapter and the line they are at, and
 * of everything said about the one who did not come back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { Speech } from "~/app/services/game/types";

import { LOST } from "~/app/services/game/balance";
import { floorsAsked, fateOf, FRIENDS, trackOn } from "~/app/services/game/guildmates/lost";

/** The names of the chapters in the texts. */
const CHAPTER_KEYS = ["chapter-1", "chapter-2", "chapter-3", "chapter-4"] as const;

/** The names of the lines of a chapter in the texts. */
const PART_KEYS = ["first", "second", "third"] as const;

/** What an adventurer tells of their story, or null for anything else they say. */
export function storyText(t: I18n["t"], { person, story }: Speech): string | null {
	if (story === undefined) return null;
	let chapter = CHAPTER_KEYS[story.chapter]!;
	let part = PART_KEYS[story.part]!;
	let tree = story.isWithout === true ? "without" : "stories";
	let who = `guildmates.${tree}.${person as GuildmateId}`;
	return t(`${who}.${chapter}.${part}` as "guildmates.stories.adventurer-1.chapter-2.third");
}

/** What somebody says about whoever did not come back: a friend knows more, and one who was helped speaks for themselves. */
export function wordText(
	t: I18n["t"],
	{ progress }: Game,
	{ person, word }: Speech,
): string | null {
	let { lost } = progress.guildmates;
	if (word === undefined || lost === null) return null;
	let { floor, who } = lost;
	let said = { floor, name: t(`people.${who}.name`) };
	if (person === who) return t(`guildmates.lost.back.${who}`);
	if (person === FRIENDS[who]) return t(`guildmates.lost.friend.${word}.${who}`, said);
	return t(`guildmates.lost.everyone.${word}.${person as GuildmateId}`, said);
}

/** What the keeper of the Guild greets with while somebody is missing, and some days after; null otherwise. */
export function guildWord(t: I18n["t"], { progress }: Game): string | null {
	let { lost } = progress.guildmates;
	let fate = fateOf(progress);
	if (lost === null || fate === null) return null;
	let name = t(`people.${lost.who}.name`);
	if (lost.end === null)
		return t("guildmates.lost.guild.missing", { name, ...floorsAsked(lost.floor) });
	if (progress.day - lost.ended > LOST.asked) return null;
	return t(`guildmates.lost.guild.${lost.end}`, { name });
}

/** What the character notices on arriving at the floor somebody waits on, or null anywhere else. */
export function trackText(t: I18n["t"], game: Game): string | null {
	let track = trackOn(game);
	return track === null ? null : t(`guildmates.lost.notices.${track}`);
}
