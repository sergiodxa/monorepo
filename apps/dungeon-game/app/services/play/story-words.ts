/**
 * The words of the stories the adventurers of the Guild tell, by the chapter and the line they are at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { Speech } from "~/app/services/game/types";

/** The names of the chapters in the texts. */
const CHAPTER_KEYS = ["chapter-1", "chapter-2", "chapter-3", "chapter-4"] as const;

/** The names of the lines of a chapter in the texts. */
const PART_KEYS = ["first", "second", "third"] as const;

/** What an adventurer tells of their story, or null for anything else they say. */
export function storyText(t: I18n["t"], { person, story }: Speech): string | null {
	if (story === undefined) return null;
	let who = `guildmates.stories.${person as GuildmateId}` as const;
	let chapter = CHAPTER_KEYS[story.chapter]!;
	let part = PART_KEYS[story.part]!;
	return t(`${who}.${chapter}.${part}` as "guildmates.stories.adventurer-1.chapter-2.third");
}
