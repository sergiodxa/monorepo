/**
 * The words of the companions: what each one says over their head, the news of them on a trip, and why
 * somebody of the notice board cannot be hired.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Offer } from "~/app/services/game/companions/hiring";
import type { Voice } from "~/app/services/game/companions/voice";
import type { GameEvent, PersonId, Progress } from "~/app/services/game/types";

import { PAY, PLACES } from "~/app/services/game/companions/balance";

/** What decides the words of somebody who speaks on the map: a companion, or a neighbor on their way. */
export interface Spoken extends Pick<Voice, "moment" | "turn" | "trust" | "style"> {
	who: PersonId;
}

/** The share of the crystals each companion keeps, as a whole number out of a hundred. */
export const SHARE = Math.round(PAY.share * 100);

/** What somebody says on the map at a moment, or null to say nothing. */
export function spokenLine(t: I18n["t"], { moment }: Spoken): string | null {
	return t(`company.lines.${moment}`);
}

/** The words over somebody's head with their name, or null while nobody says anything. */
export function spokenNow(
	t: I18n["t"],
	spoken: Spoken | null,
): { who: PersonId; name: string; text: string } | null {
	let text = spoken === null ? null : spokenLine(t, spoken);
	if (spoken === null || text === null) return null;
	return { who: spoken.who, name: t(`people.${spoken.who}.name`), text };
}

/** Why somebody on the board cannot be hired right now, or null when they can. */
export function refusalText(
	t: I18n["t"],
	{ price, refusal }: Pick<Offer, "price" | "refusal">,
	{ coins, company }: Pick<Progress, "coins" | "company">,
): string | null {
	if (refusal === null) return null;
	if (refusal === "coins") return t("company.refusals.coins", { missing: price - coins });
	let isMost = company.hired.length >= PLACES.companions;
	return t(isMost ? "company.refusals.both" : "company.refusals.full");
}

/** The news of the companions among some events, each a sentence, and those of trust after the rest. */
export function companyNews(t: I18n["t"], events: ReadonlyArray<GameEvent>): string[] {
	let hasFallen = events.some(({ parting }) => parting === "fell");
	let partings: string[] = [];
	let trust: string[] = [];
	for (let { kind, parting, who } of events) {
		if (who === undefined) continue;
		let name = t(`people.${who}.name`);
		if (kind === "knelt" || kind === "helped-up")
			partings.push(t(`company.notices.${kind}`, { name }));
		if (kind === "trust-grew") trust.push(t("company.notices.trust", { name }));
		if (kind === "companion-left" && parting !== undefined && parting !== "fell")
			partings.push(t(`company.notices.${parting}`, { name }));
	}
	return hasFallen ? trust : [...partings, ...trust];
}
