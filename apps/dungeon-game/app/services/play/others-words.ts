/**
 * The words about the other adventurers met below: what is heard on arriving at a floor, the notices of each
 * meeting, what a trace says, and what somebody brings up later in the town.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { GameEvent, Speech } from "~/app/services/game/types";
import type { Encounter } from "~/app/services/game/world/encounter";

import { heardOn } from "~/app/services/game/guildmates/others/meeting";
import { walkingHome } from "~/app/services/game/guildmates/others/state";

/** What an adventurer has words of their own for. */
type Words = "note" | "bundle" | "ask" | "home" | "later.note" | "later.fight" | "later.home";

/** What one of them wrote or says about a meeting. */
export function wordsOfOther(t: I18n["t"], who: GuildmateId, words: Words): string {
	return t(`guildmates.below.people.${who}.${words}`);
}

/** What the character notices on arriving at a floor with somebody further in, or null. */
export function heardText(t: I18n["t"], game: Pick<Game, "floor" | "progress">): string | null {
	let heard = heardOn(game);
	return heard === null ? null : t(`guildmates.below.notices.${heard}`);
}

/** What somebody says of how the character and they met below, in place of their line, or null. */
export function laterText(t: I18n["t"], { later, person }: Speech): string | null {
	if (later === undefined) return null;
	return wordsOfOther(t, person as GuildmateId, `later.${later}`);
}

/** The words for something that happened with one of them, or null for any other event. */
export function othersNotice(
	{ progress }: Pick<Game, "progress">,
	{ coins = 0, kind, parting, who }: GameEvent,
): ((t: I18n["t"]) => string) | null {
	if (who === undefined) return null;
	let say = (notice: "met" | "walking" | "home" | "carried" | "fell") => (t: I18n["t"]) =>
		t(`guildmates.below.notices.${notice}`, { name: t(`people.${who}.name`), coins });
	switch (kind) {
		case "other-met":
			return say("met");
		case "other-home":
			return say("home");
		case "other-carried":
			return say(parting === "fell" ? "fell" : "carried");
		case "companion-joined":
			return walkingHome(progress)?.who === who ? say("walking") : null;
		default:
			return null;
	}
}

/** What was left on a floor, as the character reads it: what it is, and what they make of it. */
export function traceText(
	t: I18n["t"],
	{ isKnown, trace, who }: Extract<Encounter, { kind: "trace" }>,
): { from: string; text: string; note?: string } {
	let name = t(`people.${who}.name`);
	switch (trace) {
		case "note":
			return { from: t("guildmates.below.trace.note"), text: wordsOfOther(t, who, "note") };
		case "fire": {
			let from = t("guildmates.below.trace.coldFire");
			let text = t("guildmates.below.trace.fire");
			return isKnown
				? { from, text, note: t("guildmates.below.trace.whose", { name }) }
				: { from, text };
		}
		case "bundle":
			return {
				from: t("guildmates.below.trace.left"),
				text: isKnown ? wordsOfOther(t, who, "bundle") : t("guildmates.below.trace.bundle"),
				...(isKnown ? { note: t("guildmates.below.trace.leave") } : {}),
			};
	}
}
