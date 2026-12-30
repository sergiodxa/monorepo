/**
 * The bestiary in words: its list of kinds by place, what the page of each tells as more is known of it,
 * and the foes with a name that wait or fell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { iife } from "@sdxc/iife";

import type { KindredId } from "~/app/services/game/bestiary/families";
import type { Trait } from "~/app/services/game/bestiary/lore";
import type { Span } from "~/app/services/game/bestiary/state";
import type { FoeSpecies, Progress } from "~/app/services/game/types";
import type { StratumId } from "~/app/services/game/world/types";

import { BESTIARY } from "~/app/services/game/bestiary/balance";
import { KINDRED, kindredOf, kindredWith } from "~/app/services/game/bestiary/families";
import { hasMore, homeOf, natureKnown, rarityOf, spotsOf } from "~/app/services/game/bestiary/lore";
import { winsOf } from "~/app/services/game/bestiary/notes";
import { pageOf } from "~/app/services/game/bestiary/state";
import { wandererTold } from "~/app/services/game/economy/weekly";
import { hasBar, isBoss } from "~/app/services/game/foes/bosses";
import { isHomeless } from "~/app/services/game/foes/guardian";
import { statsOf } from "~/app/services/game/foes/state";
import { isKing } from "~/app/services/game/kings/kinds";
import { foodOf } from "~/app/services/game/life/chains";
import { habitsOf } from "~/app/services/game/life/habits";
import { piecesLeftBy } from "~/app/services/game/sets/kinds";
import { isHead } from "~/app/services/game/tiamat/kinds";
import { SPECIES } from "~/app/services/game/types";
import { veteranOn } from "~/app/services/game/veterans/veterans";
import { nextStratum, strataOf, stratumOf } from "~/app/services/game/world/strata";

import { bossNames } from "./boss-bar";
import { wordsOf } from "./economy/news";
import { claimText, tellerName } from "./hearsay-words";
import { titleLine } from "./rivals";

/** How much is known of a kind: only its shape, its name because somebody named it, or its page. */
export type Known = "unknown" | "told" | "met";

/** A kind of foe in the list. */
export interface BestiaryEntry {
	species: FoeSpecies;
	known: Known;
	/** Whether it is known where to hit it: at every depth it fell at, only at some, or nowhere yet. */
	spots: "all" | "some" | "none";
}

/** The kinds of one place, or of one family. */
export interface BestiaryGroup {
	id: StratumId | KindredId | "alone";
	/** Its name. The one of a place is hidden until the character is close to it. */
	name: string;
	entries: BestiaryEntry[];
}

/** Whether a kind has a place in the list: all but the one at the end of the story, until it is met. */
function isListed({ bestiary }: Pick<Progress, "bestiary">, species: FoeSpecies): boolean {
	return species !== "forerunner" || pageOf(bestiary, species) !== null;
}

/** How much is known of a kind. */
export function knownOf({ bestiary, economy }: Progress, species: FoeSpecies): Known {
	if (pageOf(bestiary, species) !== null) return "met";
	let wanderer = wandererTold(economy);
	let isExpected = wanderer?.isKnown === true && wanderer.species === species;
	let isTold = bestiary.told.some((one) => one.species === species);
	return isExpected || isTold || bestiary.asked.includes(species) ? "told" : "unknown";
}

/** How far it is known where to hit a kind, for its place in the list. */
function spotsKnown(progress: Progress, species: FoeSpecies): BestiaryEntry["spots"] {
	if (progress.bestiary.isWhole && rarityOf(species) === "common") return "all";
	let spots = spotsOf(progress, species);
	if (!spots.some(({ isKnown }) => isKnown)) return "none";
	return spots.every(({ isKnown }) => isKnown) ? "all" : "some";
}

/** How many kinds were met, out of the ones there are. */
export function bestiaryCount(progress: Pick<Progress, "bestiary">): {
	count: number;
	all: number;
} {
	return {
		count: progress.bestiary.pages.length,
		all: SPECIES.filter((species) => isListed(progress, species)).length,
	};
}

/** The strata the character was in, and the next one, which the Guild already told them of. */
function strataSeen(seed: number, { deepest, world }: Progress): Set<StratumId> {
	let seen = new Set<StratumId>();
	if (deepest === 0) return seen;
	for (let floor = 1; floor <= deepest; floor++) {
		let { id } = stratumOf(seed, floor, world);
		if (id !== "abyss") seen.add(id);
	}
	let { id } = nextStratum(seed, deepest, world);
	return id === "abyss" ? seen : seen.add(id);
}

/**
 * Every kind once: by the place it is from, in the order of the dungeon of this playthrough and with its boss
 * last, then the families, whose names always show, and whoever travels alone.
 */
export function bestiaryGroups(t: I18n["t"], seed: number, progress: Progress): BestiaryGroup[] {
	let seen = strataSeen(seed, progress);
	let listed = SPECIES.filter(
		(species) => isListed(progress, species) && kindredWith(species) === null,
	);
	let entriesOf = (all: FoeSpecies[]) =>
		all.map((species) => ({
			species,
			known: knownOf(progress, species),
			spots: spotsKnown(progress, species),
		}));
	let isAlone = (species: FoeSpecies) => isHomeless(species) || species === "forerunner";
	let places = strataOf(seed, progress.world).map((id): BestiaryGroup => {
		let own = listed.filter((one) => !isAlone(one) && statsOf(one).stratum === id);
		let isKnown = seen.has(id) || own.every((one) => pageOf(progress.bestiary, one) !== null);
		let name = isKnown ? t(`story.strata.${id}.name`) : t("bestiary.groups.unknown");
		return {
			id,
			name,
			entries: entriesOf(own.sort((one, two) => Number(isBoss(one)) - Number(isBoss(two)))),
		};
	});
	let families = KINDRED.map((id): BestiaryGroup => {
		return { id, name: t(`bestiary.groups.${id}`), entries: entriesOf(kindredOf(id)) };
	});
	let alone = entriesOf(listed.filter(isAlone));
	return [
		...places,
		...families,
		{ id: "alone", name: t("bestiary.groups.alone"), entries: alone },
	];
}

/** A name with a capital, to stand alone. */
function titled(name: string): string {
	return name.charAt(0).toLocaleUpperCase() + name.slice(1);
}

/** The name of a kind, standing alone. */
export function kindName(t: I18n["t"], species: FoeSpecies): string {
	return titled(wordsOf(t, species).one);
}

/** The title of a boss as a sentence, or nothing for any other kind. */
function bossTitle(t: I18n["t"], species: FoeSpecies): string[] {
	return hasBar(species) ? [`${bossNames(t)[species].title}.`] : [];
}

/** Some floors as a sentence needs them, the ones in a row joined; empty for none. */
export function floorsText(t: I18n["t"], spans: ReadonlyArray<Span>): string {
	if (spans.length === 0) return "";
	let parts = spans.flatMap(({ from, to }) => {
		if (from === to) return [`${from}`];
		if (to === from + 1) return [`${from}`, `${to}`];
		return [t("bestiary.floors.span", { from, to })];
	});
	let last = parts.pop()!;
	let isOne = parts.length === 0 && spans[0]!.from === spans[0]!.to;
	let list =
		parts.length === 0 ? last : t("bestiary.floors.and", { first: parts.join(", "), last });
	return t(`bestiary.floors.${isOne ? "one" : "many"}`, { list });
}

/** Where a kind can be found among the floors reached, as a sentence. */
export function whereText(
	t: I18n["t"],
	seed: number,
	progress: Pick<Progress, "deepest" | "world">,
	species: FoeSpecies,
): string {
	let home = homeOf(seed, progress, species);
	if (home.length === 0)
		return t(`bestiary.page.${isHomeless(species) || isKing(species) ? "roams" : "lost"}`);
	return t("bestiary.page.found", { floors: floorsText(t, home) });
}

/** One thing known of what a kind is, with the depth it starts at when that matters where it was met. */
export interface NatureLine {
	verdict: Trait["verdict"];
	text: string;
	note: string | null;
}

/** What a neighbor said of a kind and no fight confirmed. */
export interface RumorLine {
	/** Whose rumor it is, with what it says while nobody knows, or that they were wrong. */
	text: string;
	/** What it said, once it was found wrong. */
	wrong: string | null;
}

/** Whether it is known where to hit a kind at some floors, or how many fell there so far. */
export interface SpotsLine {
	text: string;
	isKnown: boolean;
}

/** What the page of a kind tells. */
export interface KindPage {
	species: FoeSpecies;
	known: Known;
	name: string;
	/** Where it is, or what is said of one nobody met. */
	about: string[];
	/** How many fell, or null while it has not been met. */
	beaten: string | null;
	nature: NatureLine[];
	rumors: RumorLine[];
	/** What is known of where to hit it, for each depth some fell at. */
	spots: SpotsLine[];
	/** What is left to learn. */
	left: string | null;
}

/** From where on a trait shows, for one that some of the floors it was met on do not have. */
function depthNote(t: I18n["t"], { championsFrom, from }: Trait, met: ReadonlyArray<Span>) {
	let deepest = met.at(-1)?.to ?? 1;
	if (championsFrom < from && deepest < from) return t("bestiary.page.champions");
	let highest = met[0]?.from ?? 1;
	return highest < from ? t("bestiary.page.from", { floor: from }) : null;
}

/** What is known of what a kind is, with whose word it is while the character has not seen it. */
function natureLines(t: I18n["t"], progress: Progress, species: FoeSpecies): NatureLine[] {
	let met = pageOf(progress.bestiary, species)?.met ?? [];
	return natureKnown(progress, species)
		.filter(({ isKnown }) => isKnown)
		.map((trait) => {
			let { by, damage, verdict } = trait;
			let notes = [
				by === null ? null : t("bestiary.page.said", { name: tellerName(t, by) }),
				verdict === "weak" ? null : depthNote(t, trait, met),
			].filter((note) => note !== null);
			let text = t(`bestiary.page.${verdict}`, { type: t(`weaknesses.types.${damage}`) });
			return { verdict, text, note: notes.length === 0 ? null : notes.join(", ") };
		});
}

/** The floors adventurers named for a kind and the character has not met it on. */
function floorsSaid(t: I18n["t"], { bestiary }: Progress, species: FoeSpecies): string[] {
	let met = pageOf(bestiary, species)?.met ?? [];
	return bestiary.told.flatMap(({ by, claim, species: one, standing }) => {
		if (one !== species || standing !== "known" || claim.kind !== "floor") return [];
		let { floor } = claim;
		if (met.some(({ from, to }) => from <= floor && floor <= to)) return [];
		return [t("bestiary.page.saidFloor", { floor, name: tellerName(t, by) })];
	});
}

/** What neighbors said of a kind: what is still to be seen, and what was found wrong. */
function rumorLines(t: I18n["t"], { bestiary }: Progress, species: FoeSpecies): RumorLine[] {
	return bestiary.told.flatMap(({ by, claim, species: one, standing }): RumorLine[] => {
		if (one !== species) return [];
		let name = tellerName(t, by);
		let said = claimText(t, claim);
		if (standing === "wrong") return [{ text: t("bestiary.page.wrong", { name }), wrong: said }];
		if (standing !== "rumor") return [];
		return [{ text: t("bestiary.page.rumor", { name, claim: said }), wrong: null }];
	});
}

/** Where it is known how to hit a kind, and how far it is from it elsewhere. */
function spotsLines(t: I18n["t"], progress: Progress, species: FoeSpecies): SpotsLine[] {
	if (progress.bestiary.isWhole) {
		let isCommon = rarityOf(species) === "common";
		return isCommon ? [{ text: t("bestiary.page.spotsAll"), isKnown: true }] : [];
	}
	return spotsOf(progress, species).map(({ falls, floors, isKnown }) => ({
		text: isKnown
			? t("bestiary.page.spots", { ...floors })
			: t("bestiary.page.spotsSoon", { ...floors, count: falls, all: BESTIARY.spots.falls }),
		isKnown,
	}));
}

/** What a kind leaves of its set, told once one of them has fallen. */
function keepsText(t: I18n["t"], beaten: number, species: FoeSpecies): string[] {
	let left = piecesLeftBy(species);
	if (beaten === 0 || left.length === 0) return [];
	let pieces = left.map((piece) => t(`items.uniques.${piece}`));
	if (isHead(species)) return [t("sets.dropsLast", { piece: pieces[0]! })];
	return [t("sets.drops", { pieces: pieces.join(", ") })];
}

/** How a kind lives, told once one of them has fallen: what it eats, of the kinds already met, and whether it sleeps. */
function livesText(t: I18n["t"], { bestiary }: Progress, species: FoeSpecies): string[] {
	if (pageOf(bestiary, species)!.beaten === 0) return [];
	let food = foodOf(species).filter((one) => pageOf(bestiary, one) !== null);
	let rest = iife(() => {
		let habits = habitsOf(species);
		if (habits.length === 0) return [];
		if (habits.includes("asleep")) return [t("bestiary.page.sleeps")];
		return [t(`bestiary.page.${habits.includes("idling") ? "idles" : "wakeful"}`)];
	});
	let names = food.map((one) => wordsOf(t, one).many);
	let last = names.pop() ?? "";
	let many =
		names.length === 0 ? last : t("bestiary.floors.and", { first: names.join(", "), last });
	return [...(food.length === 0 ? [] : [t("bestiary.page.eats", { food: many })]), ...rest];
}

/** The page of a kind, as far as the character knows it. */
export function kindPage(
	t: I18n["t"],
	seed: number,
	progress: Progress,
	species: FoeSpecies,
): KindPage {
	let known = knownOf(progress, species);
	let blank = { species, known, beaten: null, nature: [], rumors: [], spots: [], left: null };
	if (known === "unknown") {
		return { ...blank, name: t("bestiary.unknown"), about: [t("bestiary.unknownNote")] };
	}
	let name = kindName(t, species);
	let nature = natureLines(t, progress, species);
	let rumors = rumorLines(t, progress, species);
	let said = floorsSaid(t, progress, species);
	if (known === "told") {
		let isBare = nature.length + rumors.length + said.length === 0;
		let about = [t("bestiary.page.told"), ...said, isBare ? t("bestiary.page.nothing") : ""];
		return { ...blank, name, about: about.filter((text) => text !== ""), nature, rumors };
	}
	let page = pageOf(progress.bestiary, species)!;
	let seen =
		page.met.length > 0
			? [t("bestiary.page.met", { floors: floorsText(t, page.met) })]
			: [t("bestiary.page.metSome"), whereText(t, seed, progress, species)];
	let traits = natureKnown(progress, species);
	let next = Math.min(...traits.flatMap(({ left }) => (left > 0 ? [left] : [])));
	let whole = t(`bestiary.page.${hasMore(progress, species) ? "deeper" : "whole"}`);
	return {
		species,
		known,
		name,
		about: [
			...bossTitle(t, species),
			...seen,
			...said,
			...livesText(t, progress, species),
			...keepsText(t, page.beaten, species),
		],
		beaten: t("bestiary.page.beaten", { count: page.beaten }),
		nature,
		rumors,
		spots: spotsLines(t, progress, species),
		left: Number.isFinite(next) ? t("bestiary.page.next", { count: next }) : whole,
	};
}

/** A foe with a name as the bestiary shows it. */
export interface NamedEntry {
	id: string;
	species: FoeSpecies;
	name: string;
	/** What it is called besides its name, on a line of its own; null for one without a title. */
	title: string | null;
	/** Its kind and its floor. */
	about: string;
	/** What it did and when, or when it can be found. */
	story: string;
}

/** The foes with a name: the ones that wait, and the ones that fell, the latest first. */
export function namedEntries(
	t: I18n["t"],
	progress: Progress,
	seed: number,
): { waiting: NamedEntry[]; fallen: NamedEntry[] } {
	let { bestiary, day, economy, requests, rivals, veterans } = progress;
	let aboutOf = (species: FoeSpecies, floor: number) =>
		t("bestiary.names.about", { floor, species: kindName(t, species) });
	let winsText = (count: number) => t("bestiary.names.wins", { count });
	let waiting = rivals.waiting.map((rival): NamedEntry => {
		let { floor, id, name, rank, species } = rival;
		let story = winsText(Math.max(rank, winsOf(bestiary, id)));
		return { id, species, name, title: titleLine(t, rival), about: aboutOf(species, floor), story };
	});
	for (let { floor, from, goal, id, isDone } of requests.taken) {
		if (goal.kind !== "foe" || isDone) continue;
		let { name, species } = goal;
		let title = titleLine(t, { ...goal, floor });
		let asks = t("bestiary.names.asks", { from: t(`people.${from}.name`) });
		let story = `${asks} ${winsText(winsOf(bestiary, id))}`;
		waiting.push({ id, species, name, title, about: aboutOf(species, floor), story });
	}
	for (let on of veterans.seen) {
		let veteran = veteranOn(seed, progress, on);
		if (veteran === null) continue;
		let { floor, id, name, species } = veteran;
		let story = winsText(winsOf(bestiary, id));
		let title = titleLine(t, veteran);
		waiting.push({ id, species, name, title, about: aboutOf(species, floor), story });
	}
	let told = wandererTold(economy);
	if (told !== null && (told.isKnown || (told.since === day && isMetOn(bestiary, told)))) {
		let { floor, since, species } = told;
		let when =
			since <= day ? t("bestiary.names.today") : t("bestiary.names.tomorrow", { day: since });
		let story = `${when} ${winsText(winsOf(bestiary, species))}`;
		let name = kindName(t, species);
		let about = t("world.journal.floor", { floor });
		waiting.push({ id: told.id, species, name, title: null, about, story });
	}
	let fallen = bestiary.fallen.map(({ day: fell, floor, name, species, title, wins }, index) => ({
		id: `fallen-${index}`,
		species,
		name: name ?? kindName(t, species),
		title: name === null ? null : titleLine(t, { floor, name, species, title }),
		about: name === null ? t("world.journal.floor", { floor }) : aboutOf(species, floor),
		story: [
			...(fell === null ? [] : [t("bestiary.names.day", { day: fell })]),
			winsText(wins),
		].join(" "),
	}));
	return { waiting, fallen };
}

/** Whether a wanderer was already seen on the floor it stands on. */
function isMetOn(
	bestiary: Progress["bestiary"],
	{ floor, species }: { floor: number; species: FoeSpecies },
): boolean {
	let met = pageOf(bestiary, species)?.met ?? [];
	return met.some(({ from, to }) => from <= floor && floor <= to);
}
