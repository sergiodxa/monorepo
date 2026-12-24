/**
 * The words and the sounds of the character's growth: what just happened in a trip, and what the
 * mission of the god still needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { AdventurerId } from "~/app/services/game/economy/state";
import type { GrowthNews } from "~/app/services/game/growth/types";
import type { Progress, Speech } from "~/app/services/game/types";

import { missionStatus } from "~/app/services/game/growth/missions";

import type { SoundName } from "./sounds";

/** The words for something that happened, or null for a secret, which only makes itself heard. */
export function newsText(t: I18n["t"], news: GrowthNews): string | null {
	switch (news.kind) {
		case "feat":
			return t(`growth.feat.${news.god}`);
		case "mission-began":
			return t(`growth.mission.${news.god}.began`);
		case "mission-won":
			return t(`growth.mission.${news.god}.won`);
		case "prey-moved":
			return t("growth.mission.neith.moved", { left: news.left });
		case "mission-lost":
			return lossText(t, news);
		case "stirred":
			return null;
	}
}

/** Why the mission was lost. Each god only has words for the ways their own mission can be lost. */
function lossText(
	t: I18n["t"],
	{ god, reason }: Extract<GrowthNews, { kind: "mission-lost" }>,
): string {
	if (god === "neith") {
		let known = reason === "escaped" || reason === "left" ? reason : ("fallen" as const);
		return t(`growth.mission.neith.lost.${known}`);
	}
	if (god === "kagutsuchi") {
		return t(`growth.mission.kagutsuchi.lost.${reason === "escaped" ? "fled" : reason}`);
	}
	let known = reason === "fallen" || reason === "left" ? reason : ("fled" as const);
	return t(`growth.mission.tyr.lost.${known}`);
}

/** The sound of each kind of news, with its volume. */
export const NEWS_SOUNDS: Readonly<Record<GrowthNews["kind"], readonly [SoundName, number]>> = {
	feat: ["prayer", 0.5],
	"mission-began": ["noticed", 0.6],
	"mission-won": ["commission", 0.6],
	"mission-lost": ["refuse", 0.5],
	"prey-moved": ["swing", 0.4],
	stirred: ["prayer", 0.35],
};

/** What the mission asks on the floor where it waits, or null on any other. */
export function missionHere(
	t: I18n["t"],
	{ god, growth: { mission } }: Progress,
	floor: number,
): string | null {
	if (god === null || mission.state !== "taken" || mission.floor !== floor) return null;
	return t(`growth.mission.${god}.here`);
}

/** What an adventurer says while they pray in the church, one line and then the other. */
export function prayingText(t: I18n["t"], { line, person }: Speech): string {
	return t(`growth.praying.${person as AdventurerId}.${line % 2 === 0 ? "first" : "second"}`);
}

/** One thing the mission needs, and whether it is done. */
export interface Need {
	text: string;
	isDone: boolean;
}

/** What the mission needs now, in the order to do it. */
export function needsOf(t: I18n["t"], { attributes, god, growth }: Progress): Need[] {
	let { feats, hasScore, needed, state } = missionStatus(growth, attributes, god);
	let { mission } = growth;
	if (god === null) return [{ text: t("growth.needs.godless"), isDone: false }];
	if (state === "won") return [{ text: t("growth.needs.won"), isDone: false }];
	if (mission.state === "taken") {
		return [{ text: t("growth.needs.taken", { floor: mission.floor }), isDone: false }];
	}
	if (hasScore && feats >= needed) return [{ text: t("growth.needs.ready"), isDone: false }];
	let count = { done: feats, count: needed };
	return [
		{ text: t("growth.needs.score"), isDone: hasScore },
		{ text: t(`growth.needs.${god}`, count), isDone: feats >= needed },
	];
}
