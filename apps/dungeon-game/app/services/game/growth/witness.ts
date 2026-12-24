/**
 * The one place that learns from the fight: whoever runs it tells what happened, and this answers with
 * the growth and the trip as they are afterwards, and with anything the player should hear about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId } from "../types";

import type {
	Deed,
	FightLog,
	GrowthNews,
	GrowthProgress,
	Happening,
	LevelRecord,
	MissionLoss,
	Trip,
} from "./types";

import { FEATS, PREY, SURROUNDED } from "./balance";
import { experienceShare, firstFloorOf, levelOf } from "./layers";
import { MISSION_FOES, MISSIONS } from "./missions";
import { secretsOf, uniqueOf } from "./uniques";

/** The trip that starts when the character goes down from the town. */
export function newTrip(): Trip {
	return { floor: 1, fight: null, attempt: null, isFlameSpent: false };
}

/** The growth, the trip and the god of the character something happens to. */
export interface Witnessed {
	growth: GrowthProgress;
	trip: Trip;
	god: GodId | null;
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
			let isOwn = happening.with !== "fire" && happening.with !== "returned";
			if (isOwn && happening.near >= SURROUNDED.foes) deeds.push("surrounded");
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

/** The gods whose feat something is. */
function featsIn(happening: Happening): GodId[] {
	if (happening.kind === "attacked") return happening.result === "parried" ? ["tyr"] : [];
	if (happening.kind !== "felled") return [];
	let feats: GodId[] = [];
	if (happening.isUnseen) feats.push("neith");
	if (happening.with === "spell" || happening.with === "fire") feats.push("kagutsuchi");
	return feats;
}

/** The record after something the character did; foes far below their level leave it as it was. */
function note(
	record: LevelRecord,
	happening: Happening,
	level: number,
	floor: number,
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
	for (let god of featsIn(happening)) next.feats[god]++;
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

/** The reason something loses a mission already begun, or null when it goes on. */
function lossIn(happening: Happening, god: GodId, escapes: number): MissionLoss | null {
	if (isEscape(happening, god)) return escapes + 1 >= PREY.dens ? "escaped" : null;
	switch (happening.kind) {
		case "fallen":
			return "fallen";
		case "left":
			return "left";
		case "arrived":
			return "left";
		case "fled":
			return happening.isMission ? "fled" : null;
		case "struck": {
			let isWeapon = happening.with === "melee" || happening.with === "bow";
			return MISSIONS[god] === "ordeal" && happening.isMission && isWeapon ? "weapon" : null;
		}
		default:
			return null;
	}
}

/** Whether something begins the mission: its foes awake or struck, or the first tracks of the prey. */
function begins(happening: Happening): boolean {
	if (happening.kind === "tracked") return true;
	return "isMission" in happening && happening.isMission;
}

/** Carries the mission on: it begins, goes on, or is won or lost. */
function carryOn({ growth, trip }: Aftermath, happening: Happening): Aftermath {
	let { mission } = growth;
	if (mission.state !== "taken" || trip.floor !== mission.floor) return { growth, trip, news: [] };
	let { god, tries } = mission;
	let news: GrowthNews[] = [];
	let { attempt } = trip;
	if (attempt === null) {
		if (!begins(happening)) return { growth, trip, news };
		attempt = { left: MISSION_FOES[MISSIONS[god]], escapes: 0 };
		news.push({ kind: "mission-began", god });
	}
	let reason = lossIn(happening, god, attempt.escapes);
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
	if (happening.kind === "felled" && happening.isMission) {
		attempt = { ...attempt, left: attempt.left - 1 };
	}
	if (attempt.left > 0) return { growth, trip: { ...trip, attempt }, news };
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
export function witness({ god, growth, trip }: Witnessed, happening: Happening): Aftermath {
	let level = levelOf(growth);
	let news: GrowthNews[] = [];
	let record = note(growth.record, happening, level, trip.floor);
	let hadFeat = god !== null && growth.record.feats[god] >= FEATS[god];
	let { secrets } = growth;
	if (happening.kind === "felled" && happening.isBoss && uniqueOf(growth) === null) {
		let met = secretsOf(trip.fight ?? QUIET, happening).filter((one) => !secrets.includes(one));
		if (met.length > 0) {
			secrets = [...secrets, ...met];
			news.push({ kind: "stirred" });
		}
	}
	let isOpen = growth.mission.state === "open";
	if (god !== null && isOpen && !hadFeat && record.feats[god] >= FEATS[god]) {
		news.push({ kind: "feat", god });
	}
	let after = carryOn({ growth: { ...growth, record, secrets }, trip, news }, happening);
	let floor = happening.kind === "arrived" ? happening.floor : trip.floor;
	return {
		growth: after.growth,
		trip: { ...after.trip, floor, fight: follow(trip.fight, happening) },
		news: [...news, ...after.news],
	};
}
