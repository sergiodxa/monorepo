#!/usr/bin/env bun
/**
 * Plays many playthroughs at once and prints what they say about the balance: each trip, each floor,
 * the money, the weapons, the gods and the ways to play them. Run it with `bun app/test/balance.ts [trips|weapons|hands|gods|starts|levels|allies|illusion|mages|books|named|ambush|spells|lives|ways|branches|company|belts]`, and
 * try a number first with `--set DEPTH.power=0.05`, `--set world:FLOOR.first=9` or `--learns 0.5`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import type { StartLevel } from "../services/game/gods";
import type { GuildmateId } from "../services/game/guildmates/cast";
import type { SpellId, SpellRank } from "../services/game/magic/spells";
import type { GodId, PotionKind, UniqueId, WeaponKind } from "../services/game/types";

import * as COMPANY from "../services/game/allies/balance";
import { ALLIES } from "../services/game/allies/kinds/index";
import * as BALANCE from "../services/game/balance";
import * as MATES from "../services/game/companions/balance";
import * as ECONOMY from "../services/game/economy/balance";
import { tripEarnings } from "../services/game/economy/expedition";
import * as GROWTH from "../services/game/growth/balance";
import { GUILDMATES } from "../services/game/guildmates/cast";
import * as MAGIC from "../services/game/magic/balance";
import { SHAPES } from "../services/game/magic/branches/index";
import { SPELLBOOK } from "../services/game/magic/spells";
import * as REQUESTS from "../services/game/requests/balance";
import { BELT } from "../services/game/styles/bronze/belts";
import { STYLES } from "../services/game/styles/index";
import { WEBS } from "../services/game/styles/loom/webs";
import { PUFFS } from "../services/game/styles/marsh/puffs";
import { CART } from "../services/game/styles/mine/rails";
import { MONSTERS } from "../services/game/styles/monsters";
import { POOLS } from "../services/game/styles/reef/pools";
import { JET } from "../services/game/styles/rivers/jets";
import { FLOOD } from "../services/game/styles/temple/basin";
import { GODS, UNIQUES } from "../services/game/types";
import * as VETERANS from "../services/game/veterans/balance";
import * as WORLD from "../services/game/world/balance";

import type { SkillName } from "./player";
import type { FloorRecord, Holding, Person, TripRecord } from "./traveler";

/** What to play again of a playthrough: before which trips, with which belts, and by how many pairs of hands. */
interface Again {
	before: ReadonlyArray<number>;
	belts: ReadonlyArray<NonNullable<Person["belt"]>>;
	hands: number;
}

/** One person and the seeds they play. */
interface Batch {
	person: Person;
	seeds: number[];
	trips: number;
	/** The score of every attribute, for a trial with equal characters; missing in a playthrough. */
	score?: number;
	/** How many levels an equal character has behind, each with a layer of attributes like a player's. */
	levels?: number;
	/** Numbers of the balance files to replace, by their path. */
	changes: string[];
	/** Multiplies the experience of every deed. */
	learns: number;
	/** The trips to play again from the same morning, and with what belts; each belt answers with its own trips. */
	again?: Again;
	/** The floor where the first trip turns back; without one, the plan of a first trip decides. */
	until?: number;
}

/** What a batch answers: the trips of each playthrough. */
type Played = TripRecord[][];

/** The people who play. */
const PEOPLE: ReadonlyArray<SkillName> = ["careful", "average", "clumsy"];

/** What a level leaves behind in each attribute for a character of a trial past the first one. */
const LAYER_SCORE = 250;

/** The weapons, the one the others are measured against first. */
const WEAPONS: ReadonlyArray<WeaponKind> = [
	"long-sword",
	"dagger",
	"short-sword",
	"heavy-sword",
	"hammer",
	"spear",
	"bow",
	"cestus",
	"staff",
	"scepter",
	"trident",
	"sling",
	"chakram",
];

/** What somebody holds, whoever they are. */
type Hands = Omit<Person, "gems" | "god" | "skill">;

/** What the two hands hold in the report of hands, the starting gear first. */
const PAIRS: ReadonlyArray<Hands> = [
	{ weapon: "long-sword" },
	{ weapon: "long-sword", other: null },
	{ weapon: "long-sword", other: "dagger" },
	{ weapon: "short-sword" },
	{ weapon: "short-sword", other: null },
	{ weapon: "short-sword", other: "short-sword" },
	{ weapon: "dagger" },
	{ weapon: "dagger", other: null },
	{ weapon: "dagger", other: "dagger" },
	{ weapon: "staff" },
	{ weapon: "scepter" },
	{ weapon: "scepter", other: "book" },
	{ weapon: "scepter", other: "orb" },
	{ weapon: "scepter", other: "skull" },
];

/** What somebody holds, from the right hand to the left. */
function nameOf({ isSwapped, other = "shield", weapon }: Hands): string {
	if (weapon !== undefined && BALANCE.WEAPONS[weapon].hands === 2) return weapon;
	let beside = other ?? "nothing";
	return (isSwapped ? [beside, weapon] : [weapon, beside]).join(" + ");
}

/** The seeds each process plays before it takes the next batch. */
const BATCH = 10;

/** Writes a line of the report. */
function say(line = ""): void {
	process.stdout.write(`${line}\n`);
}

/** The numbers of the details, by the name of each. */
const DETAILS = { BELT, CART, FLOOD, JET, POOLS, PUFFS, WEBS };

/**
 * The files with numbers, by the word that goes before a path; none for the main one. The noise loads the
 * weapons, which copy their numbers as they load, so it waits in {@link change} for the other files.
 */
const FILES: Record<string, object> = {
	main: BALANCE,
	economy: ECONOMY,
	growth: GROWTH,
	magic: { ...MAGIC, ...SHAPES, SPELLBOOK },
	allies: { ...COMPANY, ALLIES },
	mates: MATES,
	requests: REQUESTS,
	veterans: VETERANS,
	world: WORLD,
	styles: { ...MONSTERS, ...DETAILS },
};

/** What `--set plain` asks for: every floor as its stratum was before the styles, for the measures against them. */
const PLAINLY = "plain";

/** Takes the monsters and the detail away from every style. */
function undress(): void {
	for (let style of Object.values(STYLES)) Object.assign(style, { parties: [], lay: undefined });
}

/** Replaces numbers of the balance, before anything reads them. */
async function change(changes: ReadonlyArray<string>): Promise<void> {
	let isNoise = (one: string) => one.startsWith("noise:");
	for (let one of [...changes].sort((a, b) => Number(isNoise(a)) - Number(isNoise(b)))) {
		if (one === PLAINLY) {
			undress();
			continue;
		}
		if (isNoise(one)) FILES.noise = await import("../services/game/weapons/noise");
		let [path = "", value = ""] = one.split("=");
		let keys = (path.includes(":") ? path : `main:${path}`).split(/[.:]/);
		let last = keys.pop()!;
		let holder = keys.reduce<Record<string, unknown>>(
			(at, key) => at[key] as Record<string, unknown>,
			FILES,
		);
		if (keys.length < 2 || typeof holder?.[last] !== "number" || Number.isNaN(Number(value))) {
			throw new TypeError(`${path} is not a number inside an object of a balance file`);
		}
		holder[last] = Number(value);
	}
}

/** Plays a batch from start to end. The players load after the numbers have changed. */
async function play({
	again,
	changes,
	learns,
	levels = 0,
	person,
	score,
	seeds,
	trips,
	until,
}: Batch): Promise<Played> {
	await change(changes);
	let { FIRST, FREELY, Traveler, TRIAL } = await import("./traveler");
	return seeds.map((seed) => {
		let traveler = new Traveler(person, seed * 7919);
		let { game } = traveler;
		let train = game.train.bind(game);
		game.train = (attribute, amount, foe) => train(attribute, amount * learns, foe);
		let { attributes } = traveler.game.progress;
		if (until !== undefined) return [traveler.trip({ seconds: Infinity, floor: until })];
		if (score !== undefined) {
			for (let name of Object.keys(attributes)) attributes[name as keyof typeof attributes] = score;
			let layer = { ...attributes };
			for (let name of Object.keys(layer)) layer[name as keyof typeof layer] = LAYER_SCORE;
			for (let index = 0; index < levels; index++) game.progress.growth.layers.push({ ...layer });
			if (person.belt !== undefined) traveler.stock();
			return [traveler.trip(TRIAL)];
		}
		let played: TripRecord[] = [];
		let answers: TripRecord[] = [];
		for (let index = 0; index < trips; index++) {
			if (again?.before.includes(index + 1) === true) {
				let morning = structuredClone(game.progress);
				for (let hands = 1; hands <= again.hands; hands++) {
					for (let belt of again.belts) {
						let from = { progress: structuredClone(morning), hands: seed * 7919 + hands };
						let other = new Traveler({ ...person, belt }, seed * 7919, from);
						other.stock();
						answers.push({ ...other.trip(), before: morning.deepest });
					}
				}
			}
			played.push(traveler.trip(index === 0 ? FIRST : FREELY));
			if (played.at(-1)!.stuck !== null) break;
		}
		if (again !== undefined) return answers;
		return played;
	});
}

/** Has another process play a batch. */
function playApart(batch: Batch): Promise<Played> {
	return new Promise((resolve, reject) => {
		let child = spawn(process.execPath, [fileURLToPath(import.meta.url), "worker"], {
			stdio: ["pipe", "pipe", "inherit"],
		});
		let answer = "";
		child.stdout.on("data", (chunk: Buffer) => {
			answer += chunk.toString();
		});
		child.on("close", (code) => {
			if (code === 0) resolve(JSON.parse(answer) as Played);
			else reject(new Error(`A player left with code ${code}`));
		});
		child.stdin.end(JSON.stringify(batch));
	});
}

/** Plays a group of playthroughs in several processes, and answers them in the order of their seeds. */
async function playAll(groups: Omit<Batch, "seeds">[], seeds: number, jobs: number) {
	let batches = groups.flatMap((group, index) => {
		let starts = Array.from({ length: Math.ceil(seeds / BATCH) }, (_, place) => place * BATCH);
		return starts.map((start) => ({
			index,
			batch: {
				...group,
				seeds: Array.from(
					{ length: Math.min(BATCH, seeds - start) },
					(_, place) => start + place + 1,
				),
			},
		}));
	});
	let answers: Played[] = Array.from({ length: batches.length }, () => []);
	let next = 0;
	/** Takes batches until none is left. */
	async function work(): Promise<void> {
		while (next < batches.length) {
			let place = next++;
			answers[place] = await playApart(batches[place]!.batch);
		}
	}
	await Promise.all(Array.from({ length: jobs }, work));
	return groups.map((_, index) => answers.filter((_, at) => batches[at]!.index === index).flat());
}

/** The average of some numbers, or zero without any. */
function mean(values: ReadonlyArray<number>): number {
	return values.length === 0 ? 0 : values.reduce((sum, one) => sum + one, 0) / values.length;
}

/** The middle of some numbers, or zero without any. */
function middle(values: ReadonlyArray<number>): number {
	return [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;
}

/** Prints rows in columns, the first one to the left. */
function table(
	head: ReadonlyArray<string>,
	rows: ReadonlyArray<ReadonlyArray<string | number>>,
): void {
	let lines = [head, ...rows].map((row) => row.map(String));
	let widths = head.map((_, column) => Math.max(...lines.map((line) => line[column]!.length)));
	for (let line of lines) {
		let cells = line.map((cell, column) =>
			column === 0 ? cell.padEnd(widths[column]!) : cell.padStart(widths[column]!),
		);
		say(`  ${cells.join("  ")}`);
	}
}

/** The coins a trip brought. */
function earned({ chests, crystals, items, jobs }: TripRecord): number {
	return chests + crystals + items + jobs;
}

/** The letters of the attributes, from the average of their scores. */
async function lettersOf(trips: ReadonlyArray<TripRecord>): Promise<string> {
	let { letterFor } = await import("../services/game/progress");
	let names = Object.keys(trips[0]?.attributes ?? {}) as (keyof TripRecord["attributes"])[];
	return names
		.map((name) => letterFor(mean(trips.map(({ attributes }) => attributes[name]))))
		.join("");
}

/** Prints every trip of some playthroughs, one line for each place in the playthrough. */
async function sayTrips(played: Played): Promise<void> {
	let longest = Math.max(...played.map((trips) => trips.length));
	let rows: (string | number)[][] = [];
	for (let index = 0; index < longest; index++) {
		let trips = played.flatMap((one) => one[index] ?? []);
		let income = mean(trips.map(earned));
		let upkeep = mean(trips.map(({ potions, repairs }) => potions + repairs));
		let share = (part: (trip: TripRecord) => number) =>
			`${Math.round((100 * mean(trips.map(part))) / Math.max(1, income))}%`;
		rows.push([
			index + 1,
			(mean(trips.map(({ below }) => below)) / 60).toFixed(1),
			middle(trips.map(({ deepest }) => deepest)),
			`${Math.round(100 * mean(trips.map(({ fell }) => (fell ? 1 : 0))))}%`,
			mean(trips.map(({ floors }) => floors.reduce((sum, one) => sum + one.wounds, 0))).toFixed(1),
			Math.round(income),
			`${Math.round(100 * mean(trips.map((trip) => earned(trip) / tripEarnings(trip.deepest))))}%`,
			share(({ crystals }) => crystals),
			share(({ jobs }) => jobs),
			share(({ chests, items }) => chests + items),
			`${Math.round((100 * upkeep) / Math.max(1, income))}%`,
			Math.round(middle(trips.map(({ coins }) => coins))),
			await lettersOf(trips),
			mean(trips.map(({ gems }) => gems)).toFixed(2),
			Math.round(mean(trips.map(({ reputation }) => reputation))),
			mean(trips.map(({ level }) => level)).toFixed(1),
		]);
	}
	table(
		"trip min floor falls wounds earns expected crystals jobs finds upkeep coins SEDAM gems fame level".split(
			" ",
		),
		rows,
	);
}

/** Prints what every floor took and gave, for each time somebody walked it. */
function sayFloors(played: Played): void {
	let byFloor = new Map<number, FloorRecord[]>();
	for (let record of played.flat().flatMap(({ floors }) => floors)) {
		byFloor.set(record.floor, [...(byFloor.get(record.floor) ?? []), record]);
	}
	let rows = [...byFloor]
		.sort(([a], [b]) => a - b)
		.map(([floor, visits]) => [
			floor,
			visits.length,
			mean(visits.map(({ seconds }) => seconds)).toFixed(0),
			mean(visits.map(({ wounds }) => wounds)).toFixed(2),
			`${Math.round(100 * mean(visits.map(({ falls }) => falls)))}%`,
			Math.round(
				mean(visits.map(({ crystals, finds }) => crystals * BALANCE.CRYSTAL_PRICE + finds)),
			),
			Math.round(mean(visits.map(({ wear }) => wear))),
		]);
	table(["floor", "visits", "seconds", "wounds", "falls", "coins", "wear"], rows);
}

/** Prints when half of the playthroughs reach something, among those that do. */
function sayWhen(label: string, played: Played, isReached: (trip: TripRecord) => boolean): void {
	let when = played.map((trips) => trips.findIndex(isReached) + 1).filter((trip) => trip > 0);
	let share = Math.round((100 * when.length) / played.length);
	say(`  ${label}: ${when.length === 0 ? "nobody" : `trip ${middle(when)}, ${share}% of them`}`);
}

/** Prints when the playthroughs pass each step on the way to the next level. */
function sayGrowth(played: Played): void {
	let { MISSION_SCORE } = GROWTH;
	sayWhen(`an attribute at ${MISSION_SCORE}`, played, ({ attributes, level }) => {
		return level > 1 || Object.values(attributes).some((score) => score >= MISSION_SCORE);
	});
	sayWhen("the mission accepted", played, ({ level, mission }) => {
		return level > 1 || mission === "taken" || mission === "won";
	});
	for (let level of [2, 3, 4, 5, 6]) {
		if (level > 2 && !played.flat().some((trip) => trip.level >= level)) break;
		sayWhen(`level ${level}`, played, (trip) => trip.level >= level);
	}
	for (let floor of [15, 30, 45, 60, 75]) {
		if (floor > 15 && !played.flat().some(({ deepest }) => deepest >= floor)) break;
		sayWhen(`floor ${floor}`, played, ({ deepest }) => deepest >= floor);
		sayWhen("the boss before it", played, ({ bosses }) => bosses.includes(floor - 1));
	}
	let gifts = played[0]?.[0]?.spells ?? 0;
	sayWhen("the first grimoire", played, ({ spells }) => spells > gifts);
	let last = played.flatMap((trips) => trips.at(-1) ?? []);
	let feats = mean(last.filter(({ level }) => level === 1).map((trip) => trip.feats));
	let losses = mean(last.map((trip) => trip.losses));
	say(`  at the end: ${feats.toFixed(1)} feats on level 1, ${losses.toFixed(1)} missions lost`);
}

/** Prints the playthroughs the script could not go on with. */
function sayStuck(played: Played): void {
	let stuck = played.flat().flatMap(({ stuck: why }) => why ?? []);
	if (stuck.length > 0) say(`  stopped early: ${stuck.length}, such as "${stuck[0]}"`);
}

/** What the command was asked. */
interface Options {
	seeds: number;
	trips: number;
	jobs: number;
	changes: string[];
	learns: number;
	/** The weapon of the playthroughs; the report of gods gives each god's own without one. */
	weapon: WeaponKind | undefined;
	/** What everybody does with the gems, in the report of trips. */
	gems: NonNullable<Person["gems"]>;
	/** Whether everybody buys grimoires too, in the report of books. */
	buys: boolean;
	/** Whether the spells of the forge wait for the floor where their grimoires begin, in its report. */
	finds: boolean;
	/** The people and the gods that play, of the ones each report asks for. */
	people: ReadonlyArray<SkillName>;
	gods: ReadonlyArray<GodId>;
	/** The people of the reports about gods, whose gods \`people\` cannot name. */
	skills: ReadonlyArray<SkillName>;
	/** Where the report of lives writes every trip, before the name of who plays; nowhere without it. */
	save: string | undefined;
	/** The level of the spells of the one stage to play in the report of allies; every stage without it. */
	stage: number | undefined;
	/** The ranks of the report of spells, every one unless told which. */
	ranks: ReadonlyArray<keyof typeof RANK_STAGES>;
	/** The pieces with a name to try, every one unless told which. */
	pieces: ReadonlyArray<UniqueId>;
	/** The companions of the report of company: how many each group hires, and the ones they always go with. */
	company: ReadonlyArray<number>;
	/** The belts of the report of belts, by their name in {@link FILLED}. */
	belts: ReadonlyArray<string>;
	/** The trips of a playthrough to play again with each belt. */
	again: ReadonlyArray<number>;
	mates: ReadonlyArray<GuildmateId>;
	/** Whether they do what the town asks for and take neighbors down, in the report of company. */
	helps: boolean;
	escorts: boolean;
	/** The spells everybody knows from the first day, in the report of company. */
	spells: ReadonlyArray<SpellId>;
}

/** Whole playthroughs of each person with the long sword. */
async function reportTrips({
	people,
	changes,
	jobs,
	learns,
	seeds,
	trips,
	weapon = "long-sword",
	gems,
}: Options): Promise<void> {
	let groups = people.map((skill) => ({
		person: { skill, weapon, god: "tyr", gems } as const,
		trips,
		changes,
		learns,
	}));
	let all = await playAll(groups, seeds, jobs);
	for (let [index, played] of all.entries()) {
		say(`\n== ${people[index]}, ${weapon}, Tyr, ${played.length} playthroughs`);
		await sayTrips(played);
		sayFloors(played);
		sayGrowth(played);
		sayStuck(played);
	}
}

/** Every weapon with equal characters and whole gear, down until they fall. */
async function reportWeapons(options: Options): Promise<void> {
	await compare(
		WEAPONS.map((weapon) => ({ weapon })),
		options,
	);
}

/** The playthroughs of each person with a shield, with nothing and with a second weapon beside theirs. */
async function reportHands(options: Options): Promise<void> {
	let { changes, jobs, learns, people, seeds, trips } = options;
	for (let skill of people) {
		let groups = PAIRS.map((hands) => ({
			person: { skill, god: "tyr", ...hands } as const,
			trips,
			changes,
			learns,
		}));
		let all = await playAll(groups, seeds, jobs);
		say(`\n== ${skill}, ${seeds} playthroughs of ${trips} trips with each`);
		table(
			["hands", "floor", "falls", "wounds a floor", "seconds a floor"],
			all.map((played, index) => {
				let runs = played.flat();
				let floors = runs.flatMap((run) => run.floors);
				let whole = floors.filter(({ falls }) => falls === 0);
				return [
					nameOf(PAIRS[index]!),
					mean(runs.map(({ deepest }) => deepest)).toFixed(1),
					`${Math.round(100 * mean(runs.map(({ fell }) => (fell ? 1 : 0))))}%`,
					mean(floors.map(({ wounds }) => wounds)).toFixed(2),
					mean(whole.map(({ seconds }) => seconds)).toFixed(0),
				];
			}),
		);
		sayStuck(all.flat());
	}
}

/** Sends people who differ only in what they hold down until they fall, against the first of them. */
async function compare(
	holds: ReadonlyArray<Hands>,
	{ changes, jobs, learns, seeds }: Options,
): Promise<void> {
	for (let score of [0, 300]) {
		let groups = holds.map((hands) => ({
			person: { skill: "average", god: "tyr", ...hands } as const,
			trips: 1,
			score,
			changes,
			learns,
		}));
		let all = await playAll(groups, seeds, jobs);
		let figures = all.map((played) => {
			let runs = played.flat();
			let floors = runs.flatMap((run) => run.floors.filter(({ falls }) => falls === 0));
			let depth = mean(runs.map(({ deepest }) => deepest));
			let early = floors.filter(({ floor }) => floor <= 3);
			return { depth, seconds: mean(early.map(({ seconds }) => seconds)), runs };
		});
		let [first] = figures;
		say(`\n== average, every attribute at ${score}, ${seeds} runs of each weapon`);
		table(
			["hands", "floor", "against first", "seconds a floor", "against first"],
			figures.map(({ depth, seconds }, index) => [
				nameOf(holds[index]!),
				depth.toFixed(1),
				`${Math.round((100 * depth) / first!.depth - 100)}%`,
				seconds.toFixed(0),
				`${Math.round((100 * seconds) / first!.seconds - 100)}%`,
			]),
		);
		sayStuck(all.flat());
	}
}

/** The trips after which a playthrough is looked at. */
const MARKS = [5, 12, 25] as const;

/** Somebody of a table of playthroughs, by the name of their row. */
interface Row {
	name: string;
	person: Person;
}

/** How much some numbers differ from each other: the square root of their variance. */
function spreadOf(values: ReadonlyArray<number>): number {
	let average = mean(values);
	return Math.sqrt(mean(values.map((value) => (value - average) ** 2)));
}

/** The first trip of a playthrough that reaches a floor, or infinity when none does. */
function tripTo(trips: ReadonlyArray<TripRecord>, floor: number): number {
	let index = trips.findIndex(({ deepest }) => deepest >= floor);
	return index === -1 ? Infinity : index + 1;
}

/** Plays whole lives of some people and prints how far each gets, what they earn and how often they fall. */
async function sayLives(
	rows: ReadonlyArray<Row>,
	{ changes, jobs, learns, seeds, trips }: Options,
): Promise<Played[]> {
	let groups = rows.map(({ person }) => ({ person, trips, changes, learns }));
	let all = await playAll(groups, seeds, jobs);
	let marks = MARKS.filter((trip) => trip <= trips);
	table(
		[
			"who",
			"to floor 5",
			...marks.map((trip) => `floor by ${trip}`),
			"spread",
			"level",
			"falls",
			"a trip earns",
			"min a trip",
			"wounds a floor",
			"stuck",
		],
		all.map((played, index) => {
			let runs = played.flat();
			let depths = depthBy(played, trips);
			let last = played.flatMap((one) => one.at(-1) ?? []);
			let to = quantile(
				played.map((one) => tripTo(one, 5)),
				0.5,
			);
			return [
				rows[index]!.name,
				to === Infinity ? "never" : to,
				...marks.map((trip) => withError(depthBy(played, trip))),
				spreadOf(depths).toFixed(1),
				mean(last.map(({ level }) => level)).toFixed(1),
				`${Math.round(100 * mean(runs.map(({ fell }) => (fell ? 1 : 0))))}%`,
				Math.round(mean(runs.map(earned))),
				(mean(runs.map(({ below }) => below)) / 60).toFixed(1),
				mean(runs.flatMap(({ floors }) => floors.map(({ wounds }) => wounds))).toFixed(2),
				last.filter(({ stuck }) => stuck !== null).length,
			];
		}),
	);
	sayStuck(all.flat());
	return all;
}

/** The middle time below, in minutes, of those who did something, with how many of the ones who tried. */
function sayMinutes(seconds: ReadonlyArray<number>, tried: number): string {
	if (tried === 0) return "-";
	let times = [...seconds, ...Array.from({ length: tried - seconds.length }, () => Infinity)];
	let half = quantile(times, 0.5);
	let share = Math.round((100 * seconds.length) / tried);
	return `${half === Infinity ? "over" : (half / 60).toFixed(0)} (${share}% of ${tried})`;
}

/** Prints how long each god's followers need below for what every level asks for. */
function sayDemands(rows: ReadonlyArray<Row>, all: ReadonlyArray<Played>): void {
	for (let level of [1, 2, 3]) {
		say(`\n   level ${level}: minutes below for half of them, since the level began`);
		table(
			["who", "an attribute at D", "the feat", "the mission after both", "tries lost"],
			all.map((played, index) => {
				let lives = played.filter((trips) => trips.some((trip) => trip.level >= level));
				let done = lives.flatMap((trips) => {
					let marks = trips.flatMap(({ milestones }) => milestones);
					let at = (kind: string) => marks.find((one) => one.level === level && one.kind === kind);
					return [{ score: at("score"), feat: at("feat"), mission: at("mission") }];
				});
				let ready = done.filter(({ feat, score }) => feat !== undefined && score !== undefined);
				let won = ready.filter(({ mission }) => mission !== undefined);
				let after = won.map(({ feat, mission, score }) => {
					return mission!.seconds - Math.max(feat!.seconds, score!.seconds);
				});
				return [
					rows[index]!.name,
					sayMinutes(
						done.flatMap(({ score }) => score?.seconds ?? []),
						lives.length,
					),
					sayMinutes(
						done.flatMap(({ feat }) => feat?.seconds ?? []),
						lives.length,
					),
					sayMinutes(after, ready.length),
					mean(won.map(({ mission }) => mission!.tries)).toFixed(1),
				];
			}),
		);
	}
	let feats = new Map<string, number[]>();
	for (let { feat, kind, level, seconds } of all.flat(2).flatMap((trip) => trip.milestones)) {
		if (kind !== "feat" || level === 1) continue;
		let name = `${feat}`;
		feats.set(name, [...(feats.get(name) ?? []), seconds]);
	}
	say("\n   the feats done past level 1, in minutes below for half of them");
	table(
		["feat", "minutes", "times"],
		[...feats].map(([name, seconds]) => [name, (middle(seconds) / 60).toFixed(1), seconds.length]),
	);
}

/** The trips a curve is drawn at. */
const CURVE = [1, 3, 5, 8, 12, 16, 20, 25] as const;

/**
 * Prints how deep each god's followers have been by each trip against the god in the middle at that trip,
 * from when they stay level with it, and how many times they had fallen by then.
 */
function sayCurves(rows: ReadonlyArray<Row>, all: ReadonlyArray<Played>, trips: number): void {
	let count = Array.from({ length: trips }, (_, index) => index + 1);
	let depths = all.map((played) => count.map((trip) => mean(depthBy(played, trip))));
	let middles = count.map((_, index) => middle(depths.map((depth) => depth[index]!)));
	let marks = CURVE.filter((trip) => trip <= trips);
	say("\n   the deepest floor by each trip, against the god in the middle");
	table(
		["who", ...marks.map((trip) => `by ${trip}`), "level from trip", "falls by then", "falls by 5"],
		all.map((played, index) => {
			let depth = depths[index]!;
			let behind = count.filter((trip) => depth[trip - 1]! < middles[trip - 1]!);
			let from = (behind.at(-1) ?? 0) + 1;
			let fallsBy = (trip: number) => {
				return mean(played.map((one) => one.slice(0, trip).filter(({ fell }) => fell).length));
			};
			return [
				rows[index]!.name,
				...marks.map((trip) => {
					let share = Math.round((100 * depth[trip - 1]!) / middles[trip - 1]! - 100);
					return `${share > 0 ? "+" : ""}${share}%`;
				}),
				from > trips ? "never" : from,
				from > trips ? "-" : fallsBy(from).toFixed(1),
				fallsBy(5).toFixed(1),
			];
		}),
	);
	say(
		`   the middle: ${marks.map((trip) => `${middles[trip - 1]!.toFixed(1)} by ${trip}`).join(", ")}`,
	);
}

/** Whole lives with the gift of each god, for each person, and how long what their god asks for takes. */
async function reportLives(options: Options): Promise<void> {
	for (let skill of options.skills) {
		say(`\n== ${skill}, ${options.seeds} playthroughs of ${options.trips} trips with each god`);
		let rows = options.gods.map((god) => ({ name: god, person: { skill, god } }));
		let all = await sayLives(rows, options);
		sayCurves(rows, all, options.trips);
		sayDemands(rows, all);
		if (options.save !== undefined) {
			await writeFile(`${options.save}-${skill}.json`, JSON.stringify(all));
		}
	}
}

/** The coins a trip left once the town, whoever came along and what broke were paid. */
function kept(trip: TripRecord): number {
	let asked = trip.requests.reduce((sum, { end, pay }) => sum + (end === "paid" ? pay : 0), 0);
	return earned(trip) + asked - trip.advance - trip.repairs - trip.potions;
}

/** Prints how much fighting there was with company, and what it was made of. */
function sayTeams(rows: ReadonlyArray<Row>, all: ReadonlyArray<Played>): void {
	say("\n   the fight with company");
	table(
		"who|s by opening|used|team blows|their harm|their kills|knelt a trip|at the reach|hurt|floors a trip|escorts done".split(
			"|",
		),
		all.map((played, index) => {
			let joined = played
				.flatMap((trips) =>
					trips.map((trip, place) => ({
						trip,
						reach: Math.max(0, ...trips.slice(0, place).map(({ deepest }) => deepest)),
					})),
				)
				.filter(({ trip }) => trip.floors.some(({ team }) => team.joined > 0));
			let floors = joined.flatMap(({ reach, trip }) =>
				trip.floors.map((one) => ({ ...one, isReach: one.floor >= reach })),
			);
			let sum = (pick: (team: TripRecord["floors"][number]["team"]) => number, from = floors) =>
				from.reduce((total, { team }) => total + pick(team), 0);
			let harm = sum((team) => team.hero + team.allies + team.mates);
			let part = (value: number, of: number) =>
				`${((100 * value) / Math.max(1e-9, of)).toFixed(1)}%`;
			let people = sum(({ joined }) => joined);
			let ends = played.flat().flatMap(({ requests }) => requests);
			let escorts = ends.filter(({ kind }) => kind === "escort");
			return [
				rows[index]!.name,
				(sum(({ beside }) => beside) / sum(({ openings }) => openings)).toFixed(1),
				part(
					sum(({ blows }) => blows),
					sum(({ openings }) => openings),
				),
				part(
					sum(({ team }) => team),
					harm,
				),
				part(
					sum(({ mates }) => mates),
					harm,
				),
				part(
					sum(({ beatenByMates }) => beatenByMates),
					sum((team) => team.beaten + team.beatenByMates),
				),
				(sum(({ knelt }) => knelt) / people).toFixed(2),
				(
					sum(
						({ knelt }) => knelt,
						floors.filter(({ isReach }) => isReach),
					) / people
				).toFixed(2),
				part(
					sum(({ hurt }) => hurt),
					people,
				),
				mean(joined.map(({ trip }) => trip.floors.length)).toFixed(1),
				`${part(escorts.filter(({ end }) => end === "paid").length, escorts.length)} of ${escorts.length}`,
			];
		}),
	);
	say("\n   coins kept by each trip, once everybody is paid, from trip 2 to 10 and from 11 on");
	table(
		["who", "2 to 10", "11 on", "advance of it", "for requests"],
		all.map((played, index) => {
			let early = played.flatMap((trips) => trips.slice(1, 10));
			let late = played.flatMap((trips) => trips.slice(10));
			let runs = played.flat();
			let asked = runs.flatMap(({ requests }) => requests).filter(({ end }) => end === "paid");
			return [
				rows[index]!.name,
				Math.round(mean(early.map(kept))),
				Math.round(mean(late.map(kept))),
				`${Math.round((100 * mean(runs.map(({ advance }) => advance))) / mean(runs.map(earned)))}%`,
				Math.round(asked.reduce((sum, { pay }) => sum + pay, 0) / Math.max(1, runs.length)),
			];
		}),
	);
}

/** Whole lives of each god alone and with companions hired at the Guild, who may be named. */
async function reportCompany(options: Options): Promise<void> {
	let { company, escorts, helps, mates, spells } = options;
	for (let god of options.gods) {
		say(`\n== ${god}, average, ${options.seeds} playthroughs of ${options.trips} trips`);
		let rows = company.map((count) => ({
			name: `${count} hired`,
			person: {
				skill: "average" as const,
				god,
				company: count,
				...(mates.length > 0 && { mates: mates.slice(0, count) }),
				...(spells.length > 0 && { spells: { ids: [...spells], level: 2 } }),
				helps,
				escorts,
			},
		}));
		let all = await sayLives(rows, options);
		sayTeams(rows, all);
		if (options.save !== undefined)
			await writeFile(`${options.save}-${god}.json`, JSON.stringify(all));
	}
}

/** The belts somebody fills, by what they carry besides potions to heal. */
const FILLED: Readonly<Record<string, NonNullable<Person["belt"]>>> = {
	healing: {},
	"mana-1": { mana: 1 },
	"mana-2": { mana: 2 },
	"stamina-1": { stamina: 1 },
	"stamina-2": { stamina: 2 },
	"one-each": { mana: 1, stamina: 1 },
};

/** Prints what was drunk from each belt, and how long the spells were out of reach. */
function sayBelts(rows: ReadonlyArray<Row>, all: ReadonlyArray<Played>): void {
	say("\n   what was drunk on each trip");
	table(
		[
			"belt",
			"healing",
			"mana",
			"stamina",
			"of the fight without mana",
			"out of breath",
			"coins kept a trip",
		],
		all.map((played, index) => {
			let trips = played.flat();
			let floors = trips.flatMap(({ floors }) => floors);
			let sum = (pick: (floor: TripRecord["floors"][number]) => number) =>
				floors.reduce((total, floor) => total + pick(floor), 0);
			let share = (pick: (floor: TripRecord["floors"][number]) => number) =>
				`${Math.round(
					(100 * sum(pick)) /
						Math.max(
							1,
							sum(({ fight }) => fight),
						),
				)}%`;
			let each = (kind: PotionKind) =>
				(sum(({ drunk }) => drunk[kind]) / Math.max(1, trips.length)).toFixed(2);
			return [
				rows[index]!.name,
				each("potion"),
				each("mana"),
				each("stamina"),
				share(({ dry }) => dry),
				share(({ tired }) => tired),
				Math.round(mean(trips.map(kept))),
			];
		}),
	);
}

/** The hands that play each trip again. */
const HANDS_AGAIN = 3;

/** Plays the same trips of the same characters with each belt, and prints how much deeper each got than before. */
async function replayTrips(god: GodId, options: Options): Promise<void> {
	let { again, belts, changes, jobs, learns, seeds } = options;
	let [skill = "average"] = options.skills;
	let trips = Math.max(...again);
	let plan = { before: again, belts: belts.map((name) => FILLED[name]!), hands: HANDS_AGAIN };
	let person = { skill, god, belt: {} } satisfies Person;
	let [played = []] = await playAll([{ person, trips, changes, learns, again: plan }], seeds, jobs);
	let rows = belts.map((name) => ({ name, person }));
	let all = belts.map((_, place) =>
		played.map((answers) => answers.filter((_, index) => index % belts.length === place)),
	);
	let gained = ({ before = 0, deepest }: TripRecord) => Math.max(0, deepest - before);
	table(
		["belt", "floors gained a trip", "against the first belt", "fell"],
		all.map((trips, place) => {
			let ahead = trips.map((one, seed) =>
				mean(one.map((trip, index) => gained(trip) - gained(all[0]![seed]![index]!))),
			);
			return [
				rows[place]!.name,
				mean(trips.flat().map(gained)).toFixed(2),
				withError(ahead),
				shareOf(trips.flat().map(({ fell }) => fell)),
			];
		}),
	);
	sayBelts(rows, all);
	if (options.save !== undefined)
		await writeFile(`${options.save}-${god}.json`, JSON.stringify(all));
}

/**
 * How each belt fares: whole lives of each god or, with `--stage`, one descent until the fall of equal
 * characters who begin with the belt full, or with `--again 10,25` those trips from the same morning. `--company` has no say here, since nobody is hired.
 */
async function reportBelts(options: Options): Promise<void> {
	let { belts, changes, gods, jobs, learns, seeds, stage } = options;
	let [skill = "average"] = options.skills;
	let at = STAGES.find(({ level }) => level === stage);
	for (let god of gods) {
		let rows = belts.map((name) => ({
			name,
			person: { skill, god, belt: FILLED[name]! },
		}));
		say(`\n== ${god} (${await giftOf(god)}), ${skill}, ${seeds} seeds with each belt`);
		if (options.again.length > 0) {
			await replayTrips(god, options);
			continue;
		}
		let all: Played[];
		if (at === undefined) all = await sayLives(rows, options);
		else {
			let { levels, score } = at;
			all = await playAll(
				rows.map(({ person }) => ({ person, trips: 1, score, levels, changes, learns })),
				seeds,
				jobs,
			);
			table(
				["belt", "deepest"],
				all.map((played, index) => [
					rows[index]!.name,
					withError(played.flat().map(({ deepest }) => deepest)),
				]),
			);
		}
		sayBelts(rows, all);
		if (options.save !== undefined)
			await writeFile(`${options.save}-${god}.json`, JSON.stringify(all));
	}
}

/** What a god gives, from the right hand to the left and then the spells. */
async function giftOf(god: GodId): Promise<string> {
	let { GIFTS } = await import("../services/game/gifts");
	let { left, right, spells } = GIFTS[god];
	let pieces = [right, left].flatMap((piece) =>
		piece?.type === "weapon" ? piece.weapon : (piece?.type ?? []),
	);
	return [...pieces, ...spells].join(" + ");
}

/** Whole playthroughs with each god, for the trip that opens the mission of each. */
async function reportGods({
	gods,
	changes,
	jobs,
	learns,
	seeds,
	trips,
	weapon,
}: Options): Promise<void> {
	let groups = gods.map((god) => ({
		person: { skill: "average", god, ...(weapon && { weapon }) } as const,
		trips,
		changes,
		learns,
	}));
	let all = await playAll(groups, seeds, jobs);
	for (let [index, played] of all.entries()) {
		let god = gods[index]!;
		say(`\n== average, ${weapon ?? (await giftOf(god))}, ${god}, ${played.length} playthroughs`);
		await sayTrips(played);
		sayGrowth(played);
		sayStuck(played);
	}
}

/** The deepest floor of the first steps, which a character plays with little more than the gift. */
const FIRST_STEPS = 3;

/** A share of some, with its standard error, in percents. */
function shareOf(values: ReadonlyArray<boolean>): string {
	let share = mean(values.map(Number));
	let error = Math.sqrt((share * (1 - share)) / Math.max(1, values.length));
	return `${Math.round(100 * share)}% ± ${Math.round(100 * error)}`;
}

/** One descent of a new character of each god, with what the god gives, through the first floors. */
async function reportStarts({
	changes,
	gods,
	jobs,
	learns,
	seeds,
	skills,
	weapon,
}: Options): Promise<void> {
	let who = skills.flatMap((skill) => gods.map((god) => ({ god, skill })));
	let groups = who.map(({ god, skill }) => ({
		person: { skill, god, ...(weapon && { weapon }) } as const,
		trips: 1,
		until: FIRST_STEPS + 1,
		changes,
		learns,
	}));
	let all = await playAll(groups, seeds, jobs);
	let hands = await Promise.all(who.map(async ({ god }) => weapon ?? (await giftOf(god))));
	say(`\n== first ${FIRST_STEPS} floors with the gift of each god, ${seeds} characters`);
	table(
		[
			"god",
			"gift",
			"past them",
			"and returns",
			"falls a floor",
			"wounds a floor",
			"seconds a floor",
			"deepest",
		],
		all.map((played, index) => {
			let runs = played.flat();
			let floors = runs.flatMap((run) => run.floors.filter(({ floor }) => floor <= FIRST_STEPS));
			let whole = floors.filter(({ falls }) => falls === 0);
			let { god, skill } = who[index]!;
			return [
				`${skill} ${god}`,
				hands[index]!,
				shareOf(runs.map(({ deepest }) => deepest > FIRST_STEPS)),
				shareOf(runs.map(({ deepest, fell }) => deepest > FIRST_STEPS && !fell)),
				mean(floors.map(({ falls }) => falls)).toFixed(2),
				mean(floors.map(({ wounds }) => wounds)).toFixed(2),
				mean(whole.map(({ seconds }) => seconds)).toFixed(0),
				mean(runs.map(({ deepest }) => deepest)).toFixed(1),
			];
		}),
	);
	sayStuck(all.flat());
}

/** The trips of somebody new, before the shop and the statue at home make up for what a gift lacks. */
const NEWCOMER_TRIPS = 5;

/**
 * Where a start stops being easy and where it is hard: the share of those trips that ends in a fall, and the
 * floors below which it is hard anyway. They sit in gaps of the list, so look at them when gods change.
 */
const START_CUTS = { normal: 0.2, hard: 0.275, floors: 6 } as const;

/** The level the first trips give to a start: how often they end in a fall, and how deep they get. */
function startLevelFor({ deepest, falls }: { deepest: number; falls: number }): StartLevel {
	if (falls >= START_CUTS.hard || deepest < START_CUTS.floors) return "hard";
	return falls >= START_CUTS.normal ? "normal" : "easy";
}

/** The people somebody new plays like. */
const NEWCOMERS: ReadonlyArray<SkillName> = ["average", "clumsy"];

/**
 * The first trips of a new character of each god, the easiest start first. A start is as hard as the share
 * of its trips that end in a fall, and the deepest floor tells apart who falls for going further.
 */
async function reportLevels({ changes, gods, jobs, learns, seeds }: Options): Promise<void> {
	let { START_LEVELS } = await import("../services/game/gods");
	let groups = gods.flatMap((god) =>
		NEWCOMERS.map((skill) => ({
			person: { skill, god },
			trips: NEWCOMER_TRIPS,
			changes,
			learns,
		})),
	);
	let all = await playAll(groups, seeds, jobs);
	let rows = gods.map((god, index) => {
		let mine = NEWCOMERS.map((_, at) => all[index * NEWCOMERS.length + at]!);
		let falls = mine.map((played) => mean(played.flat().map(({ fell }) => Number(fell))));
		let first = mean(mine.flat().map(([trip]) => Number(trip?.fell === true)));
		let deepest = mean(mine.flat().map((trips) => trips.at(-1)?.deepest ?? 0));
		return { god, falls, first, deepest, all: mean(falls), stuck: mine.flat() };
	});
	let percent = (share: number) => `${Math.round(100 * share)}%`;
	let ranked = [...rows].sort((a, b) => a.all - b.all);
	say(`\n== first ${NEWCOMER_TRIPS} trips, ${seeds} characters of each god and person`);
	table(
		["god", "falls", ...NEWCOMERS, "first trip", "deepest", "level", "level now"],
		ranked.map(({ all: share, deepest, falls, first, god }) => [
			god,
			percent(share),
			...falls.map(percent),
			percent(first),
			deepest.toFixed(1),
			startLevelFor({ deepest, falls: share }),
			START_LEVELS[god],
		]),
	);
	sayStuck(rows.flatMap(({ stuck }) => stuck));
}

/** The spells that call skeletons. */
const BONES = ["skeleton-warrior", "skeleton-archer", "skeleton-mage"] as const;

/** The spells that call animals: the three a character finds first, and the ones to go with the stag. */
const PACK = ["wolf", "hawk", "bear"] as const;
const HERD = ["hawk", "bear", "white-stag"] as const;

/** The attack spells a mage goes down with: the cheapest ones, the strongest ones, and some of each. */
const ATTACKS = {
	small: ["fireball", "shard", "spark"],
	big: ["fireball", "ice-prison", "meteor"],
	mixed: ["fireball", "shard", "meteor"],
} as const satisfies Record<string, SpellId[]>;

/** Somebody of the report of allies, who holds a long sword and a shield unless told otherwise. */
interface Company {
	name: string;
	ids: SpellId[];
	isCaller?: boolean;
	isCaster?: boolean;
	isSneak?: boolean;
	weapon?: WeaponKind;
	other?: Holding;
}

/** Who goes down in the report of allies: the first one with a sword alone, and the rest against them. */
const COMPANIES: ReadonlyArray<Company> = [
	{ name: "sword", ids: [] },
	{ name: "sword + three spells", ids: [...ATTACKS.big] },
	{ name: "sword + three small", ids: [...ATTACKS.small] },
	{ name: "only big spells", ids: [...ATTACKS.big], isCaster: true },
	{ name: "the same, a staff", ids: [...ATTACKS.big], isCaster: true, weapon: "staff" },
	{ name: "only mixed spells", ids: [...ATTACKS.mixed], isCaster: true },
	{ name: "the same, a staff", ids: [...ATTACKS.mixed], isCaster: true, weapon: "staff" },
	{ name: "only small spells", ids: [...ATTACKS.small], isCaster: true },
	{ name: "the same, a staff", ids: [...ATTACKS.small], isCaster: true, weapon: "staff" },
	{ name: "sword + warrior", ids: ["skeleton-warrior"] },
	{ name: "sword + skeletons", ids: [...BONES] },
	{ name: "sword + golem", ids: ["golem"] },
	{ name: "calls warrior", ids: ["skeleton-warrior"], isCaller: true },
	{ name: "calls archer and mage", ids: ["skeleton-archer", "skeleton-mage"], isCaller: true },
	{ name: "calls skeletons", ids: [...BONES], isCaller: true },
	{
		name: "the same, a skull",
		ids: [...BONES],
		isCaller: true,
		weapon: "scepter",
		other: "skull",
	},
	{ name: "sword + wolf", ids: ["wolf"] },
	{ name: "sword + animals", ids: [...PACK] },
	{ name: "calls wolf", ids: ["wolf"], isCaller: true },
	{ name: "calls animals", ids: [...PACK], isCaller: true },
	{
		name: "the same, a horn",
		ids: [...PACK],
		isCaller: true,
		weapon: "scepter",
		other: "horn",
	},
	{ name: "calls stag and two", ids: [...HERD], isCaller: true },
	{ name: "calls golem", ids: ["golem"], isCaller: true },
	{ name: "calls fire elemental", ids: ["fire-elemental"], isCaller: true },
	{ name: "calls ice elemental", ids: ["ice-elemental"], isCaller: true },
	{ name: "calls thunder elemental", ids: ["thunder-elemental"], isCaller: true },
	{ name: "calls air elemental", ids: ["air-elemental"], isCaller: true },
	{ name: "calls light elemental", ids: ["light-elemental"], isCaller: true },
	{ name: "calls shadow", ids: ["shadow"], isCaller: true },
	{ name: "raises the fallen", ids: ["raise-fallen"], isCaller: true },
	{ name: "sword + valkyrie", ids: ["valkyrie"] },
	{ name: "calls valkyrie", ids: ["valkyrie"], isCaller: true },
	{ name: "sword + cyclops", ids: ["cyclops"] },
	{ name: "calls cyclops", ids: ["cyclops"], isCaller: true },
	{ name: "sword + armor", ids: ["living-armor"] },
	{ name: "sword + standard", ids: ["standard-bearer"] },
	{ name: "sword + marble", ids: ["marble-warrior"] },
	{ name: "calls marble", ids: ["marble-warrior"], isCaller: true },
	{
		name: "calls standard and two",
		ids: ["standard-bearer", "skeleton-archer", "skeleton-mage"],
		isCaller: true,
	},
	{ name: "calls energy spirit", ids: ["energy-spirit"], isCaller: true },
	{ name: "calls iron beast", ids: ["iron-beast"], isCaller: true },
	{
		name: "calls golem and two",
		ids: ["golem", "skeleton-archer", "skeleton-mage"],
		isCaller: true,
	},
];

/** Who goes down in the report of illusion: each spell beside another one of its rank, and who slips past. */
const DECEIVERS: ReadonlyArray<Company> = [
	{ name: "sword", ids: [] },
	{ name: "sword + shard", ids: ["shard"] },
	{ name: "sword + warrior", ids: ["skeleton-warrior"] },
	{ name: "sword + decoy", ids: ["decoy"] },
	{ name: "sword + blizzard", ids: ["blizzard"] },
	{ name: "sword + mist", ids: ["mist"] },
	{ name: "sword + invisibility", ids: ["invisibility"] },
	{ name: "sword + meteor", ids: ["meteor"] },
	{ name: "sword + eclipse", ids: ["eclipse"] },
	{ name: "sword + confusion", ids: ["confusion"] },
	{ name: "sword + golem", ids: ["golem"] },
	{ name: "sword + double", ids: ["double"] },
	{ name: "calls golem", ids: ["golem"], isCaller: true },
	{ name: "calls double", ids: ["double"], isCaller: true },
	{ name: "sword + three spells", ids: [...ATTACKS.big] },
	{ name: "sword + three illusions", ids: ["decoy", "invisibility", "confusion"] },
	{
		name: "the same, a mask",
		ids: ["decoy", "invisibility", "confusion"],
		weapon: "scepter",
		other: "mask",
	},
	{ name: "slips past", ids: [], isSneak: true },
	{ name: "slips past, decoy", ids: ["decoy"], isSneak: true },
	{ name: "slips past, unseen", ids: ["invisibility"], isSneak: true },
	{ name: "slips past with both", ids: ["decoy", "invisibility", "confusion"], isSneak: true },
];

/** The points of a playthrough where equal characters are compared, by the level of their spells. */
const STAGES: ReadonlyArray<{ score: number; level: number; levels: number }> = [
	{ score: 0, level: 1, levels: 0 },
	{ score: 120, level: 10, levels: 1 },
	{ score: 300, level: 35, levels: 2 },
];

/** How far people get with allies, fighting beside them or only calling them, at each point of a playthrough. */
async function reportAllies(options: Options): Promise<void> {
	await descend(COMPANIES, options);
}

/** How far illusion takes people, fighting with it or slipping past everybody, and what they earn on the way. */
async function reportIllusion(options: Options): Promise<void> {
	await descend(DECEIVERS, options);
}

/** Takes equal characters down until they fall, and prints how far each got and what a floor gave them. */
async function descend(
	companies: ReadonlyArray<Company>,
	{ changes, jobs, learns, seeds, stage }: Options,
): Promise<void> {
	for (let { level, levels, score } of STAGES.filter(
		(one) => stage === undefined || one.level === stage,
	)) {
		let groups = companies.map(({ ids, other, weapon = "long-sword", ...ways }) => ({
			person: {
				skill: "average",
				god: "tyr",
				weapon,
				...(other === undefined ? {} : { other }),
				isCaller: ways.isCaller === true,
				isCaster: ways.isCaster === true,
				isSneak: ways.isSneak === true,
				spells: { ids, level },
			} as const,
			trips: 1,
			score,
			levels,
			changes,
			learns,
		}));
		let all = await playAll(groups, seeds, jobs);
		say(
			`\n== average, level ${levels + 1}, every attribute at ${score}, spells at level ${level}, ${seeds} runs of each`,
		);
		table(
			"who|floor|worst tenth|wounds a floor|seconds a floor|coins a floor|practice a floor".split(
				"|",
			),
			all.map((played, index) => {
				let runs = played.flat();
				let floors = runs.flatMap((run) => run.floors);
				let whole = floors.filter(({ falls }) => falls === 0);
				let deepest = runs.map((run) => run.deepest).sort((a, b) => a - b);
				return [
					companies[index]!.name,
					mean(deepest).toFixed(1),
					deepest[Math.floor(deepest.length / 10)] ?? 0,
					mean(floors.map(({ wounds }) => wounds)).toFixed(2),
					mean(whole.map(({ seconds }) => seconds)).toFixed(0),
					mean(
						floors.map(({ crystals, finds }) => crystals * BALANCE.CRYSTAL_PRICE + finds),
					).toFixed(0),
					(mean(runs.map(({ practice }) => practice)) / mean(deepest)).toFixed(1),
				];
			}),
		);
		sayStuck(all.flat());
	}
}

/** Who goes in the report of mages: a fighter first, then followers of Hecate with fire and lightning. */
const CASTERS: ReadonlyArray<Hands & { god: GodId }> = [
	{ god: "tyr", weapon: "long-sword" },
	{ god: "hecate", weapon: "long-sword" },
	{ god: "hecate", weapon: "staff" },
	{ god: "hecate", weapon: "scepter", other: "book" },
	{ god: "hecate", weapon: "scepter" },
];

/** The deepest floor each playthrough has reached by a trip, one that ended early counting its last. */
function depthBy(played: Played, trip: number): number[] {
	return played.map((trips) => Math.max(...trips.slice(0, trip).map(({ deepest }) => deepest)));
}

/** The average of some numbers with its standard error. */
function withError(values: ReadonlyArray<number>): string {
	let average = mean(values);
	let spread = mean(values.map((value) => (value - average) ** 2));
	return `${average.toFixed(1)} ± ${Math.sqrt(spread / Math.max(1, values.length)).toFixed(1)}`;
}

/** The spells of the mages of a trial: the two Hecate gives and one that takes a chant. */
const CASTS: SpellId[] = ["fireball", "spark", "meteor"];

/** Who tries a piece with a name: somebody who can use it, with the spells and the hands it is made for. */
async function trierOf(id: UniqueId, level: number): Promise<Person> {
	let { UNIQUE_PIECES } = await import("../services/game/items");
	let piece = UNIQUE_PIECES[id];
	let isMade = piece.type === "focus" || (piece.type === "weapon" && isRod(piece.weapon));
	let { hands = {}, isCaller = false, isMixed = false, spells } = TRIERS[id] ?? {};
	spells ??= isMade ? CASTS : [];
	let beside: WeaponKind = isMade ? "scepter" : "long-sword";
	let weapon = piece.type === "weapon" ? piece.weapon : beside;
	let other: Holding = piece.type === "focus" ? piece.focus : "shield";
	return {
		skill: "average",
		god: spells === CASTS && isMade ? "hecate" : "tyr",
		weapon,
		other,
		...hands,
		isCaller,
		isCaster: isMade && !isCaller && !isMixed,
		spells: { ids: spells, level },
	};
}

/** Whether a weapon is made for spells. */
function isRod(weapon: WeaponKind): boolean {
	return weapon === "staff" || weapon === "scepter";
}

/** What the pieces made for something in particular need to show it. */
const TRIERS: Partial<
	Record<
		UniqueId,
		{ hands?: Partial<Hands>; isCaller?: boolean; isMixed?: boolean; spells?: SpellId[] }
	>
> = {
	fragarach: { hands: { other: "short-sword" } },
	wukong: { spells: ["rock", "spikes", "fireball"] },
	circe: { spells: [...ATTACKS.small] },
	pearl: { spells: ["shard", "gust", "blizzard"] },
	osiris: { isCaller: true, spells: [...BONES] },
	yaga: { isCaller: true, spells: [...BONES] },
	orpheus: { isCaller: true, spells: [...BONES] },
	amalthea: { isCaller: true, spells: [...PACK] },
	olifant: { isCaller: true, spells: [...PACK] },
	gjallarhorn: { isCaller: true, spells: [...PACK] },
	sigrdrifa: { isMixed: true, spells: CASTS },
	rok: { isMixed: true, spells: CASTS },
	jelling: { isMixed: true, spells: CASTS },
	fleece: { spells: CASTS },
	magatama: { spells: CASTS },
	ra: { spells: ["ray-of-light"] },
};

/** How much further each piece with a name takes somebody than the same piece without it. */
async function reportNamed({
	changes,
	jobs,
	learns,
	pieces,
	seeds,
	stage,
}: Options): Promise<void> {
	let { level, levels, score } = STAGES.find((one) => one.level === stage) ?? STAGES[1]!;
	let triers = await Promise.all(pieces.map((id) => trierOf(id, level)));
	let groups = pieces.flatMap((id, index) =>
		[false, true].map((isNamed) => ({
			person: { ...triers[index]!, piece: { id, isNamed } },
			trips: 1,
			score,
			levels,
			changes,
			learns,
		})),
	);
	let all = await playAll(groups, seeds, jobs);
	say(`\n== average, level ${levels + 1}, every attribute at ${score}, ${seeds} runs of each`);
	table(
		["piece", "without its name", "with it", "difference"],
		pieces.map((id, index) => {
			let [plain, named] = [all[index * 2]!, all[index * 2 + 1]!].map((played) =>
				played.flat().map(({ deepest }) => deepest),
			) as [number[], number[]];
			let share = Math.round((100 * mean(named)) / mean(plain) - 100);
			return [id, withError(plain), withError(named), `${share}%`];
		}),
	);
	sayStuck(all.flat());
}

/** Mages who differ only in what they hold, down until they fall, at one point of a playthrough. */
async function reportRods({ changes, jobs, learns, seeds, stage }: Options): Promise<void> {
	let { level, levels, score } = STAGES.find((one) => one.level === stage) ?? STAGES[0]!;
	let groups = CASTERS.map((hands) => ({
		person: {
			skill: "average",
			...hands,
			...(hands.god === "hecate" && { spells: { ids: CASTS, level } }),
		} as const,
		trips: 1,
		score,
		levels,
		changes,
		learns,
	}));
	let all = await playAll(groups, seeds, jobs);
	say(`\n== average, level ${levels + 1}, attributes at ${score}, spells at level ${level}`);
	table(
		["who", "floor", "wounds a floor", "seconds a floor"],
		all.map((played, index) => {
			let { god, ...hands } = CASTERS[index]!;
			let runs = played.flat();
			let floors = runs.flatMap((run) => run.floors);
			let whole = floors.filter(({ falls }) => falls === 0);
			return [
				`${god}, ${nameOf(hands)}`,
				withError(runs.map(({ deepest }) => deepest)),
				mean(floors.map(({ wounds }) => wounds)).toFixed(2),
				mean(whole.map(({ seconds }) => seconds)).toFixed(0),
			];
		}),
	);
	sayStuck(all.flat());
}

/**
 * Whole playthroughs of mages with each thing made for spells, against the long sword; with a stage, one
 * descent of equal characters at that point instead.
 */
async function reportMages(options: Options): Promise<void> {
	if (options.stage !== undefined) return reportRods(options);
	let { changes, jobs, learns, people, seeds, trips } = options;
	for (let skill of people) {
		let groups = CASTERS.map((hands) => ({
			person: { skill, ...hands } as const,
			trips,
			changes,
			learns,
		}));
		let all = await playAll(groups, seeds, jobs);
		say(
			`\n== ${skill}, ${seeds} playthroughs of ${trips} trips with each, and the error of the floors`,
		);
		let marks = [5, 10, 15].filter((trip) => trip <= trips);
		table(
			[
				"who",
				...marks.map((trip) => `floor by ${trip}`),
				"falls",
				"wounds a floor",
				"seconds a floor",
				"a trip earns",
			],
			all.map((played, index) => {
				let { god, ...hands } = CASTERS[index]!;
				let runs = played.flat();
				let floors = runs.flatMap((run) => run.floors);
				let whole = floors.filter(({ falls }) => falls === 0);
				return [
					`${god}, ${nameOf(hands)}`,
					...marks.map((trip) => withError(depthBy(played, trip))),
					`${Math.round(100 * mean(runs.map(({ fell }) => (fell ? 1 : 0))))}%`,
					mean(floors.map(({ wounds }) => wounds)).toFixed(2),
					mean(whole.map(({ seconds }) => seconds)).toFixed(0),
					Math.round(mean(runs.map(earned))),
				];
			}),
		);
		sayStuck(all.flat());
	}
}

/** The number a part of some stay below, from 0 to 1, or zero without any. */
function quantile(values: ReadonlyArray<number>, part: number): number {
	return [...values].sort((a, b) => a - b)[Math.floor(values.length * part)] ?? 0;
}

/**
 * How long the followers of each god wait for the first grimoire of a rank once they reach the floor that
 * opens it: the trips, counting that one, and the floor of the chest. A playthrough that ends first waits.
 */
async function firstBooks(played: Played, rank: SpellRank): Promise<string[]> {
	let from = BALANCE.GRIMOIRES.from[rank];
	let isOf = (spell: SpellId) => SPELLBOOK[spell].rank === rank;
	let reached = 0;
	let floors: number[] = [];
	let waits = played.flatMap((trips) => {
		let start = trips.findIndex(({ deepest }) => deepest >= from);
		if (start === -1) return [];
		reached++;
		let first = trips.findIndex(({ brought }) => brought.some(isOf));
		let found = trips.flatMap((trip) => trip.found).find(({ spell }) => isOf(spell));
		if (found !== undefined) floors.push(found.floor);
		return [first === -1 ? Infinity : first - start + 1];
	});
	let within = (count: number) =>
		`${Math.round((100 * waits.filter((wait) => wait <= count).length) / Math.max(1, reached))}%`;
	let say = (wait: number) => (wait === Infinity ? "never" : `${wait}`);
	return [
		`${Math.round((100 * reached) / played.length)}%`,
		say(quantile(waits, 0.5)),
		say(quantile(waits, 0.8)),
		within(2),
		within(3),
		`${middle(floors)}`,
	];
}

/** The grimoires the followers of each god find without buying any, and how far they get with them. */
async function reportBooks({
	buys,
	changes,
	gods,
	jobs,
	learns,
	seeds,
	trips,
}: Options): Promise<void> {
	let groups = gods.map((god) => ({
		person: { skill: "average", god, isThrifty: !buys } as const,
		trips,
		changes,
		learns,
	}));
	let all = await playAll(groups, seeds, jobs);
	say(`\n== average, ${seeds} playthroughs of ${trips} trips, ${buys ? "" : "never "}buying books`);
	let marks = [5, 10, trips];
	table(
		[
			"god",
			"chests a trip",
			"books a trip",
			"chests a book",
			"sold books",
			"of the coins",
			...marks.map((trip) => `floor by ${trip}`),
		],
		all.map((played, index) => {
			let runs = played.flat();
			let [chests, books] = [
				mean(runs.map(({ opened }) => opened)),
				mean(runs.map((run) => run.found.length)),
			];
			let sold = mean(runs.map(({ soldBooks }) => soldBooks));
			return [
				gods[index]!,
				chests.toFixed(2),
				books.toFixed(2),
				(chests / books).toFixed(1),
				Math.round(sold),
				`${((100 * sold) / mean(runs.map(earned))).toFixed(1)}%`,
				...marks.map((trip) => withError(depthBy(played, trip))),
			];
		}),
	);
	for (let rank of ["advanced", "superior", "ancestral"] as const) {
		say(
			`\n   the first ${rank} book, in trips from reaching floor ${BALANCE.GRIMOIRES.from[rank]}`,
		);
		table(
			["god", "reach it", "half by", "80% by", "within 2", "within 3", "floor"],
			await Promise.all(
				all.map(async (played, index) => [gods[index]!, ...(await firstBooks(played, rank))]),
			),
		);
	}
	sayStuck(all.flat());
}

/**
 * Fights that begin with a foe within 40 pixels, with each spell alone and then with one of each rank of a
 * branch: who wins them, and the wounds of the first moments and of the whole fight.
 */
async function reportAmbush({ seeds }: Options): Promise<void> {
	let { ambush, CAUGHT, MOMENTS, strikesOf } = await import("./ambush");
	let ranks = Object.keys(MOMENTS) as (keyof typeof MOMENTS)[];
	let singles = ranks.map((rank) => ({
		title: `${rank} spells`,
		moment: MOMENTS[rank],
		groups: strikesOf(rank).map((spell) => [spell]),
	}));
	let strikes = ranks.flatMap(strikesOf);
	let whole = [...new Set(strikes.map((spell) => SPELLBOOK[spell].element))]
		.map((element) => strikes.filter((spell) => SPELLBOOK[spell].element === element))
		.filter((spells) => spells.length >= ranks.length);
	let sets = { title: "a branch at once", moment: MOMENTS.superior, groups: whole };
	for (let who of ["fighter", "caster"] as const) {
		for (let { groups, moment, title } of [...singles, sets]) {
			say(`\n== ${who}, ${title}, floor ${moment.floor}, level ${moment.level}, ${seeds} fights`);
			let rows = [[], ...groups].map((spells: SpellId[]) => {
				let fights = Array.from({ length: seeds }, (_, seed) => ambush(spells, moment, who, seed));
				return [
					spells.join(" + ") || "none",
					withError(fights.map(({ won }) => (won ? 100 : 0))),
					withError(fights.map(({ caught }) => caught * 100)),
					withError(fights.map(({ wounds }) => wounds * 100)),
					mean(fights.filter(({ won }) => won).map(({ seconds }) => seconds)).toFixed(1),
				];
			});
			let head = ["spells", "won %", `wounds in ${CAUGHT} s, x100`, "wounds, x100", "seconds"];
			table(head, rows);
		}
	}
}

/** A way to play, by what it changes of what a god suggests. */
type Way = Omit<Person, "god" | "skill">;

/** The long sword and a shield, which no god but Týr gives, as somebody who ignores the gift would play. */
const SWORD: Way = { weapon: "long-sword" };

/** The ways to play any god that somebody would choose, by name; the first is the one the god suggests. */
const WAYS: Readonly<Record<string, Way>> = {
	"as the god says": {},
	"their weapon, no spells": { isMundane: true },
	"long sword": SWORD,
	"long sword, no spells": { ...SWORD, isMundane: true },
	"light armor": { isLight: true },
};

/** The ways that only make sense for whoever has magic from the start. */
const MAGIC_WAYS: Readonly<Record<string, Way>> = {
	staff: { weapon: "staff", keepsAway: true },
	"scepter and book": { weapon: "scepter", other: "book", keepsAway: true },
	"their weapon, far": { keepsAway: true },
	"their weapon, close": { keepsAway: false },
};

/** The ways that only make sense for one god. */
const OWN_WAYS: Readonly<Partial<Record<GodId, Readonly<Record<string, Way>>>>> = {
	neith: {
		"bow, no surprises": { stalks: false },
		"two daggers by surprise": { weapon: "dagger", other: "dagger", stalks: true },
		"short sword by surprise": { weapon: "short-sword", other: null, stalks: true },
	},
	hermes: {
		"two daggers by surprise": { stalks: true },
		"two short swords": { weapon: "short-sword", other: "short-sword" },
	},
	hades: {
		"allies alone": { isCaller: true },
		"long sword and skull": { weapon: "long-sword", other: "skull" },
	},
	hecate: { "spells alone": { isCaster: true } },
};

/** Whole lives of each god played in every way somebody would choose. */
async function reportWays(options: Options): Promise<void> {
	let { GIFTS } = await import("../services/game/gifts");
	for (let god of options.gods) {
		let ways = {
			...WAYS,
			...(GIFTS[god].spells.length > 0 && MAGIC_WAYS),
			...OWN_WAYS[god],
		};
		for (let skill of options.skills) {
			let rows = Object.entries(ways).map(([name, way]) => ({
				name,
				person: { skill, god, ...way },
			}));
			say(
				`\n== ${god} (${await giftOf(god)}), ${skill}, ${options.seeds} playthroughs with each way`,
			);
			await sayLives(rows, options);
		}
	}
}

/** The point of a playthrough where the spells of each rank are compared, by the level they have there. */
const RANK_STAGES = { basic: 10, advanced: 10, superior: 35 } as const;

/** How deep each spell that hurts takes people who know no other, with a sword and only casting. */
async function reportSpells({ changes, jobs, learns, seeds, ranks }: Options): Promise<void> {
	let { strikesOf } = await import("./ambush");
	for (let rank of ranks) {
		let { level, levels, score } = STAGES.find((one) => one.level === RANK_STAGES[rank])!;
		let rows = strikesOf(rank);
		let groups = rows.flatMap((id) =>
			[false, true].map((isCaster) => ({
				person: {
					skill: "average" as const,
					god: "tyr" as const,
					weapon: isCaster ? ("staff" as const) : ("long-sword" as const),
					isCaster,
					spells: { ids: [id], level },
				} satisfies Person,
				trips: 1,
				score,
				levels,
				changes,
				learns,
			})),
		);
		let all = await playAll(groups, seeds, jobs);
		say(
			`\n== average, ${rank} spells at level ${level}, every attribute at ${score}, ${seeds} runs`,
		);
		table(
			["spell", "sword and spell", "only the spell"],
			rows.map((id, index) => [
				id,
				...[all[index * 2]!, all[index * 2 + 1]!].map((played) =>
					withError(played.flat().map(({ deepest }) => deepest)),
				),
			]),
		);
		sayStuck(all.flat());
	}
}

/** Whoever fights with each weapon in the report of the forge, and the mage they are compared with. */
const SMITHS: ReadonlyArray<Hands & { name: string; own: SpellId[] }> = [
	{ name: "sword", weapon: "long-sword", own: [] },
	{ name: "hammer", weapon: "hammer", own: [] },
	{ name: "spear", weapon: "spear", own: [] },
	{ name: "trident", weapon: "trident", own: [] },
	{ name: "sling", weapon: "sling", own: [] },
	{ name: "chakram", weapon: "chakram", own: [] },
	{ name: "dagger", weapon: "dagger", own: [] },
	{ name: "cestus", weapon: "cestus", own: [] },
	{ name: "bow", weapon: "bow", own: [] },
	{ name: "mage", weapon: "staff", isCaster: true, own: ["fireball", "shard"] },
];

/** What each of them adds to what they know, the first with nothing more. */
const FORGED: Readonly<Record<string, SpellId[]>> = {
	without: [],
	edge: ["enchanted-edge"],
	shield: ["floating-shield"],
	rain: ["sword-rain"],
	armor: ["living-armor"],
};

/** The sets of a whole playthrough, where a slot has room for what goes well together. */
const FORGED_SETS: Readonly<Record<string, SpellId[]>> = {
	without: [],
	"edge and shield": ["enchanted-edge", "floating-shield"],
	"edge, rain, armor": ["enchanted-edge", "sword-rain", "living-armor"],
	"edge, shield, armor": ["enchanted-edge", "floating-shield", "living-armor"],
};

/**
 * How deep each weapon goes with no magic and with each spell of the forge, and a mage who adds the same
 * ones to their own; with a stage, one descent of equal characters at that point instead of whole playthroughs.
 * Told to find them, they learn each spell once they have been as deep as its grimoires begin.
 */
async function reportForge(options: Options): Promise<void> {
	let { changes, finds: isFound, jobs, learns, seeds, stage, trips, weapon } = options;
	let at = STAGES.find((one) => one.level === stage);
	let who = SMITHS.filter((one) => weapon === undefined || one.weapon === weapon);
	let sets = Object.entries(at === undefined ? FORGED_SETS : FORGED);
	let groups = who.flatMap(({ name: _name, own, ...hands }) =>
		sets.map(([, more]) => ({
			person: {
				skill: "average",
				god: "tyr",
				...hands,
				isThrifty: true,
				spells: { ids: [...more, ...own].slice(0, 3), level: at?.level ?? 1, isFound },
			} as const,
			trips: at === undefined ? trips : 1,
			...(at === undefined ? {} : { score: at.score, levels: at.levels }),
			changes,
			learns,
		})),
	);
	let all = await playAll(groups, seeds, jobs);
	for (let trip of at === undefined ? [12, trips].filter((one) => one <= trips) : [1]) {
		say(`\n== average, the forge by trip ${trip}, stage ${at?.level ?? "none"}, ${seeds} of each`);
		table(
			["who", ...sets.map(([label]) => label)],
			who.map(({ name }, row) => [
				name,
				...sets.map((_, column) => withError(depthBy(all[row * sets.length + column]!, trip))),
			]),
		);
	}
	sayStuck(all.flat());
}

/** One descent of equal mages with the spells of each branch, at one point of a playthrough, until they fall. */
async function reportBranches({ changes, jobs, learns, seeds, stage }: Options): Promise<void> {
	let { SPELL_ELEMENTS, SPELL_RANKS, SPELLBOOK } = await import("../services/game/magic/spells");
	let { level, levels, score } = STAGES.find((one) => one.level === stage) ?? STAGES[0]!;
	let known = STAGES.findIndex((one) => one.level === level) + 1;
	let ranks: ReadonlyArray<SpellRank> = SPELL_RANKS.slice(0, known);
	let spells = Object.keys(SPELLBOOK) as SpellId[];
	let books = [
		{ name: "none", ids: [] as SpellId[] },
		...SPELL_ELEMENTS.map((element) => ({
			name: element,
			ids: spells
				.filter((id) => SPELLBOOK[id].element === element && ranks.includes(SPELLBOOK[id].rank))
				.slice(0, 3),
		})).filter(({ ids }) => ids.length > 0),
	];
	let groups = books.map(({ ids }) => ({
		person: {
			skill: "average",
			god: "tyr",
			weapon: "long-sword",
			keepsAway: true,
			spells: { ids, level },
		} as const,
		trips: 1,
		score,
		levels,
		changes,
		learns,
	}));
	let all = await playAll(groups, seeds, jobs);
	say(
		`\n== average, Tyr, long sword, attributes at ${score}, spells at level ${level}, ${seeds} runs`,
	);
	table(
		["branch", "spells", "floor", "wounds a floor", "seconds a floor"],
		all.map((played, index) => {
			let runs = played.flat();
			let floors = runs.flatMap((run) => run.floors);
			return [
				books[index]!.name,
				books[index]!.ids.join(" "),
				withError(runs.map(({ deepest }) => deepest)),
				mean(floors.map(({ wounds }) => wounds)).toFixed(2),
				mean(floors.filter(({ falls }) => falls === 0).map(({ seconds }) => seconds)).toFixed(0),
			];
		}),
	);
	sayStuck(all.flat());
}

/** The reports, by the word that asks for each. */
const REPORTS = {
	trips: reportTrips,
	weapons: reportWeapons,
	hands: reportHands,
	gods: reportGods,
	starts: reportStarts,
	levels: reportLevels,
	allies: reportAllies,
	illusion: reportIllusion,
	mages: reportMages,
	books: reportBooks,
	named: reportNamed,
	ambush: reportAmbush,
	spells: reportSpells,
	forge: reportForge,
	lives: reportLives,
	ways: reportWays,
	branches: reportBranches,
	company: reportCompany,
	belts: reportBelts,
} as const;

/** Reads everything written to this process. */
async function readInput(): Promise<string> {
	let text = "";
	for await (let chunk of process.stdin) text += String(chunk);
	return text;
}

/** Plays as another process asks, or prints the report the command names. */
async function main(): Promise<void> {
	let { positionals, values } = parseArgs({
		allowPositionals: true,
		options: {
			seeds: { type: "string", default: "60" },
			trips: { type: "string", default: "15" },
			jobs: { type: "string", default: "6" },
			learns: { type: "string", default: "1" },
			weapon: { type: "string" },
			only: { type: "string" },
			skill: { type: "string" },
			stage: { type: "string" },
			gems: { type: "string", default: "wear" },
			buys: { type: "boolean", default: false },
			finds: { type: "boolean", default: false },
			save: { type: "string" },
			company: { type: "string", default: "0,1,2" },
			belts: { type: "string", default: "" },
			again: { type: "string", default: "" },
			mates: { type: "string", default: "" },
			spells: { type: "string", default: "" },
			helps: { type: "boolean", default: false },
			escorts: { type: "boolean", default: false },
			set: { type: "string", multiple: true, default: [] },
		},
	});
	let [report = "trips"] = positionals;
	if (report === "worker") {
		process.stdout.write(JSON.stringify(await play(JSON.parse(await readInput()) as Batch)));
		return;
	}
	if (!Object.hasOwn(REPORTS, report)) throw new TypeError(`There is no report of ${report}`);
	let weapon = WEAPONS.find((one) => one === values.weapon);
	if (values.weapon !== undefined && weapon === undefined)
		throw new TypeError(`There is no weapon called ${values.weapon}`);
	let gems = (["wear", "sell", "ignore"] as const).find((one) => one === values.gems);
	if (gems === undefined) throw new TypeError(`Nobody does ${values.gems} with gems`);
	await change(values.set);
	await REPORTS[report as keyof typeof REPORTS]({
		seeds: Number(values.seeds),
		trips: Number(values.trips),
		jobs: Number(values.jobs),
		changes: values.set,
		learns: Number(values.learns),
		stage: values.stage === undefined ? undefined : Number(values.stage),
		weapon,
		gems,
		buys: values.buys,
		finds: values.finds,
		save: values.save,
		company: values.company.split(",").map(Number),
		belts: Object.keys(FILLED).filter(
			(one) => values.belts === "" || values.belts.split(",").includes(one),
		),
		again: values.again.split(",").filter(Boolean).map(Number),
		mates: GUILDMATES.filter((one) => values.mates.split(",").includes(one)),
		spells: (Object.keys(SPELLBOOK) as SpellId[]).filter((one) =>
			values.spells.split(",").includes(one),
		),
		helps: values.helps,
		escorts: values.escorts,
		people: PEOPLE.filter((one) => values.only === undefined || one === values.only),
		gods: GODS.filter((one) => values.only === undefined || values.only.split(",").includes(one)),
		skills: PEOPLE.filter((one) => one === (values.skill ?? "average") || values.skill === "all"),
		ranks: (["basic", "advanced", "superior"] as const).filter(
			(one) => values.only === undefined || one === values.only,
		),
		pieces: UNIQUES.filter((one) => values.only?.split(",").includes(one) ?? true),
	});
}

await main();
