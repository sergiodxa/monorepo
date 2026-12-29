/**
 * The titles of the foes with a name: what a rival earns as it beats the character again, and what the
 * foes people ask about are already known for. Each comes from facts of the game, is chosen once by the
 * seed and is kept with whoever has it, along with the facts it tells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import * as s from "remix/data-schema";

import type { FoeSpecies, GodId, Progress } from "../types";
import type { StyleId } from "../world/types";

import { isEquipment } from "../items";
import { GODS } from "../types";
import { stratumOf } from "../world/strata";
import { STYLE_IDS } from "../world/types";

import type { Holding, Rival } from "./state";

import { kindOf } from "./names";

/** What a rival may have taken, as the title of a thief tells it. */
export const GOODS = ["weapon", "shield", "focus", "armor", "accessory", "crystals"] as const;

/** One of those. */
export type Goods = (typeof GOODS)[number];

/**
 * The titles of each step: `second` and `third` are the ranks of a rival, `known` is what people say of
 * a foe they ask about, and `old` what a veteran is after so many years. The ones of `KINDRED` have other words for each
 * kind of creature.
 */
export const TITLES = {
	second: [
		"scourge",
		"torment",
		"terror",
		"owner",
		"thief",
		"twice",
		"stronger",
		"lesson",
		"news",
		"waits",
		"boaster",
		"talk",
		"pebble",
		"kind",
	],
	third: [
		"nightmare",
		"fearless",
		"ruler",
		"last",
		"hoarder",
		"thrice",
		"undefeated",
		"wall",
		"storm",
		"debt",
		"song",
		"proud",
		"ten",
		"settled",
		"kind",
	],
	known: [
		"danger",
		"plague",
		"shadow",
		"avoided",
		"chaser",
		"fright",
		"infamous",
		"torches",
		"home",
		"sudden",
		"guest",
		"noise",
		"bags",
		"corner",
		"headache",
		"kind",
	],
	old: [
		"unseen",
		"ancient",
		"elder",
		"alone",
		"memory",
		"before",
		"sunless",
		"uncounted",
		"torch",
		"stones",
		"kings",
		"sleeper",
		"walls",
		"adventurer",
		"unhurried",
		"footsteps",
		"farewell",
		"silence",
		"legend",
		"story",
		"patience",
		"secret",
		"root",
		"key",
		"already",
		"stairs",
		"waiting",
		"tricks",
		"last",
		"dust",
		"time",
		"nights",
		"echoes",
		"mornings",
		"remembers",
		"relic",
		"first",
		"guards",
		"always",
		"witness",
		"forgotten",
		"drips",
		"river",
		"grandparent",
		"jokes",
		"habit",
		"tale",
		"kind",
	],
} as const;

/** The steps a title can be of. */
export type TitleStep = keyof typeof TITLES;

/** A title by its name in the texts, as `second.scourge`. */
export type TitleId = {
	[Step in TitleStep]: `${Step}.${(typeof TITLES)[Step][number]}`;
}[TitleStep];

/** Every title there is. */
export const TITLE_IDS = (Object.keys(TITLES) as TitleStep[]).flatMap((step) =>
	TITLES[step].map((name) => `${step}.${name}` as TitleId),
);

/** The titles that say something else of each kind of creature. */
const KINDRED: ReadonlySet<TitleId> = new Set<TitleId>([
	"second.kind",
	"third.kind",
	"known.kind",
	"old.kind",
	"old.habit",
	"old.tale",
]);

/** A title, with the facts it tells as they were on the day it was earned. */
export interface Title {
	id: TitleId;
	/** The god of the character it beat. */
	god?: GodId | undefined;
	/** The place its floor is dressed as. */
	place?: StyleId | undefined;
	/** The first thing it took. */
	goods?: Goods | undefined;
}

/** What a title can be made from. */
export interface Deeds {
	god: GodId | null;
	place: StyleId;
	goods: Goods | null;
}

/** The titles that need a fact, which nobody without it can have. */
const NEEDS: Readonly<Partial<Record<TitleId, keyof Deeds>>> = {
	"second.scourge": "god",
	"second.torment": "god",
	"third.nightmare": "god",
	"third.fearless": "god",
	"second.terror": "place",
	"third.ruler": "place",
	"known.danger": "place",
	"known.plague": "place",
	"known.shadow": "place",
	"old.elder": "place",
	"second.thief": "goods",
	"third.hoarder": "goods",
	"second.news": "place",
	"second.talk": "place",
	"second.pebble": "god",
	"third.storm": "place",
	"third.debt": "god",
	"known.fright": "place",
	"known.infamous": "place",
	"known.noise": "place",
	"known.headache": "place",
	"old.legend": "place",
	"old.story": "place",
	"old.root": "place",
	"old.relic": "place",
	"old.grandparent": "place",
};

/** How a title is read from a save. */
export const TITLE_SCHEMA = s.object({
	id: s.enum_(TITLE_IDS as [TitleId, ...TitleId[]]),
	god: s.optional(s.enum_(GODS)),
	place: s.optional(s.enum_(STYLE_IDS as [StyleId, ...StyleId[]])),
	goods: s.optional(s.enum_(GOODS)),
});

/** The first thing among what a rival holds, or null when its hands are empty. */
function goodsOf({ count, items }: Holding): Goods | null {
	let piece = items.find(isEquipment);
	if (piece !== undefined) return piece.type;
	return count > 0 ? "crystals" : null;
}

/** A title with the fact it tells, if it tells one. */
function tell(id: TitleId, deeds: Deeds): Title {
	let need = NEEDS[id];
	return { id, ...(need === undefined ? {} : { [need]: deeds[need] }) };
}

/**
 * Chooses a title of a step from what is true of its owner. Nobody else has it while there is another, and
 * the ones in `heard`, from the latest, stay out until half of the others have been told.
 */
export function pickTitle(
	luck: { seed: number; name: string },
	step: TitleStep,
	{
		deeds,
		heard = [],
		taken = [],
	}: {
		deeds: Deeds;
		heard?: ReadonlyArray<Title | undefined>;
		taken?: ReadonlyArray<Title | undefined>;
	},
): Title {
	let all = TITLES[step].map((name) => `${step}.${name}` as TitleId);
	let earned = all.filter((id) => {
		let need = NEEDS[id];
		return need === undefined || deeds[need] !== null;
	});
	let free = earned.filter((id) => taken.every((title) => title?.id !== id));
	if (free.length === 0) free = earned;
	let told = new Set(heard.flatMap((title) => (title !== undefined ? [title.id] : [])));
	let latest = [...told].filter((id) => free.includes(id)).slice(0, Math.floor(free.length / 2));
	let fresh = free.filter((id) => !latest.includes(id));
	return tell(createRandom(luck.seed).derive(`title-${luck.name}`).pick(fresh), deeds);
}

/**
 * The title of the oldest foe of a floor, always the same for a seed. Each floor takes another one until all
 * were given, so whoever goes down hears none twice before that.
 */
export function oldTitleFor(seed: number, floor: number, place: StyleId): Title {
	let names = createRandom(seed).derive("veteran-titles").shuffle(TITLES.old);
	return tell(`old.${names[floor % names.length]!}`, { god: null, goods: null, place });
}

/** The place a floor is dressed as. */
export function placeOf(seed: number, floor: number, { world }: Pick<Progress, "world">): StyleId {
	return stratumOf(seed, floor, world).style;
}

/** The title a rank gives a rival, or undefined at the first one, which only has a name. */
export function titleFor(
	seed: number,
	progress: Pick<Progress, "bestiary" | "god" | "rivals" | "world">,
	{ floor, holds, id, rank }: Pick<Rival, "floor" | "holds" | "id" | "rank">,
): Title | undefined {
	let step = ([undefined, "second", "third"] as const)[rank - 1];
	if (step === undefined) return undefined;
	let deeds = { god: progress.god, place: placeOf(seed, floor, progress), goods: goodsOf(holds) };
	let taken = progress.rivals.waiting.flatMap((other) => (other.id === id ? [] : other.title));
	return pickTitle({ seed, name: `${id}-${rank}` }, step, {
		deeds,
		heard: progress.bestiary.fallen.map(({ title }) => title),
		taken,
	});
}

/** What people know a foe they ask about for: the harm it does where it lives. */
export function fameFor(
	seed: number,
	progress: Pick<Progress, "bestiary" | "requests" | "world">,
	{ floor, id }: { floor: number; id: string },
): Title {
	let { asked, taken } = progress.requests;
	let others = [...asked, ...taken].flatMap(({ goal }) => (goal.kind === "foe" ? goal.title : []));
	let deeds = { god: null, place: placeOf(seed, floor, progress), goods: null };
	return pickTitle({ seed, name: id }, "known", {
		deeds,
		heard: progress.bestiary.fallen.map(({ title }) => title),
		taken: others,
	});
}

/** Gives a title to every foe with a name of a playthrough from before there were any. */
export function settleTitles(seed: number, progress: Progress): void {
	for (let rival of progress.rivals.waiting) {
		if (rival.title === undefined && rival.rank > 1) rival.title = titleFor(seed, progress, rival);
	}
	let { asked, taken } = progress.requests;
	for (let { floor, goal, id } of [...asked, ...taken]) {
		if (goal.kind === "foe") goal.title ??= fameFor(seed, progress, { floor, id });
	}
}

/** The name in the texts of a title, which for the ones of a kind of creature ends in that kind. */
export function titleKey({ id }: Title, species: FoeSpecies): string {
	return KINDRED.has(id) ? `${id}.${kindOf(species)}` : id;
}
