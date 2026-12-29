#!/usr/bin/env bun
/**
 * Plays one long playthrough and keeps the character as it was the first time it reached each depth, so
 * `crowds.ts` can put somebody with the gear, the level and the spells of a floor before its crowds. Run it with
 * `bun app/test/lives.ts tyr 1 /tmp/lives`: a god, a seed, and the folder where each character goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdirSync, writeFileSync } from "node:fs";

import type { GodId, Progress } from "../services/game/types";

import { FIRST, FREELY, Traveler } from "./traveler";

/** The depths at which a character is kept. */
export const DEPTHS_KEPT = [5, 20, 35, 50, 65, 72] as const;

/** The most trips of a playthrough, and the most times it goes on after the script finds no way. */
const LONGEST = { trips: 160, lost: 40 } as const;

/** A character as it was the first time it reached a depth. */
export interface Life {
	god: GodId;
	seed: number;
	depth: number;
	trip: number;
	progress: Progress;
}

/** Plays from the first day, and writes a file for each depth. A trip the script gets lost in is played again by other hands. */
function main([god, name, folder]: string[]): void {
	let seed = Number(name) * 7919;
	let person = { skill: "average", god: god as GodId } as const;
	let traveler = new Traveler(person, seed);
	let left: number[] = [...DEPTHS_KEPT];
	mkdirSync(folder!, { recursive: true });
	for (let trip = 1, lost = 0; trip <= LONGEST.trips && lost < LONGEST.lost && left.length > 0;) {
		let morning = structuredClone(traveler.game.progress);
		let { stuck } = traveler.trip(trip === 1 ? FIRST : FREELY);
		let { progress } = traveler.game;
		while (left.length > 0 && progress.deepest >= left[0]!) {
			let depth = left.shift()!;
			let life: Life = { god: person.god, seed, depth, trip, progress };
			writeFileSync(`${folder}/${god}-${name}-${depth}.json`, JSON.stringify(life));
		}
		if (stuck === null) trip++;
		else traveler = new Traveler(person, seed, { progress: morning, hands: seed + ++lost });
	}
}

if (import.meta.main) main(process.argv.slice(2));
