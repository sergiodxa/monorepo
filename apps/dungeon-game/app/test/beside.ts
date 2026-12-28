#!/usr/bin/env bun
/**
 * Puts the same character alone and beside companions in the rooms of the deepest floor they have reached, and
 * before the next boss: what somebody who does not fight gets from company, and what a boss is like with it.
 * Run it with `bun app/test/beside.ts [idle|bosses] --from 1 --to 10 --gods tyr,neith --set COMPANION.bite=1`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { parseArgs } from "node:util";

import type { GuildmateId } from "../services/game/guildmates/cast";
import type { Foe, GodId, Progress, Room, Side } from "../services/game/types";
import type { Controls } from "../services/game/types";

import { bringAllies } from "../services/game/allies/company";
import * as MATES from "../services/game/companions/balance";
import { noCompany } from "../services/game/companions/state";
import { Game } from "../services/game/engine";
import { isBoss } from "../services/game/foes/bosses";
import { GUILDMATES } from "../services/game/guildmates/cast";
import { GODS } from "../services/game/types";
import { hasBoss } from "../services/game/world/strata";

import { landingBy } from "./heist";
import { Player } from "./player";
import { noTeam, TeamLog } from "./teamwork";
import { FIRST, FREELY, Traveler } from "./traveler";

/** What somebody who leaves the fight to the others does: nothing, only get out of the way, or a blow now and then. */
const IDLERS = ["stands", "dodges", "pokes"] as const;

/** The seconds between two hits of somebody who only strikes now and then. */
const POKES = 5;

/** Somebody who leaves the fight to the others. */
class Idler extends Player {
	/** How many hits of their own have landed, and who did the harm. */
	hits = 0;
	readonly team = noTeam();
	#log = new TeamLog();

	constructor(...from: ConstructorParameters<typeof Player>) {
		super(...from);
		this.onEvent = (event) => this.#log.hear(event);
	}

	/** Plays a step, counting who hurt whom. */
	override step(controls: Partial<Controls> = {}): void {
		this.#log.begin(this.game);
		super.step(controls);
		this.#log.end(this.game, this.team);
	}

	/** Plays the room for some seconds, or until nobody is left or the character falls. */
	idle(how: (typeof IDLERS)[number], seconds: number): void {
		let last = -Infinity;
		while (this.time < seconds && !this.isFallen && this.foes().length > 0) {
			let { unready } = this.game;
			if (how === "pokes" && this.time - last >= POKES) this.step(this.act());
			else this.step(how === "stands" ? {} : (this.evade() ?? {}));
			if (this.game.unready >= unready) continue;
			this.hits++;
			last = this.time;
		}
	}
}

/** The seconds an idler is watched for in each room, and the longest a boss is fought. */
const WATCHES = 60;
const FIGHTS = 300;

/** The companions beside the character in each of the groups, taken in turns from all of them. */
function mateFor(turn: number, count: number): GuildmateId[] {
	return Array.from(
		{ length: count },
		(_, index) => GUILDMATES[(turn * 7 + index * 3) % GUILDMATES.length]!,
	);
}

/** A game with the character in a room of a floor, everybody in it awake, and some companions beside them. */
function enter(
	seed: number,
	progress: Progress,
	{ floor, mates, pick }: { floor: number; mates: GuildmateId[]; pick: (room: Room) => boolean },
): Game | null {
	let own = structuredClone(progress);
	own.company = { ...noCompany(), hired: mates.map((who) => ({ who, paid: 0, day: 1 })) };
	let game = new Game(seed, own);
	game.travelTo(floor);
	let index = game.rooms.findIndex(pick);
	if (game.place !== "floor" || index === -1) return null;
	game.current = index;
	let [side] = Object.keys(game.room.doors) as Side[];
	Object.assign(game.hero, landingBy(game.room, side ?? "down"));
	bringAllies(game);
	for (let foe of game.room.foes) {
		if (foe.action.kind === "idle") foe.action = { kind: "hunt", time: 0 };
	}
	return game;
}

/** What is left of the life of some foes. */
function lifeOf(foes: ReadonlyArray<Foe>): number {
	return foes.reduce((sum, { life }) => sum + Math.max(0, life), 0);
}

/** One line of what this prints, as JSON, so many processes can be added up. */
function say(record: object): void {
	process.stdout.write(`${JSON.stringify(record)}\n`);
}

/** Every way of not fighting, alone and beside one and two, in the first rooms of the deepest floor. */
function playIdle(god: GodId, seed: number, progress: Progress): void {
	for (let turn of [0, 1, 2]) {
		for (let how of IDLERS) {
			for (let count of [0, 1, 2]) {
				let seen = -1;
				let pick = ({ foes }: Room) =>
					foes.length > 1 && !foes.some(({ species }) => isBoss(species)) && ++seen === turn;
				let mates = mateFor(seed + turn, count);
				let game = enter(seed, progress, { floor: progress.deepest, mates, pick });
				if (game === null) continue;
				let foes = [...game.room.foes];
				let before = lifeOf(foes);
				let player = new Idler(game, "average", seed);
				player.idle(how, WATCHES);
				let isCleared = player.foes().length === 0;
				let { hits, isFallen, time } = player;
				let taken = 1 - lifeOf(foes) / before;
				say({
					report: "idle",
					god,
					floor: game.floor,
					how,
					count,
					isCleared,
					isFallen,
					taken,
					time,
					hits,
					hero: player.team.hero + player.team.allies,
					mates: player.team.mates,
				});
			}
		}
	}
}

/** The boss of a floor fought alone and beside one and two, by the same character. */
function playBoss(god: GodId, seed: number, progress: Progress, floor: number): void {
	for (let count of [0, 1, 2]) {
		let mates = mateFor(seed, count);
		let pick = ({ foes }: Room) => foes.some(({ species }) => isBoss(species));
		let game = enter(seed, progress, { floor, mates, pick });
		if (game === null) continue;
		let wounds = 0;
		let blows = 0;
		let knelt = 0;
		let player = new Player(game, "average", seed);
		player.onEvent = ({ kind }) => {
			if (kind === "wounded") wounds++;
			if (kind === "team-blow") blows++;
			if (kind === "knelt") knelt++;
		};
		let [boss] = game.room.foes.filter(({ species }) => isBoss(species));
		let isWon = player.fight(FIGHTS);
		let { isFallen, time } = player;
		let left = Math.max(0, boss!.life / boss!.mind!.whole);
		say({
			report: "boss",
			god,
			floor,
			species: boss!.species,
			count,
			isWon,
			isFallen,
			time,
			wounds,
			blows,
			knelt,
			left,
		});
	}
}

/** Plays the lives asked for, and stops at the deepest floor after some trips, or right before each boss. */
function main(): void {
	let { positionals, values } = parseArgs({
		allowPositionals: true,
		options: {
			from: { type: "string", default: "1" },
			to: { type: "string", default: "5" },
			gods: { type: "string", default: "tyr" },
			trips: { type: "string", default: "4,10,18" },
			set: { type: "string", multiple: true, default: [] },
		},
	});
	for (let one of values.set) {
		let [path = "", value = ""] = one.split("=");
		let keys = path.split(".");
		let last = keys.pop()!;
		let holder = keys.reduce<Record<string, unknown>>(
			(at, key) => at[key] as Record<string, unknown>,
			MATES,
		);
		if (typeof holder?.[last] !== "number") throw new TypeError(`${path} is not a number`);
		holder[last] = Number(value);
	}
	let trips = values.trips.split(",").map(Number);
	let isIdle = positionals[0] !== "bosses";
	for (let god of GODS.filter((one) => values.gods.split(",").includes(one))) {
		for (let index = Number(values.from); index <= Number(values.to); index++) {
			let seed = index * 7919;
			let traveler = new Traveler({ skill: "average", god }, seed);
			let met = new Set<number>();
			for (let trip = 1; trip <= trips.at(-1)!; trip++) {
				let { stuck } = traveler.trip(trip === 1 ? FIRST : FREELY);
				if (stuck !== null) break;
				let { progress } = traveler.game;
				if (isIdle && trips.includes(trip)) playIdle(god, seed, progress);
				let next = [0, 1, 2, 3].map((ahead) => progress.deepest + ahead).find(hasBoss);
				if (isIdle || next === undefined || met.has(next)) continue;
				met.add(next);
				playBoss(god, seed, progress, next);
			}
		}
	}
}

main();
