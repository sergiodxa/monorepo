/**
 * What the town says of itself in words: the inn, the feast, the things somebody collects, how a fight
 * was won and how the character fell, for what people say, the notices and the journal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { KeepsakeHunt, KeepsakeId } from "~/app/services/game/neighborhood/state";
import type { GameEvent, Speech } from "~/app/services/game/types";

import { innStage } from "~/app/services/game/inn";
import { KEEPSAKES } from "~/app/services/game/neighborhood/balance";
import { COLLECTORS } from "~/app/services/game/neighborhood/keepsakes";
import { placeIn, placeState } from "~/app/services/game/neighborhood/places";

/** The name of whoever collects a set. */
export function collectorName(t: I18n["t"], set: KeepsakeId): string {
	return t(`people.${COLLECTORS[set]}.name`);
}

/** What somebody says of the town in place of their own line, or null when it is not about it. */
export function sayingText(t: I18n["t"], { town }: Speech): string | null {
	switch (town?.kind) {
		case "feast":
			return town.brings === null
				? t(`neighborhood.feast.own.${town.neighbor}`)
				: t(`neighborhood.feast.brings.${town.brings}`);
		case "inn":
			return t(`neighborhood.inn.news.${town.stage}`);
		case "keepsake":
			return t(`neighborhood.keepsakes.${town.set}.${town.says}`);
		case "remark":
			return t(`neighborhood.remarks.${town.neighbor}.${town.manner}`, { floor: town.floor });
		case "fall":
			return t(`neighborhood.falls.${town.word}`, { floor: town.floor });
		default:
			return null;
	}
}

/** What is left to do for a set, in one line. */
export function huntText(t: I18n["t"], { next, set }: KeepsakeHunt): string {
	if (next === null) return t("requests.due", { from: collectorName(t, set) });
	return t(`neighborhood.keepsakes.${set}.goal`, { floor: next.floor });
}

/** The words for one more of a set. */
function foundText(t: I18n["t"], { found, next, set }: KeepsakeHunt): string {
	if (next === null) {
		return t(`neighborhood.keepsakes.${set}.last`, { from: collectorName(t, set) });
	}
	let { floor } = next;
	return t(`neighborhood.keepsakes.${set}.found`, { count: KEEPSAKES.count, floor, found });
}

/** The words for an event of the town, or null for any other. */
export function neighborhoodNotice(
	{ progress }: Pick<Game, "progress">,
	{ building, coins = 0, keepsakes, kind, opens }: GameEvent,
): ((t: I18n["t"]) => string) | null {
	switch (kind) {
		case "closed": {
			let shop = placeIn(building);
			let state = shop === null ? "none" : placeState(progress, shop);
			if (shop !== null && (state === "ready-soon" || state === "away")) {
				return (t) => t(`neighborhood.places.${shop}.door.${state}`);
			}
			if (building !== "inn") return null;
			let stage = innStage(progress);
			return (t) => t(`neighborhood.inn.door.${stage}`);
		}
		case "feast":
			return (t) => t("neighborhood.feast.notice");
		case "feasted":
			return (t) =>
				coins === 0
					? t("neighborhood.feast.eaten.potion")
					: t("neighborhood.feast.eaten.coins", { coins });
		case "keepsake":
			return keepsakes === undefined ? null : (t) => foundText(t, keepsakes);
		case "keepsakes-whole": {
			let set = progress.neighborhood.whole.at(-1);
			if (set === undefined) return null;
			return (t) =>
				t(`neighborhood.keepsakes.${set}.whole`, { coins, from: collectorName(t, set) });
		}
		case "place-planned":
			return opens === undefined ? null : (t) => t(`neighborhood.places.${opens}.planned`);
		case "place-opened":
			return opens === undefined ? null : (t) => t(`neighborhood.places.${opens}.opened`);
		case "dined":
			return (t) => t("neighborhood.places.kitchen.eaten");
		default:
			return null;
	}
}
