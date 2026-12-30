/**
 * What the people of the town say about the town itself in place of their own line: the feast, the inn, the
 * things they collect, how the character won a fight, and how they fell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Person, PersonId, Townsperson } from "../types";

import { innStage } from "../inn";

import type { FallWordId } from "./falls";
import type { KeepsakeId, Manner } from "./state";

import { fallWordOf, hearFallWord } from "./falls";
import { hostsOf, isFeast } from "./feast";
import { COLLECTORS, handSetOver, wishOf } from "./keepsakes";
import { noteRemark, remarkOf } from "./remarks";
import { INN_NEWS } from "./state";

/** A neighbor, who always has something to say at a feast. */
export type NeighborId = Extract<Townsperson, `neighbor-${number}`>;

/** Something said about the town. */
export type TownSaying =
	/** At the feast: what they brought for the character's help, or a word of their own. */
	| { kind: "feast"; brings: Townsperson }
	| { kind: "feast"; brings: null; neighbor: NeighborId }
	| { kind: "inn"; stage: (typeof INN_NEWS)[number] }
	| {
			kind: "keepsake";
			set: KeepsakeId;
			says: "accepted" | "declined" | "waiting" | "thanks";
			pay?: number;
	  }
	| { kind: "remark"; neighbor: NeighborId; manner: Manner; floor: number }
	| { kind: "fall"; word: FallWordId; floor: number };

/** Who runs the inn. */
export const INNKEEPER = "neighbor-5" satisfies PersonId;

/** Whether somebody is a neighbor. */
function isNeighbor(id: PersonId): id is NeighborId {
	return id.startsWith("neighbor-");
}

/** What each game already heard today, as `day/kind/person`, so it is said once and then waits. */
const HEARD = new WeakMap<Game, Set<string>>();

/** Whether something is said for the first time today, which it notes. */
function isFirst(game: Game, kind: TownSaying["kind"], id: PersonId): boolean {
	let heard = HEARD.get(game) ?? new Set();
	HEARD.set(game, heard);
	let key = `${game.progress.day}/${kind}/${id}`;
	if (heard.has(key)) return false;
	heard.add(key);
	return true;
}

/** What somebody has to say of the set they collect: the thanks for a whole one, or that they wait for it. */
function keepsakeSaying(game: Game, person: Person): TownSaying | null {
	let { progress } = game;
	let { hunt } = progress.neighborhood;
	if (hunt === null || COLLECTORS[hunt.set] !== person.id) return null;
	let { set } = hunt;
	if (hunt.next !== null) {
		return isFirst(game, "keepsake", person.id) ? { kind: "keepsake", set, says: "waiting" } : null;
	}
	let pay = handSetOver(progress, hunt);
	game.emit("keepsakes-whole", person, { coins: pay });
	return { kind: "keepsake", set, says: "thanks", pay };
}

/** What somebody says at the feast, once a day. */
function feastSaying(game: Game, { id }: Person): TownSaying | null {
	let { progress } = game;
	if (game.place !== "town" || !isFeast(progress.day)) return null;
	let host = hostsOf(progress).find((who) => who === id);
	if (host === undefined && !isNeighbor(id)) return null;
	if (!isFirst(game, "feast", id)) return null;
	if (host !== undefined) return { kind: "feast", brings: host };
	return isNeighbor(id) ? { kind: "feast", brings: null, neighbor: id } : null;
}

/** What the innkeeper tells of the inn, the first time it is at each stage. */
function innSaying({ progress }: Game, { id }: Person): TownSaying | null {
	let stage = INN_NEWS.find((one) => one === innStage(progress));
	if (id !== INNKEEPER || stage === undefined || progress.neighborhood.inn.includes(stage)) {
		return null;
	}
	progress.neighborhood.inn.push(stage);
	return { kind: "inn", stage };
}

/** What somebody has to say after the character fell. */
function fallSaying({ place, progress }: Game, { id }: Person): TownSaying | null {
	let said = place === "floor" ? null : fallWordOf(progress, id);
	if (said === null) return null;
	hearFallWord(progress, said.word);
	return { kind: "fall", ...said };
}

/** What a neighbor says of the last fight. */
function remarkSaying({ progress }: Game, { id }: Person): TownSaying | null {
	let remark = isNeighbor(id) ? remarkOf(progress, id) : null;
	if (remark === null || !isNeighbor(id)) return null;
	noteRemark(progress, id, remark.manner);
	return { kind: "remark", neighbor: id, ...remark };
}

/** Has whoever would ask for a set stop the character with it, once a day, answering whether they did. */
function askForSet(game: Game, { id }: Person): boolean {
	let wish = wishOf(game.progress);
	if (wish === null || COLLECTORS[wish] !== id || !isFirst(game, "keepsake", id)) return false;
	game.encounter = { kind: "keepsake", set: wish };
	return true;
}

/**
 * Has somebody speak of the town, answering whether they did. What the sign over them stands for comes
 * first: the set they collect, whole or still to ask for, and then a fall.
 */
export function speakOfTown(game: Game, person: Person): boolean {
	if (game.building === "church") return false;
	if (askForSet(game, person)) return true;
	let saying =
		keepsakeSaying(game, person) ??
		fallSaying(game, person) ??
		remarkSaying(game, person) ??
		feastSaying(game, person) ??
		innSaying(game, person);
	if (saying === null) return false;
	game.speech = { person: person.id, line: 0, town: saying };
	return true;
}
