/**
 * What the people of the town tell of the foes below in words: what each says in the street, what stays of
 * it in the bestiary, and what a notice says once a fight finds a rumor right or wrong.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Claim, NeighborId, Telling } from "~/app/services/game/bestiary/state";
import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { GameEvent, PersonId } from "~/app/services/game/types";

import { isNeighbor } from "~/app/services/game/bestiary/hearsay";

import { wordsOf } from "./economy/news";

/** The ways there are to say each thing, one after another from day to day. */
const WAYS = ["first", "second", "third"] as const;

/** The two ways each neighbor begins. */
const OPENERS = ["first", "second"] as const;

/** What somebody says before they tell anything. */
function openerOf(t: I18n["t"], { by, day }: Telling): string {
	if (!isNeighbor(by)) return t(`bestiary.talk.openers.adventurers.${by as GuildmateId}`);
	let way = OPENERS[day % OPENERS.length]!;
	return t(`bestiary.talk.openers.neighbors.${by as NeighborId}.${way}`);
}

/** What somebody says of a kind of foe in the street. Only neighbors speak of what does nothing at all. */
export function tellingText(t: I18n["t"], telling: Telling): string {
	let { by, claim, day, species } = telling;
	let way = WAYS[day % WAYS.length]!;
	let floor = claim.kind === "floor" ? claim.floor : 0;
	let type = claim.kind === "floor" ? "" : t(`bestiary.talk.things.${claim.damage}`);
	let words = { ...wordsOf(t, species), floor, type };
	let said =
		isNeighbor(by) || claim.kind === "immune"
			? t(`bestiary.talk.neighbor.${claim.kind}.${way}`, words)
			: t(`bestiary.talk.adventurer.${claim.kind}.${way}`, words);
	return `${openerOf(t, telling)} ${said}`;
}

/** The name of whoever told something. */
export function tellerName(t: I18n["t"], person: PersonId): string {
	return t(`people.${person}.name`);
}

/** What somebody said, as the end of a sentence. */
export function claimText(t: I18n["t"], claim: Claim): string {
	if (claim.kind === "floor") return t("bestiary.page.claims.floor", { floor: claim.floor });
	let type = t(`bestiary.page.types.${claim.damage}`);
	return t(`bestiary.page.claims.${claim.kind}`, { type });
}

/** What a notice says of the bestiary after an event, or null for any other one. */
export function bestiaryNotice({
	floors,
	kind,
	species: beaten,
	tellings = [],
}: Pick<GameEvent, "floors" | "kind" | "species" | "tellings">): ((t: I18n["t"]) => string) | null {
	if (kind === "bestiary-told") return (t) => t("bestiary.notices.told");
	if (kind === "spots-known" && floors !== undefined && beaten !== undefined) {
		return (t) => t("bestiary.notices.spots", { ...wordsOf(t, beaten), ...floors });
	}
	if (kind !== "rumor-ended") return null;
	return (t) =>
		tellings
			.map(({ by, claim, species, standing }) =>
				t(`bestiary.notices.${standing === "right" ? "right" : "wrong"}`, {
					...wordsOf(t, species),
					name: tellerName(t, by),
					claim: claimText(t, claim),
				}),
			)
			.join(" ");
}
