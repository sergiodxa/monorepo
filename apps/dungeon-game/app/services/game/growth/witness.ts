/**
 * The one place that learns from the fight: whoever runs it tells what happened, and this answers with
 * the growth and the trip as they are afterwards, and with anything the player should hear about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "../magic/spells";
import type { GodId } from "../types";

import type { MissionKind } from "./missions";
import type {
	Attempt,
	Deed,
	FightLog,
	GrowthNews,
	GrowthProgress,
	Happening,
	LevelRecord,
	MissionLoss,
	Trip,
} from "./types";

import { CROSSROADS, FLOOD, PREY, REAPING, SCRIPT, SURROUNDED } from "./balance";
import { amountOf, featAsked, featsIn, isOwn, isRune } from "./feats";
import { experienceShare, firstFloorOf, levelOf } from "./layers";
import { MISSION_FOES, MISSIONS, WAVES } from "./missions";
import { secretsOf, uniqueOf } from "./uniques";

/** The trip that starts when the character goes down from the town. */
export function newTrip(): Trip {
	return { floor: 1, fight: null, attempt: null, isFlameSpent: false, healed: [], wished: [] };
}

/** The growth, the trip and the god of the character something happens to. */
export interface Witnessed {
	growth: GrowthProgress;
	trip: Trip;
	god: GodId | null;
	/** How many spells the character knows, which is the most a god can ask to see. */
	known?: number;
}

/** How things are after something happened. */
export interface Aftermath {
	growth: GrowthProgress;
	trip: Trip;
	news: GrowthNews[];
}

/** A fight nobody has done anything in. */
const QUIET: Readonly<FightLog> = { isTouched: false, basics: 0, usedMore: false };

/** The deeds something counts as; the depth is measured apart, since it never adds up. */
function deedsIn(happening: Happening): Deed[] {
	switch (happening.kind) {
		case "cast":
			return ["magic"];
		case "struck": {
			let deeds: Deed[] = [];
			if (happening.with === "melee" || happening.with === "bow") deeds.push(happening.with);
			if (isOwn(happening) && happening.near >= SURROUNDED.foes) deeds.push("surrounded");
			return deeds;
		}
		case "attacked":
			if (happening.result === "wounded") return ["hurt"];
			if (happening.result === "dodged") return ["dodged"];
			return happening.result === "stopped" ? [] : ["guarded"];
		case "felled": {
			let deeds: Deed[] = ["fought"];
			if (happening.isUnseen) deeds.push("unseen");
			if (happening.isStrong || happening.isBoss) deeds.push("stronger");
			return deeds;
		}
		default:
			return [];
	}
}

/** Where the character is, and whether what happened is what their god asks for. */
interface Asking {
	level: number;
	floor: number;
	god: GodId | null;
	isFeat: boolean;
}

/** The record after something the character did; foes far below their level leave it as it was. */
function note(
	record: LevelRecord,
	happening: Happening,
	{ floor, god, isFeat, level }: Asking,
): LevelRecord {
	if (happening.kind === "fled") return { ...record, fled: record.fled + 1 };
	if (happening.kind === "arrived") {
		let deep = Math.max(record.deeds.deep, happening.floor - firstFloorOf(level) + 1);
		return { ...record, deeds: { ...record.deeds, deep } };
	}
	let isStrong = happening.kind === "felled" && happening.isStrong;
	let isBoss = happening.kind === "felled" && happening.isBoss;
	if (experienceShare(level, { floor, isStrong, isBoss }) === 0) return record;
	let next = { ...record, deeds: { ...record.deeds }, feats: { ...record.feats } };
	if (happening.kind === "fight") next.fights++;
	for (let deed of deedsIn(happening)) next.deeds[deed]++;
	if (god !== null && isFeat) next.feats[god]++;
	return next;
}

/**
 * The fight after something happened in it, or null once it is over. Stepping out of one keeps it, so
 * coming back never makes an attack that landed count as if it had not.
 */
function follow(fight: FightLog | null, happening: Happening): FightLog | null {
	let now = fight ?? QUIET;
	switch (happening.kind) {
		case "fight":
			return now;
		case "struck":
			if (happening.with !== "melee" && happening.with !== "bow") return now;
			return { ...now, usedMore: true };
		case "cast":
			return happening.isBasic ? { ...now, basics: now.basics + 1 } : { ...now, usedMore: true };
		case "attacked": {
			let isTouched = happening.result === "wounded" || happening.result === "stopped";
			return isTouched ? { ...now, isTouched } : now;
		}
		case "felled":
		case "fled":
		case "tracked":
		case "ventured":
		case "slipped":
		case "achieved":
		case "slammed":
		case "strayed":
		case "mourned":
			return fight;
		default:
			return null;
	}
}

/** Whether something lets the prey get away: it was awake for too long, or the character left it. */
function isEscape(happening: Happening, god: GodId): boolean {
	if (happening.kind === "escaped") return true;
	return happening.kind === "fled" && happening.isMission && MISSIONS[god] === "prey";
}

/**
 * Whether a hit is made with something the mission leaves out: any weapon in an ordeal, all but fists in
 * a bout, and anything of the character's own when their allies have to do it.
 */
function isForbidden(
	{ marks = [], with: harm }: Extract<Happening, { kind: "struck" }>,
	kind: MissionKind,
): boolean {
	let isWeapon = harm === "melee" || harm === "bow";
	if (kind === "ordeal") return isWeapon;
	if (kind === "proxy") return isWeapon || harm === "spell" || harm === "fire";
	return (
		kind === "bout" && (isWeapon || harm === "spell" || harm === "ally") && !marks.includes("fist")
	);
}

/**
 * Whether a group that has to fall to one spell has been split: somebody already fell and it was not the
 * same cast that took the next, or the character went on to attack again.
 */
function isApart(happening: Happening, cast: number | undefined): boolean {
	if (happening.kind === "felled" && happening.isMission) {
		return happening.cast === undefined || (cast !== undefined && cast !== happening.cast);
	}
	if (cast === undefined) return false;
	if (happening.kind === "cast") return true;
	return happening.kind === "struck" && happening.isMission && happening.with !== "spell";
}

/** The swing that felled the last of a group, with how many of them it did, after one more falls. */
function swingAfter(
	before: Attempt["swing"],
	{ swing }: Extract<Happening, { kind: "felled" }>,
): NonNullable<Attempt["swing"]> {
	if (swing === undefined) return { number: -1, felled: 0 };
	return { number: swing, felled: before?.number === swing ? before.felled + 1 : 1 };
}

/** Why a foe of the mission fell the wrong way, with how many were left before it; null when it fell well. */
function spoiledBy(
	{ isEnchanted, isEscorted, isPoisoned }: Extract<Happening, { kind: "felled" }>,
	kind: MissionKind,
	left: number,
): MissionLoss | null {
	if (kind === "anvil" && isEnchanted !== true) return "cold";
	if (kind === "omen" && isPoisoned !== true) return "clean";
	return kind === "pack" && left === 1 && isEscorted !== true ? "alone" : null;
}

/** The reason something loses a mission already begun, or null when it goes on. */
function lossIn(
	happening: Happening,
	god: GodId,
	{ cast, escapes, left }: Attempt,
): MissionLoss | null {
	if (isEscape(happening, god)) return escapes + 1 >= PREY.dens ? "escaped" : null;
	let kind: MissionKind = MISSIONS[god];
	if (kind === "cluster" && isApart(happening, cast)) return "apart";
	switch (happening.kind) {
		case "fight":
			return kind === "theft" && happening.isMission ? "seen" : null;
		case "attacked": {
			if (kind === "escapade") return happening.result === "wounded" ? "caught" : null;
			let isReached = happening.result === "wounded" || happening.result === "stopped";
			return (kind === "crossing" || kind === "breeze") && isReached ? "caught" : null;
		}
		case "felled":
			return happening.isMission ? spoiledBy(happening, kind, left) : null;
		case "mourned":
			return kind === "pack" ? "mourned" : null;
		case "strayed":
			return "strayed";
		case "fallen":
			return "fallen";
		case "left":
			return "left";
		case "arrived":
			return "left";
		case "fled":
			return happening.isMission ? "fled" : null;
		case "struck":
			return happening.isMission && isForbidden(happening, kind) ? "weapon" : null;
		default:
			return null;
	}
}

/** The waves of a mission still to come with some foes left to fall, or null in the middle of one. */
function wavesAfter(waves: ReadonlyArray<number>, left: number): number | null {
	let after = 0;
	for (let wave = waves.length - 1; wave > 0; wave--) {
		after += waves[wave]!;
		if (after === left) return waves.length - 1 - wave;
	}
	return null;
}

/** The spells that reached the group so far, with the one that has just done it. */
function spellsMet(spells: ReadonlyArray<SpellId>, happening: Happening): ReadonlyArray<SpellId> {
	if (happening.kind !== "struck" || !happening.isMission) return spells;
	let { spell } = happening;
	return spell === undefined || spells.includes(spell) ? spells : [...spells, spell];
}

/** Whether something begins the mission: its foes awake or struck, the tracks of the prey, or the first step in. */
function begins(happening: Happening): boolean {
	if (happening.kind === "tracked" || happening.kind === "ventured") return true;
	return "isMission" in happening && happening.isMission;
}

/** How many of a group have to fall as the god asks, in the missions where the others may fall any way. */
const CHOSEN: Readonly<Partial<Record<MissionKind, number>>> = {
	script: SCRIPT.runes,
	flood: FLOOD.soaked,
};

/** A mission as it begins: how many have to fall, and how many more of the group there are when only some do. */
function attemptAt(kind: MissionKind): Attempt {
	let foes = MISSION_FOES[kind];
	let chosen = CHOSEN[kind];
	if (chosen === undefined) return { left: foes, escapes: 0 };
	return { left: chosen, spare: foes - chosen, escapes: 0 };
}

/** Whether a foe of the group fell some other way than the one the god asks for some of them. */
function isUnasked(happening: Happening, { spare }: Attempt, kind: MissionKind): boolean {
	if (spare === undefined || happening.kind !== "felled" || !happening.isMission) return false;
	return kind === "flood" ? happening.isSoaked !== true : !isRune(happening);
}

/** Carries the mission on: it begins, goes on, or is won or lost. */
function carryOn({ growth, trip }: Aftermath, happening: Happening, known: number): Aftermath {
	let { mission } = growth;
	if (mission.state !== "taken" || trip.floor !== mission.floor) return { growth, trip, news: [] };
	let { god, tries } = mission;
	let news: GrowthNews[] = [];
	let { attempt } = trip;
	if (attempt === null) {
		if (!begins(happening)) return { growth, trip, news };
		attempt = attemptAt(MISSIONS[god]);
		news.push({ kind: "mission-began", god });
	}
	let reason = lossIn(happening, god, attempt);
	if (MISSIONS[god] === "crossroads") {
		let { spells = [] } = attempt;
		let met = spellsMet(spells, happening);
		let missing = Math.min(CROSSROADS.spells, known) - met.length;
		if (met.length > spells.length && missing >= 0) {
			news.push({ kind: "spell-met", left: missing });
		}
		attempt = { ...attempt, spells: met };
		let isLast = happening.kind === "felled" && happening.isMission && attempt.left === 1;
		if (isLast && missing > 0) reason ??= "alike";
	}
	if (MISSIONS[god] === "reaping" && happening.kind === "felled" && happening.isMission) {
		let { felled } = swingAfter(attempt.swing, happening);
		if (felled + attempt.left - 1 < REAPING.once) reason ??= "apart";
	}
	let isSpared = isUnasked(happening, attempt, MISSIONS[god]);
	if (isSpared && attempt.spare === 0) reason ??= "apart";
	if (reason !== null) {
		news.push({ kind: "mission-lost", god, reason });
		return {
			growth: { ...growth, mission: { state: "open", tries: tries + 1 } },
			trip: { ...trip, attempt: null },
			news,
		};
	}
	if (isEscape(happening, god)) {
		attempt = { ...attempt, escapes: attempt.escapes + 1 };
		news.push({ kind: "prey-moved", left: PREY.dens - 1 - attempt.escapes });
	}
	if (isSpared) attempt = { ...attempt, spare: attempt.spare! - 1 };
	else if (happening.kind === "felled" && happening.isMission) {
		attempt = { ...attempt, left: attempt.left - 1 };
		if ((god === "odin" || god === "poseidon") && attempt.left > 0)
			news.push({ kind: "closer", god, left: attempt.left });
		if (happening.cast !== undefined) attempt.cast = happening.cast;
		let kind = MISSIONS[god];
		let waves = kind === "siege" || kind === "field" ? wavesAfter(WAVES[kind], attempt.left) : null;
		if (waves !== null) news.push({ kind: "wave-fell", left: waves });
	}
	if (MISSIONS[god] === "reaping" && happening.kind === "felled" && happening.isMission) {
		let swing = swingAfter(attempt.swing, happening);
		attempt = { ...attempt, swing, left: swing.felled >= REAPING.once ? 0 : attempt.left };
	}
	if (happening.kind === "slipped") {
		attempt = { ...attempt, left: Math.max(0, attempt.left - happening.foes) };
		news.push({ kind: "closer", god: "loki", left: attempt.left });
	}
	let isThere = happening.kind === "achieved";
	if (isThere && MISSIONS[god] !== "escapade") attempt = { ...attempt, left: 0 };
	let isEnded = MISSIONS[god] === "escapade" ? isThere && attempt.left === 0 : attempt.left === 0;
	if (!isEnded) return { growth, trip: { ...trip, attempt }, news };
	news.push({ kind: "mission-won", god });
	return {
		growth: { ...growth, mission: { state: "won", tries, god } },
		trip: { ...trip, attempt: null },
		news,
	};
}

/**
 * Learns from something that happened in the dungeon. Both arguments stay as they were; keep the growth
 * and the trip it answers, and show the news.
 */
export function witness(
	{ god, growth, known = CROSSROADS.spells, trip }: Witnessed,
	happening: Happening,
): Aftermath {
	let level = levelOf(growth);
	let news: GrowthNews[] = [];
	let feat = god === null ? null : featAsked(growth, god);
	let isAsked = feat !== null && featsIn(happening, trip.fight).includes(feat);
	let at = { floor: trip.floor, god, level, isFeat: isAsked };
	let record = note(growth.record, happening, at);
	let { secrets } = growth;
	if (happening.kind === "felled" && happening.isBoss && uniqueOf(growth) === null) {
		let met = secretsOf(trip.fight ?? QUIET, happening).filter((one) => !secrets.includes(one));
		if (met.length > 0) {
			secrets = [...secrets, ...met];
			news.push({ kind: "stirred" });
		}
	}
	let isOpen = growth.mission.state === "open";
	if (god !== null && feat !== null && isOpen) {
		let needed = amountOf(god, feat);
		let isDone = growth.record.feats[god] < needed && record.feats[god] >= needed;
		if (isDone) news.push({ kind: "feat", god, feat });
	}
	let after = carryOn({ growth: { ...growth, record, secrets }, trip, news }, happening, known);
	let floor = happening.kind === "arrived" ? happening.floor : trip.floor;
	return {
		growth: after.growth,
		trip: { ...after.trip, floor, fight: follow(trip.fight, happening) },
		news: [...news, ...after.news],
	};
}
