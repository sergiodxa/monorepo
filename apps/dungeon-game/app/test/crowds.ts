#!/usr/bin/env bun
/**
 * Puts the characters `lives.ts` keeps before the crowds of the dungeon at the depth they reached: every king beside
 * a champion, a veteran and the boss of the same floor, the dragons of the Abyss, the hordes, the floors a king has taken, a king let live and
 * the slime king of a rival. Run it with `bun app/test/crowds.ts --lives /tmp/lives --of kings --depths 5,35`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdirSync, readFileSync } from "node:fs";
import { parseArgs } from "node:util";

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { GuardSpecies } from "../services/game/foes/bosses";
import type { KingSpecies } from "../services/game/kings/kinds";
import type { LordSpecies } from "../services/game/lords/kinds";
import type { Rank } from "../services/game/rivals/state";
import type { SetId } from "../services/game/sets/kinds";
import type { Controls, Foe, FoeSpecies, GameEvent, Progress, Room } from "../services/game/types";
import type { StyleId } from "../services/game/world/types";

import { CRYSTAL_VALUES, TRAITS } from "../services/game/balance";
import { Game } from "../services/game/engine";
import { isHall, isLair } from "../services/game/floor";
import { BOSS_OF } from "../services/game/foes/bosses";
import { createFoe } from "../services/game/foes/create";
import { ABYSS_GUARDS } from "../services/game/foes/guards";
import { mindOf } from "../services/game/foes/mind";
import { barOf, isBeaten } from "../services/game/foes/state";
import { pickTraits, traitsOn } from "../services/game/foes/traits";
import { weaponOfGod } from "../services/game/gifts";
import { KINGS } from "../services/game/kings/kinds";
import { kingsIn } from "../services/game/kings/kings";
import { variantOf } from "../services/game/kings/melting";
import { seat } from "../services/game/kings/placing";
import { makeSetPiece } from "../services/game/loot";
import { CIRCLE } from "../services/game/lords/balance";
import { LORDS } from "../services/game/lords/kinds";
import { noAttributes } from "../services/game/progress";
import { raiseRival } from "../services/game/rivals/rivals";
import { canBeRival } from "../services/game/rivals/state";
import { piecesOf, SETS } from "../services/game/sets/kinds";
import { speciesIn } from "../services/game/stirring";
import { CIRCLE as QUEEN } from "../services/game/tiamat/balance";
import { wakeTiamat } from "../services/game/tiamat/fight";
import { barsOf } from "../services/game/tiamat/tiamat";
import { raiseVeteran } from "../services/game/veterans/placing";
import {
	hasBoss,
	hasSafeZone,
	isCity,
	isThreshold,
	stratumOf,
} from "../services/game/world/strata";

import type { Life } from "./lives";
import type { SkillName } from "./player";

import { wearing } from "./named";
import { Player } from "./player";
import { Traveler } from "./traveler";

/** The longest one fight goes on, in seconds, how long a king is let live and how long the rooms of a floor are walked over and over. */
const LONGEST = { fight: 400, queen: 900, farm: 120, paces: 240 } as const;

/** Where the character and the one they fight stand, in pixels. */
const APART = { hero: { x: 160, y: 160 }, foe: { x: 160, y: 80 } } as const;

/** The floor whose guard has the key to the lair of Tiamat. */
const LAIR_FLOOR = 89;

/** What one fight said. */
interface Outcome {
	won: boolean;
	seconds: number;
	wounds: number;
	/** The foes that fell, and the crystals they left. */
	fell: number;
	crystals: number;
	practice: number;
	/** The share of a life bar left, or the foes of a horde that were still to fall. */
	left: number;
	/** The most foes standing at once. */
	most: number;
	/** The calls that were cut short. */
	cut: number;
	/** The wounds the one being fought landed, against the ones of whoever came with it. */
	own: number;
}

/** What to fight with: a character, the hands that play it, and which of the fights this is. */
interface Bout {
	life: Life;
	skill: SkillName;
	turn: number;
}

/** A life whose character has a whole set on, made for the depth it reached. */
function wearingSet({ life, ...bout }: Bout, set: SetId | null): Bout {
	if (set === null) return { life, ...bout };
	let progress = structuredClone(life.progress);
	let { right } = progress.gear;
	let kind = right?.type === "weapon" ? right.weapon : weaponOfGod(progress.god);
	for (let piece of piecesOf(set)) {
		Object.assign(progress.gear, wearing(makeSetPiece(bout.turn, piece, life.depth, kind)));
	}
	return { ...bout, life: { ...life, progress } };
}

/** What a report of the sets compares: the character as it was, and with each set. */
const WORN_SETS: ReadonlyArray<SetId | null> = [null, ...SETS];

/** The floor of common rooms closest to a depth. */
function plainFloor(depth: number): number {
	let floor = depth;
	while (hasSafeZone(floor) || isCity(floor) || hasBoss(floor) || isThreshold(floor)) floor++;
	return floor;
}

/** A dungeon where a floor has something, which leaves the character as it is; null when none of many does. */
function dungeonWith(fits: (seed: number) => boolean, from: number): number | null {
	for (let seed = from; seed < from + 4000; seed++) if (fits(seed)) return seed;
	return null;
}

/** The character on a floor of some dungeon, whole, rested and with nothing waiting for the statue. */
function goTo({ life }: Bout, seed: number, floor: number): Game {
	let progress = structuredClone(life.progress);
	progress.pending = noAttributes();
	progress.opened = [];
	progress.rivals.waiting = [];
	progress.economy.stirrings = [];
	let game = new Game(seed, progress);
	game.travelTo(floor);
	return game;
}

/** The value of the crystals on the floor of some rooms and in the bag. */
function crystalsOf(game: Game, rooms: ReadonlyArray<Room>): number {
	let lying = rooms.flatMap(({ crystals }) => crystals);
	return lying.reduce((sum, { size }) => sum + CRYSTAL_VALUES[size]!, 0) + game.carried;
}

/** Somebody who stays in one fight until it is over, whose doors stay shut meanwhile. */
class Fighter extends Player {
	/** Whether the fight is over, whoever is still standing. */
	isOver: () => boolean = () => false;
	/** What happens after each step. */
	after: () => void = () => {};

	override step(controls: Partial<Controls> = {}): void {
		let { world } = this.game.room;
		if (world !== undefined) world.shut = true;
		super.step(controls);
		this.after();
	}

	override foes(): Foe[] {
		return this.isOver() ? [] : super.foes();
	}
}

/** Plays one fight until it is over, in one go, since a person does not think again from nothing every moment. */
function fight(
	game: Game,
	{ skill, turn }: Bout,
	{
		isOver,
		left,
		longest = LONGEST.fight,
		keeps = () => {},
	}: { isOver: () => boolean; left: () => number; longest?: number; keeps?: () => void },
): Outcome {
	let { room } = game;
	let [first] = room.foes;
	let counted = { wounds: 0, fell: 0, cut: 0, most: 0, own: 0 };
	let player = new Fighter(game, skill, turn * 31 + 7);
	player.isOver = isOver;
	player.after = () => {
		counted.most = Math.max(counted.most, room.foes.length);
		keeps();
		if (game.current !== room.id) throw new Error("The player left the fight");
	};
	player.onEvent = ({ kind }: GameEvent) => {
		let { lastBlow } = game;
		let isOwn = lastBlow?.by === "foe" && lastBlow.species === first?.species;
		if (kind === "wounded") counted.wounds++;
		if (kind === "wounded" && isOwn) counted.own++;
		if (kind === "fell") counted.fell++;
		if (kind === "call-cut") counted.cut++;
	};
	while (!isOver() && !player.isFallen && player.time < longest) {
		if (player.foes().length === 0) player.step();
		else player.fight(longest - player.time);
	}
	let { pending } = game.progress;
	return {
		won: isOver() && !player.isFallen,
		seconds: player.time,
		crystals: crystalsOf(game, [room]),
		practice: Object.values(pending).reduce((sum, one) => sum + one, 0),
		left: left(),
		...counted,
	};
}

/** A common room of a floor, with nobody in it, the character by its door and its doors shut. */
function ring(game: Game): Room {
	let room = game.rooms.find(({ world }) => world?.kind === "combat") ?? game.rooms[1]!;
	room.foes = [];
	game.current = room.id;
	Object.assign(game.hero, APART.hero, { facing: "up" });
	return room;
}

/** Fights one foe and whoever comes with it, until it falls. */
function duel(game: Game, bout: Bout, foe: Foe, how: { isFarm?: boolean } = {}): Outcome {
	let { room } = game;
	let isOver = () => !room.foes.includes(foe) || isBeaten(foe);
	let left = () => (isOver() ? 0 : (barOf(foe) ?? foe.life / mindOf(foe).whole));
	let { life } = foe;
	let keeps = () => {
		if (!isOver()) foe.life = Math.max(foe.life, life);
	};
	if (how.isFarm !== true) return fight(game, bout, { isOver, left });
	return fight(game, bout, { isOver, left, keeps, longest: LONGEST.farm });
}

/** The first style a king rules, or null for one that rules any. */
function homeOf(king: KingSpecies, floor: number, { progress }: Life, from: number): number {
	let home = dungeonWith((seed) => {
		let stratum = stratumOf(seed, floor, progress.world);
		if (king === "slime-king") return true;
		return kingsIn(stratum).includes(king) && isOwn(king, stratum.style);
	}, from);
	return home ?? from;
}

/** Whether a style is where a king lives, when the king has one. */
function isOwn(king: KingSpecies, style: StyleId): boolean {
	let styles = STYLE_OF[king];
	return styles === undefined || styles === style;
}

/** The style each king lives in, for the ones that have one. */
const STYLE_OF: Partial<Record<KingSpecies, StyleId>> = {
	"goblin-king": "caves",
	lich: "catacombs",
	"rat-king": "burrow",
	"wasp-queen": "garden",
	"orc-king": "fortress",
	"imp-king": "gate",
	"wight-king": "castle",
	"harpy-queen": "aerie",
	"lamia-queen": "serpents",
	"lizardman-king": "swamp",
	"oni-king": "mountain",
};

/** Fights a king with the ones that wait with it. */
function fightKing(king: KingSpecies, bout: Bout, isFarm = false): Outcome {
	let floor = plainFloor(bout.life.depth);
	let seed = homeOf(king, floor, bout.life, bout.turn * 97);
	let game = goTo(bout, seed, floor);
	let room = ring(game);
	let { style } = stratumOf(seed, floor, bout.life.progress.world);
	seat(room, king, { floor, random: createRandom(seed), at: APART.foe, style });
	return duel(game, bout, room.foes[0]!, { isFarm });
}

/** Whoever a floor has besides its common foes, to set a king against. */
const MARKS = {
	/** A champion alone, with the traits of its floor. */
	champion(game: Game, random: SeededRandom): Foe {
		let { floor, progress, seed } = game;
		let species = random.pick(namedOn(seed, progress, floor));
		let traits = pickTraits(random, species, traitsOn(floor));
		let foe = createFoe(1, species, APART.foe, { floor, strong: true, traits });
		foe.life += traits.length > 0 ? TRAITS.wounds.traits : TRAITS.wounds.plain;
		mindOf(foe).whole = foe.life;
		return foe;
	},
	/** A veteran of a species of the floor. */
	veteran(game: Game, random: SeededRandom): Foe {
		let { floor, progress, seed } = game;
		let species = random.pick(namedOn(seed, progress, floor));
		let traits = pickTraits(random, species, traitsOn(floor));
		let title = null as never;
		return raiseVeteran({ id: "one", name: "One", title, species, floor, traits }, 1, APART.foe);
	},
	/** The boss of the stratum, on the same floor. */
	boss(game: Game): Foe {
		let { floor, progress, seed } = game;
		let { id } = stratumOf(seed, floor, progress.world);
		return createFoe(1, BOSS_OF[id], APART.foe, { floor });
	},
};

/** Fights one of the dragons of the Abyss, alone, on the floor a character reached, where every one of them can be told apart. */
function fightDragon(species: GuardSpecies, bout: Bout): Outcome {
	let floor = plainFloor(bout.life.depth);
	let game = goTo(bout, bout.turn * 97 + 1, floor);
	let room = ring(game);
	let foe = createFoe(1, species, APART.foe, { floor, isFurious: bout.turn % 2 === 1 });
	room.foes = [foe];
	return duel(game, bout, foe);
}

/** Fights the lord of an element in the room of a floor, with the elementals it calls. */
function fightLord(lord: LordSpecies, bout: Bout): Outcome {
	let floor = plainFloor(bout.life.depth);
	let game = goTo(bout, bout.turn * 97 + 1, floor);
	let room = ring(game);
	let foe = createFoe(1, lord, CIRCLE, { floor, isFurious: bout.turn % 2 === 1 });
	room.foes = [foe];
	room.world!.kind = "sanctuary";
	return duel(game, bout, foe);
}

/**
 * Fights Tiamat with a character of the depth she is made as strong as, which few playthroughs of a script get to. A
 * character has to be in her lair, so the floor under it is the one of its door.
 */
function fightTiamat(bout: Bout): Outcome {
	let progress = structuredClone(bout.life.progress);
	progress.world.bosses = [{ floor: LAIR_FLOOR, day: progress.day }];
	let life = { ...bout.life, progress };
	let game = goTo({ ...bout, life }, bout.turn * 97 + 1, LAIR_FLOOR);
	let room = game.rooms.find(isLair)!;
	game.current = room.id;
	Object.assign(game.hero, { x: QUEEN.x, y: QUEEN.y + 60 }, { facing: "up" });
	wakeTiamat(
		game,
		room.world!.fixtures.find(({ kind }) => kind === "circle")!,
	);
	let tiamat = room.tiamat!;
	let floor = plainFloor(bout.life.depth);
	for (let head of tiamat.heads) {
		let { armor, life, might, mind } = createFoe(head.id, head.species, head, { floor });
		Object.assign(head, { armor, life, might });
		Object.assign(mindOf(head), { life, toughness: mind!.toughness, whole: life });
		tiamat.bar = life;
	}
	let isOver = () => tiamat.stage === "falls";
	let left = () => {
		let { bars, parts } = barsOf(tiamat);
		return bars[0]! + bars[1]! + parts.reduce((sum, one) => sum + one, 0) / parts.length;
	};
	return fight(game, bout, { isOver, left, longest: LONGEST.queen });
}

/** The species of a floor that can have a name. */
function namedOn(seed: number, progress: Progress, floor: number): FoeSpecies[] {
	return speciesIn(seed, progress)(floor).filter(canBeRival);
}

/** Fights a champion, a veteran or a boss of the floor. */
function fightMark(mark: keyof typeof MARKS, bout: Bout): Outcome {
	let floor = plainFloor(bout.life.depth);
	let game = goTo(bout, bout.turn * 97 + 1, floor);
	let room = ring(game);
	let foe = MARKS[mark](game, createRandom(`${mark}-${bout.turn}-${bout.life.seed}`));
	room.foes = [foe];
	return duel(game, bout, foe);
}

/** Fights the slime king of a slime that beat the character so many times. */
function fightCrowned(wins: number, bout: Bout): Outcome {
	let floor = plainFloor(bout.life.depth);
	let seed = bout.turn * 97 + 1;
	let game = goTo(bout, seed, floor);
	let room = ring(game);
	let { style } = stratumOf(seed, floor, bout.life.progress.world);
	let species = variantOf(style);
	let rank = Math.min(3, wins) as Rank;
	let rival = { id: "one", name: "One", species, floor, room: room.id, ...APART.foe, rank };
	let foe = raiseRival({ ...rival, traits: [], holds: { items: [], crystals: 0 } } as never, 1, {
		...APART.foe,
	});
	room.foes = [foe];
	return duel(game, bout, foe);
}

/** Fights the horde of the hall closest below a depth. */
function fightHorde(bout: Bout): Outcome {
	let floor = bout.life.depth;
	while (!hasSafeZone(floor)) floor++;
	let game = goTo(bout, bout.turn * 97 + 1, floor);
	let room = game.rooms.find(isHall)!;
	game.current = room.id;
	Object.assign(game.hero, { x: 320, y: 200 });
	let left = () => (room.horde === undefined ? 0 : room.horde.left + room.foes.length);
	return fight(game, bout, { isOver: () => room.horde === undefined, left });
}

/** Walks a floor from its stairs to the next ones, as a trip does, with a king that has taken it or without. */
function walkFloor(king: KingSpecies | null, bout: Bout, isPacing = false, tries = 0): Outcome {
	let { god, progress } = bout.life;
	let floor = plainFloor(bout.life.depth);
	let first = bout.turn * 97 + tries * 1009;
	let seed = king === null ? first + 1 : homeOf(king, floor, bout.life, first);
	let own = structuredClone(progress);
	Object.assign(own, { pending: noAttributes(), opened: [], deepest: floor });
	own.passages = [...own.passages, floor];
	own.rivals.waiting = [];
	own.economy.stirrings =
		king === null
			? []
			: [
					{
						id: "king-1",
						kind: "king",
						floor,
						species: king,
						since: own.day,
						isKnown: true,
						isPosted: true,
					},
				];
	let from = { progress: own, hands: bout.turn * 31 + 7 };
	let walker = new Traveler({ skill: bout.skill, god }, seed, from);
	let fell = 0;
	let hear = walker.onEvent;
	walker.onEvent = (event) => {
		if (event.kind === "fell") fell++;
		hear(event);
	};
	let { crystals, seconds, won, wounds } = isPacing
		? walker.paceFloor(floor, LONGEST.paces)
		: walker.crossOne(floor);
	if (!won)
		process.stderr.write(
			`WHY ${king} ${floor} ${bout.life.god}: ${walker.isFallen ? "fell" : (walker.lostWay ?? "unfinished")}\n`,
		);
	if (walker.lostWay !== null && tries < 5) return walkFloor(king, bout, isPacing, tries + 1);
	let practice = Object.values(own.pending).reduce((sum, one) => sum + one, 0);
	return { crystals, seconds, won, wounds, fell, practice, left: 0, most: 0, cut: 0, own: 0 };
}

/** The average of some numbers. */
function mean(values: ReadonlyArray<number>): number {
	return values.reduce((sum, one) => sum + one, 0) / Math.max(1, values.length);
}

/** The time a part of the fights stays below, from 0 to 1. */
function quantile(values: ReadonlyArray<number>, part: number): number {
	return [...values].sort((a, b) => a - b)[Math.floor(values.length * part)] ?? 0;
}

/** The columns of the report. */
const HEAD =
	"name depth skill won% by-god stalled p10 p50 p90 wounds own fell most cut crystals /min practice left";

/** Prints one line of what some fights said: the share won, in all and with each god, and what the rest of them cost and gave. */
function say(names: string[], all: ReadonlyArray<Outcome & { god: string }>): void {
	let won = all.filter((one) => one.won);
	let share = (some: ReadonlyArray<Outcome>) =>
		Math.round(mean(some.map((one) => (one.won ? 100 : 0))));
	let gods = [...new Set(all.map(({ god }) => god))];
	let took = (part: number) =>
		quantile(
			won.map(({ seconds }) => seconds),
			part,
		);
	let lost = all.filter((one) => !one.won);
	let numbers = [
		took(0.1),
		took(0.5),
		took(0.9),
		mean(all.map(({ wounds }) => wounds)),
		mean(all.map(({ own }) => own)),
		mean(all.map(({ fell }) => fell)),
		mean(all.map(({ most }) => most)),
		mean(all.map(({ cut }) => cut)),
		mean(all.map(({ crystals }) => crystals)),
		mean(all.map((one) => (one.crystals * 60) / one.seconds)),
		mean(all.map(({ practice }) => practice)),
		mean(lost.map(({ left }) => left)),
	];
	let cells = [
		...names,
		share(all),
		gods.map((god) => share(all.filter((one) => one.god === god))).join("/"),
		lost.filter(({ seconds }) => seconds >= LONGEST.farm).length,
		...numbers.map((value) => value.toFixed(1)),
	];
	process.stdout.write(`${cells.join("\t")}\n`);
}

/** Everything that can be fought, by the word that asks for it: the name of each one and how a fight with it goes. */
const REPORTS: Readonly<Record<string, () => [string, (bout: Bout) => Outcome][]>> = {
	kings: () => KINGS.map((king) => [king, (bout) => fightKing(king, bout)]),
	marks: () =>
		(Object.keys(MARKS) as (keyof typeof MARKS)[]).map((mark) => [
			mark,
			(bout) => fightMark(mark, bout),
		]),
	dragons: () => ABYSS_GUARDS.map((dragon) => [dragon, (bout) => fightDragon(dragon, bout)]),
	lords: () => LORDS.map((lord) => [lord, (bout) => fightLord(lord, bout)]),
	tiamat: () => [["tiamat", fightTiamat]],
	hordes: () => [["horde", fightHorde]],
	"set-floors": () =>
		WORN_SETS.map((set) => [set ?? "none", (bout) => walkFloor(null, wearingSet(bout, set))]),
	"set-kings": () =>
		WORN_SETS.map((set) => [
			set ?? "none",
			(bout) => fightKing(KINGS[bout.turn % KINGS.length]!, wearingSet(bout, set)),
		]),
	farm: () => KINGS.map((king) => [king, (bout) => fightKing(king, bout, true)]),
	rivals: () => [1, 3, 5].map((wins) => [`rival-${wins}`, (bout) => fightCrowned(wins, bout)]),
	paces: () => KINGS.map((king) => [king, (bout) => walkFloor(king, bout, true)]),
	floors: () => [
		["free", (bout) => walkFloor(null, bout)],
		...KINGS.map((king): [string, (bout: Bout) => Outcome] => [
			king,
			(bout) => walkFloor(king, bout),
		]),
	],
};

/** Fights what the command asks for, a line for each name, depth and way of playing. */
function main(): void {
	let { values } = parseArgs({
		options: {
			lives: { type: "string" },
			of: { type: "string", default: "kings" },
			only: { type: "string" },
			depths: { type: "string", default: "5,35,65" },
			skills: { type: "string", default: "clumsy,average,careful" },
			gods: { type: "string", default: "tyr,neith,hecate" },
			fights: { type: "string", default: "12" },
		},
	});
	let folder = values.lives!;
	let lives = readdirSync(folder)
		.filter((name) => name.endsWith(".json"))
		.map((name) => JSON.parse(readFileSync(`${folder}/${name}`, "utf8")) as Life);
	let only = values.only?.split(",");
	process.stdout.write(`${HEAD.replaceAll(" ", "\t")}\n`);
	for (let [name, play] of REPORTS[values.of]!()) {
		if (only?.includes(name) === false) continue;
		for (let depth of values.depths.split(",").map(Number)) {
			for (let skill of values.skills.split(",") as SkillName[]) {
				let all = values.gods.split(",").flatMap((god) => {
					let mine = lives.filter((life) => life.depth === depth && life.god === god);
					let turns = mine.length === 0 ? 0 : Number(values.fights);
					return Array.from({ length: turns }, (_, turn) => {
						return { ...play({ life: mine[turn % mine.length]!, skill, turn }), god };
					});
				});
				say([name, String(depth), skill], all);
			}
		}
	}
}

if (import.meta.main) main();
