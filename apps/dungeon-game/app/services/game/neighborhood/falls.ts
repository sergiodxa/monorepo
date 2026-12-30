/**
 * What the town says after a fall: a few people, never everybody, have a word about it, by what beat the character
 * and how deep. It is only words, some advice and some a memory of theirs, and it goes away heard or after some days.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { Game } from "../engine";
import type { FoeSpecies, PersonId, Progress, Townsperson } from "../types";

import { kindredWith } from "../bestiary/families";
import { hasBar } from "../foes/bosses";
import { isGuildmate } from "../guildmates/cast";
import { calendarOf, whereabouts } from "../guildmates/whereabouts";
import { signOver } from "../requests/talking";

import { FALLS } from "./balance";
import { keepsakeSign } from "./keepsakes";

/** The foes some advice is about, where it is true of every one of them. */
export const FALL_FOES = {
	skeletons: ["skeleton", "archer", "skeleton-mage", "frost-archer"],
	bowmen: ["archer", "goblin-archer", "frost-archer"],
	wolves: ["wolf", "ice-wolf"],
	callers: ["goblin"],
	heavy: ["golem", "iron-golem", "crystal-golem"],
} as const satisfies Readonly<Record<string, ReadonlyArray<FoeSpecies>>>;

/** What beat the character, as the town hears of it. Several fit one fall, and `any` fits them all. */
export type FallCause =
	| keyof typeof FALL_FOES
	| "spikes"
	| "arrows"
	| "trap"
	| "boss"
	/** A foe that keeps something of the character's, with a name from that day on. */
	| "rival"
	| "slimes"
	| "undead"
	| "ghosts"
	| "goblins"
	| "orcs"
	| "dragons"
	| "elementals"
	| "any";

/** Something one person says after a fall. */
interface FallWord {
	who: Townsperson;
	about: FallCause;
	/** The floors it is said about, when it is not all of them. */
	from?: number;
	until?: number;
}

/** Everything there is to say after a fall. Each one has its text under the same name. */
export const FALL_WORDS = {
	"ulises-spikes": { who: "neighbor-4", about: "spikes" },
	"ingrid-spikes": { who: "adventurer-2", about: "spikes" },
	"tome-arrows": { who: "neighbor-1", about: "arrows" },
	"mirta-arrows": { who: "adventurer-4", about: "arrows" },
	"flora-trap": { who: "neighbor-6", about: "trap" },
	"casilda-trap": { who: "adventurer-10", about: "trap" },
	"fermin-boss": { who: "adventurer-3", about: "boss" },
	"berta-boss": { who: "neighbor-5", about: "boss" },
	"ragnar-boss": { who: "adventurer-1", about: "boss" },
	"casilda-boss": { who: "adventurer-10", about: "boss" },
	"tome-boss": { who: "neighbor-1", about: "boss" },
	"lia-rival": { who: "adventurer-6", about: "rival" },
	"ramona-rival": { who: "neighbor-2", about: "rival" },
	"ulises-rival": { who: "neighbor-4", about: "rival" },
	"nilo-bowmen": { who: "adventurer-11", about: "bowmen" },
	"marina-bowmen": { who: "adventurer-21", about: "bowmen" },
	"olwen-wolves": { who: "adventurer-17", about: "wolves" },
	"sunna-wolves": { who: "adventurer-8", about: "wolves" },
	"berta-wolves": { who: "neighbor-5", about: "wolves" },
	"zoilo-skeletons": { who: "adventurer-15", about: "skeletons" },
	"tome-skeletons": { who: "neighbor-1", about: "skeletons" },
	"einar-callers": { who: "adventurer-18", about: "callers" },
	"lope-goblins": { who: "adventurer-19", about: "goblins" },
	"dayo-heavy": { who: "adventurer-16", about: "heavy" },
	"ramona-slimes": { who: "neighbor-2", about: "slimes" },
	"amaru-slimes": { who: "adventurer-9", about: "slimes" },
	"haru-undead": { who: "adventurer-13", about: "undead" },
	"saturnina-ghosts": { who: "adventurer-12", about: "ghosts" },
	"bosco-orcs": { who: "adventurer-5", about: "orcs" },
	"casilda-dragons": { who: "adventurer-10", about: "dragons" },
	"tome-dragons": { who: "neighbor-1", about: "dragons" },
	"melina-elementals": { who: "adventurer-20", about: "elementals" },
	"ragnar-first": { who: "adventurer-1", about: "any", until: 3 },
	"ingrid-map": { who: "adventurer-2", about: "any" },
	"fermin-any": { who: "adventurer-3", about: "any" },
	"mirta-any": { who: "adventurer-4", about: "any" },
	"bosco-any": { who: "adventurer-5", about: "any" },
	"lia-any": { who: "adventurer-6", about: "any" },
	"tadeo-any": { who: "adventurer-7", about: "any" },
	"saturnina-any": { who: "adventurer-12", about: "any" },
	"maeve-any": { who: "adventurer-14", about: "any" },
	"zoilo-any": { who: "adventurer-15", about: "any" },
	"lope-any": { who: "adventurer-19", about: "any" },
	"tome-any": { who: "neighbor-1", about: "any" },
	"tome-deep": { who: "neighbor-1", about: "any", from: 16 },
	"ramona-any": { who: "neighbor-2", about: "any" },
	"ramona-potion": { who: "neighbor-2", about: "any" },
	"ulises-any": { who: "neighbor-4", about: "any" },
	"ulises-deep": { who: "neighbor-4", about: "any", from: 10 },
	"berta-any": { who: "neighbor-5", about: "any" },
	"berta-sleep": { who: "neighbor-5", about: "any" },
	"flora-any": { who: "neighbor-6", about: "any" },
	"flora-roots": { who: "neighbor-6", about: "any" },
} as const satisfies Readonly<Record<string, FallWord>>;

/** One of those things. */
export type FallWordId = keyof typeof FALL_WORDS;

/** All of them, with the types of any of them. */
const WORDS: ReadonlyArray<[FallWordId, FallWord]> = Object.entries(FALL_WORDS) as [
	FallWordId,
	FallWord,
][];

/** What the town hears of a fall. */
export interface FallNews {
	floor: number;
	causes: FallCause[];
}

/** What beat the character, read before they are carried home. */
export function newsOfFall({
	floor,
	lastBlow,
	nemesis,
}: Pick<Game, "floor" | "lastBlow" | "nemesis">): FallNews {
	let causes: FallCause[] = [];
	if (lastBlow?.by === "trap") {
		let { trap } = lastBlow;
		causes.push(trap === "spikes" || trap === "arrows" ? trap : "trap");
	}
	if (nemesis !== null) causes.push("rival");
	if (lastBlow?.by === "foe") {
		let { species } = lastBlow;
		if (hasBar(species)) causes.push("boss");
		for (let [cause, foes] of Object.entries(FALL_FOES)) {
			if ((foes as ReadonlyArray<FoeSpecies>).includes(species)) causes.push(cause as FallCause);
		}
		let family = kindredWith(species);
		if (family !== null && family !== "golems") causes.push(family);
	}
	return { floor, causes };
}

/** Whether somebody is in the streets today with nothing else to stop the character for. */
function isAround(seed: number, progress: Progress): (who: Townsperson) => boolean {
	let places = whereabouts(calendarOf(seed, progress));
	return (who) => {
		if (isGuildmate(who) && places.get(who)?.kind !== "street") return false;
		return signOver(progress, who) === null && keepsakeSign(progress, who) === null;
	};
}

/**
 * Has some people think of what to say, on the morning the character wakes up: first about what beat them, and
 * the last one whatever they feel like. What was left unsaid of another fall is forgotten.
 */
export function rememberFall(seed: number, progress: Progress, { causes, floor }: FallNews): void {
	let { day, neighborhood } = progress;
	let random = createRandom(seed).derive(`fall-${day}`);
	let canSpeak = isAround(seed, progress);
	let fits = random.shuffle([...WORDS]).filter(([id, { from = 0, until = Infinity, who }]) => {
		if (floor < from || floor > until || neighborhood.consoled.includes(id)) return false;
		return canSpeak(who);
	});
	let words: FallWordId[] = [];
	let speakers = new Set<Townsperson>();
	let pick = (most: number, isFit: (about: FallCause) => boolean) => {
		for (let [id, { about, who }] of fits) {
			if (words.length >= most) return;
			if (speakers.has(who) || !isFit(about)) continue;
			words.push(id);
			speakers.add(who);
		}
	};
	pick(FALLS.tellers - 1, (about) => causes.includes(about));
	pick(FALLS.tellers, (about) => about === "any");
	neighborhood.fall = words.length === 0 ? null : { day, floor, words };
	neighborhood.consoled = [...neighborhood.consoled, ...words].slice(-FALLS.lately);
}

/** What somebody has yet to say about the last fall, or null. */
export function fallWordOf(
	{ day, neighborhood }: Progress,
	person: PersonId,
): { word: FallWordId; floor: number } | null {
	let { fall } = neighborhood;
	if (fall === null || day >= fall.day + FALLS.days) return null;
	let found = WORDS.find(([id, { who }]) => who === person && fall.words.includes(id));
	return found === undefined ? null : { word: found[0], floor: fall.floor };
}

/** Notes that it was said, which takes the sign off them. */
export function hearFallWord({ neighborhood }: Progress, word: FallWordId): void {
	let { fall } = neighborhood;
	if (fall === null) return;
	let words = fall.words.filter((id) => id !== word);
	neighborhood.fall = words.length === 0 ? null : { ...fall, words };
}
