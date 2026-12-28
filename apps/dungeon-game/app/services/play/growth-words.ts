/**
 * The words and the sounds of the character's growth: what just happened in a trip, and what the
 * mission of the god still needs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import type { Game } from "~/app/services/game/engine";
import type { FeatName, GrowthNews, MissionLoss } from "~/app/services/game/growth/types";
import type { GuildmateId } from "~/app/services/game/guildmates/cast";
import type { GodId, Progress, Speech } from "~/app/services/game/types";

import { FEATS } from "~/app/services/game/growth/balance";
import { featAsked } from "~/app/services/game/growth/feats";
import { missionStatus } from "~/app/services/game/growth/missions";

import type { SoundName } from "./sounds";

/** The words for something that happened, or null for a secret, which only makes itself heard. */
export function newsText(t: I18n["t"], news: GrowthNews): string | null {
	switch (news.kind) {
		case "feat":
			return featAsked({ asked: [] }, news.god) === news.feat
				? t(`growth.feat.${news.god}`)
				: t(`growth.feats.done.${news.god}`);
		case "mission-began":
			return t(`growth.mission.${news.god}.began`);
		case "mission-won":
			return t(`growth.mission.${news.god}.won`);
		case "prey-moved":
			return t("growth.mission.neith.moved", { left: news.left });
		case "wave-fell":
			return t("growth.mission.wave", { left: news.left });
		case "closer":
			return t(`growth.mission.${news.god}.closer`, { left: news.left });
		case "spell-met":
			return t("growth.mission.hecate.met", { left: news.left });
		case "mission-lost":
			return lossText(t, news);
		case "stirred":
			return null;
	}
}

/** The ways each mission can be lost, which are the ones its god has words for. */
const LOSSES = {
	tyr: ["fallen", "fled", "left"],
	neith: ["fallen", "escaped", "left"],
	kagutsuchi: ["fallen", "weapon", "fled", "left"],
	athena: ["fallen", "fled", "left"],
	thor: ["fallen", "fled", "left"],
	hermes: ["fallen", "seen", "left"],
	pollux: ["fallen", "weapon", "fled", "left"],
	skadi: ["fallen", "caught", "left"],
	illapa: ["fallen", "apart", "fled", "left"],
	hecate: ["fallen", "alike", "fled", "left"],
	shu: ["fallen", "caught", "fled", "left"],
	pachamama: ["fallen", "strayed", "fled", "left"],
	amaterasu: ["fallen", "fled", "left"],
	morrigan: ["fallen", "clean", "fled", "left"],
	hades: ["fallen", "weapon", "fled", "left"],
	ogun: ["fallen", "apart", "fled", "left"],
	cernunnos: ["fallen", "mourned", "alone", "fled", "left"],
	odin: ["fallen", "apart", "fled", "left"],
	loki: ["fallen", "caught", "left"],
	hephaestus: ["fallen", "cold", "fled", "left"],
	poseidon: ["fallen", "apart", "fled", "left"],
} as const satisfies Record<GodId, ReadonlyArray<MissionLoss>>;

/** The key of the words of every god for every way to lose their mission. */
type LossKey = {
	[God in GodId]: `growth.mission.${God}.lost.${(typeof LOSSES)[God][number]}`;
}[GodId];

/** Why the mission was lost, or that the character left it when its god has no words for the reason. */
function lossText(
	t: I18n["t"],
	{ god, reason }: Extract<GrowthNews, { kind: "mission-lost" }>,
): string {
	let known: ReadonlyArray<MissionLoss> = LOSSES[god];
	let key = `growth.mission.${god}.lost.${known.includes(reason) ? reason : "left"}`;
	return t(key as LossKey);
}

/** What is left of the mission in progress, for the corner of the screen; null while none has begun. */
export function missionNow(
	t: I18n["t"],
	{ progress: { god }, trip: { attempt } }: Pick<Game, "progress" | "trip">,
): string | null {
	if (god === null || attempt === null) return null;
	return t(`growth.mission.${god}.now`, { left: attempt.left });
}

/** The sound of each kind of news, with its volume. */
export const NEWS_SOUNDS: Readonly<Record<GrowthNews["kind"], readonly [SoundName, number]>> = {
	feat: ["prayer", 0.5],
	"mission-began": ["noticed", 0.6],
	"mission-won": ["commission", 0.6],
	"mission-lost": ["refuse", 0.5],
	"prey-moved": ["swing", 0.4],
	"wave-fell": ["noticed", 0.6],
	"spell-met": ["prayer", 0.4],
	closer: ["prayer", 0.4],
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
	return t(`growth.praying.${person as GuildmateId}.${line % 2 === 0 ? "first" : "second"}`);
}

/** One thing the mission needs, and whether it is done. */
export interface Need {
	text: string;
	isDone: boolean;
}

/** The key of what every god says as they ask for each of their feats. */
type AskKey = {
	[God in GodId]: `growth.feats.asks.${God}.${keyof (typeof FEATS)[God] & string}`;
}[GodId];

/** What a god says as they ask for a feat. */
export function askText(t: I18n["t"], god: GodId, feat: FeatName): string {
	return t(`growth.feats.asks.${god}.${feat}` as AskKey);
}

/** The feat the god asks for on this level with how far along it is, or null once they need no more of it. */
export function featLeft(
	t: I18n["t"],
	{ attributes, god, growth }: Pick<Progress, "attributes" | "god" | "growth">,
): string | null {
	let { feat, feats, needed } = missionStatus(growth, attributes, god);
	if (feat === null || growth.mission.state !== "open" || feats >= needed) return null;
	return featText(t, feat, { count: needed, done: feats });
}

/** A feat with how far along it is. */
export function featText(
	t: I18n["t"],
	feat: FeatName,
	{ count, done }: { count: number; done: number },
): string {
	return t("growth.needs.feat", { count, done, feat: t(`growth.feats.needs.${feat}`) });
}

/** What the mission needs now, in the order to do it. */
export function needsOf(t: I18n["t"], { attributes, god, growth }: Progress): Need[] {
	let { feat, feats, hasScore, needed, state } = missionStatus(growth, attributes, god);
	let { mission } = growth;
	if (feat === null) return [{ text: t("growth.needs.godless"), isDone: false }];
	if (state === "won") return [{ text: t("growth.needs.won"), isDone: false }];
	if (mission.state === "taken") {
		return [{ text: t("growth.needs.taken", { floor: mission.floor }), isDone: false }];
	}
	if (hasScore && feats >= needed) return [{ text: t("growth.needs.ready"), isDone: false }];
	let count = { done: feats, count: needed };
	return [
		{ text: t("growth.needs.score"), isDone: hasScore },
		{ text: featText(t, feat, count), isDone: feats >= needed },
	];
}
