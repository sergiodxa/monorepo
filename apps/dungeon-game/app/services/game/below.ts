/**
 * What the dungeon does besides its foes: the rules of each stratum, traps, doors that shut, bosses, the
 * people and places met on the way down, and the one who guards the door of the Abyss.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "./combat";
import type { Game } from "./engine";
import type { Foe, Hero, Room } from "./types";
import type { Conditions } from "./world/conditions";
import type { EncounterAnswer, Party } from "./world/encounter";
import type { WorldFixture } from "./world/types";

import { sicken } from "./ailing";
import { answerFall, noteGuardian } from "./answering";
import { DROPS, FIXED_STEP, GEMS, HURT } from "./balance";
import { register } from "./beginning";
import { isHired } from "./companions/state";
import { clearDoors, isLair, isShut, TILE } from "./floor";
import { furnishFloor } from "./floors";
import { isBeaten } from "./foes";
import { isGuard } from "./foes/bosses";
import { createFoe } from "./foes/create";
import { flies } from "./foes/flight";
import { isGuardian } from "./foes/guardian";
import { isBurdened } from "./gear";
import { gemsIn } from "./gems";
import { meetAtCamp } from "./glow";
import { guildmatesHere } from "./guildmates/gathering";
import { bringHome, giveLostPotion, lostIn } from "./guildmates/lost";
import { meetFighter } from "./guildmates/others/fighting";
import { findHurt, othersIn, readTrace, takeAlong } from "./guildmates/others/meeting";
import { noteHorde, regroup, stepHorde } from "./hordes/horde";
import { leaveCourts, noteKing } from "./kings/placing";
import { refill } from "./kings/taken";
import { findEquipment, findMythic } from "./loot";
import { leaveSanctuaries, stepCircle, touchCircle } from "./lords/circle";
import { noteLord } from "./lords/sanctuaries";
import { chanceIn } from "./luck";
import { animalsIn, calmAnimal } from "./mounts/finding";
import { chooseMount, grazersIn } from "./mounts/ranch";
import { getOff } from "./mounts/riding";
import { standingOn } from "./movement";
import { takenIn } from "./named/having";
import { eased } from "./named/named";
import { resistanceTo } from "./named/resists";
import { eat, seatsOf } from "./neighborhood/feast";
import { answerKeepsake, keepsakesIn, takeKeepsake } from "./neighborhood/keepsakes";
import { dine, isHouse, visitPlace } from "./neighborhood/places";
import { noteDeed, watchBout } from "./neighborhood/remarks";
import { giveItem, leaveGems, leaveItem } from "./pack";
import { hasGuard } from "./reach";
import { awaitedIn } from "./requests/placing";
import { answerRequest, noteWanted, reachAwaited } from "./requests/talking";
import { empty, isRestless, rise } from "./risen";
import { noteRival } from "./rivals/rivals";
import { noteStirring } from "./stirring";
import { hurt } from "./strikes";
import { craftOf } from "./styles/crafts";
import { stepDetail } from "./styles/detail";
import { hush } from "./talk";
import { leaveLair, noteHead, stepTiamat, wakeTiamat } from "./tiamat/fight";
import { noteSeal, noteTiamat, touchDoor } from "./tiamat/lair";
import { noteVeteran } from "./veterans/placing";
import { noteWanderer } from "./wandering";
import { SPIKES } from "./world/balance";
import { conditionsAt, poisonDrain } from "./world/conditions";
import {
	answerEncounter,
	encounterWith,
	meetAtDoor,
	visitAtHome,
	yieldAtDoor,
} from "./world/encounter";
import { stepLeavings } from "./world/leavings";
import { passLight, rouseLight } from "./world/lit";
import { isFirstDefeat, noteBoss } from "./world/memory";
import { isGuardianHome, nextTruth } from "./world/story";
import { slitArrows, spikeHit } from "./world/traps";

/** Where the town's transport waits, by the way down, and where the one who came back stands. */
const TOWN_SPOTS = { carrier: standingOn(33, 11), guardian: standingOn(30, 17) } as const;

/** Seconds the character has been in each room on this trip. */
const CLOCKS = new WeakMap<Room, number>();

/** The last rise of the spikes that hit each figure, so one rise never hits twice. */
const RISES = new WeakMap<Foe | Hero, number>();

/** Seconds the character has been in a room on this trip. */
export function clockOf(room: Room): number {
	return CLOCKS.get(room) ?? 0;
}

/** What the place where the character stands changes for them. */
export function conditionsOf({ hero, progress, room }: Game): Conditions {
	return conditionsAt(room, hero, {
		isHeavy: isBurdened(progress.gear),
		isDry: resistanceTo({ hero, progress }, "water") !== null,
	});
}

/** The people and places of the world that can be used here, besides the fixtures of the room. */
export function servicesOf(game: Game): ReadonlyArray<WorldFixture> {
	let { place, progress, room } = game;
	let { world } = room;
	if (world !== undefined) {
		let isWaiting = world.guardian !== null && room.foes.length === 0;
		let lost = lostIn(game, room);
		let awaited = [
			...awaitedIn(game, room),
			...othersIn(game, room),
			...keepsakesIn(game, room),
			...animalsIn(game, room),
		];
		if (lost !== null) awaited.push(lost);
		else if (isWaiting) awaited.push({ kind: "guardian", ...world.guardian! });
		return awaited.length === 0 ? world.fixtures : [...world.fixtures, ...awaited];
	}
	if (place !== "town") return [];
	let services: WorldFixture[] = room.isFeast === true ? seatsOf(progress, TILE) : [];
	services.push(...grazersIn(game));
	if (progress.world.cities.length > 0) services.push({ kind: "carrier", ...TOWN_SPOTS.carrier });
	if (isGuardianHome(progress.world) && !isHired(progress, "noa")) {
		services.push({ kind: "guardian", ...TOWN_SPOTS.guardian });
	}
	return services;
}

/** Tells what waits in the room the character has just come into, and finds whoever spends the day in it. */
export function enterRoom(game: Game): void {
	hush(game);
	for (let foe of game.room.foes.slice()) craftOf(foe.species)?.meet?.(game, foe);
	game.people = guildmatesHere(game);
	if (isShut(game.room)) game.emit("shut", game.hero);
	if (hasGuard(game.room)) game.emit("boss", game.hero);
	meetAtCamp(game);
	meetFighter(game);
	for (let room of game.rooms) if (room !== game.room) regroup(room);
	leaveCourts(game);
	leaveSanctuaries(game);
	leaveLair(game);
	refill(game);
}

/** Runs the doors, the rules and the traps of the room for a step of the fight. */
export function stepPlace(game: Game): void {
	let { floor, hero, room } = game;
	if (room.world === undefined) return;
	rouseLight(room);
	for (let figure of [hero, ...game.allies]) clearDoors(room, figure);
	let from = clockOf(room);
	let to = from + FIXED_STEP;
	CLOCKS.set(room, to);
	let { poison } = conditionsOf(game);
	if (poison > 0 && resistanceTo(game, "darkness") === null) {
		if (hero.poisoned <= 0) game.emit("spores", hero);
		sicken(hero, eased(game, { poison }), poisonDrain(room));
	}
	game.arrows.push(...slitArrows(room, { floor, from, to }));
	stepSpikes(game, to);
	stepLeavings(room, FIXED_STEP);
	stepDetail(game, { from, to });
	stepHorde(game);
	stepCircle(game);
	stepTiamat(game);
	watchBout(game);
}

/**
 * Lands the spikes on whoever stands on them while they are up. A roll passes over them, and one that
 * ends there before they go down is hit all the same.
 */
function stepSpikes(game: Game, time: number): void {
	let { floor, hero, room } = game;
	let rise = Math.floor((time + room.id * 0.7) / SPIKES.every);
	let onHero = RISES.get(hero) === rise ? null : spikeHit(room, hero, { floor, time });
	if (onHero !== null) {
		let result = game.strikeHero(onHero);
		if (result !== "dodged" && result !== "missed") RISES.set(hero, rise);
	}
	for (let foe of room.foes) {
		if (flies(foe.species) || RISES.get(foe) === rise) continue;
		let hit = spikeHit(room, foe, { floor, time });
		if (hit === null) continue;
		RISES.set(foe, rise);
		trapFoe(game, foe, hit);
	}
}

/** Lands a trap on a foe, which teaches the character nothing. */
export function trapFoe(game: Game, foe: Foe, hit: Hit): void {
	if (!isBeaten(foe)) hurt(game, foe, { damage: "pierce", ...hit }, HURT.foe);
}

/** What follows the fall of a foe: a boss opens its stairs, and the last foe of a room its doors. */
export function noteFall(game: Game, foe: Foe): void {
	noteStirring(game, foe);
	noteDeed(game, foe);
	noteWanderer(game, foe);
	noteGuardian(game, foe);
	noteRival(game, foe);
	noteWanted(game, foe);
	noteVeteran(game, foe);
	noteHorde(game, foe);
	noteKing(game, foe);
	noteLord(game, foe);
	noteHead(game, foe);
	noteTiamat(game, foe);
	let { floor, progress, room, seed } = game;
	let { boss, champion, firstBoss } = DROPS.luck;
	let chance = chanceIn(game);
	if (isGuard(foe.species) || foe.species === "forerunner") {
		let isFirst = isFirstDefeat(progress.world, floor);
		let luck = isFirst ? firstBoss : boss;
		let before = progress.world;
		progress.world = noteBoss(before, floor, progress.day);
		noteSeal(game, foe, before);
		if (room.world !== undefined) room.world.boss = null;
		leaveItem(
			game,
			findEquipment(seed, progress, { level: floor, luck, isNew: true, ...chance }),
			foe,
		);
		leaveGems(game, isFirst ? GEMS.from.firstBoss : GEMS.from.boss, foe);
		game.emit("boss-gone", foe, { species: foe.species });
	} else if (
		room.world?.kind === "champion" &&
		room.foes.length === 0 &&
		!isGuardian(foe.species)
	) {
		leaveItem(
			game,
			findEquipment(seed, progress, { level: floor, luck: champion, ...chance }),
			foe,
		);
		leaveGems(game, GEMS.from.champion, foe);
	}
	if (room.world?.shut === true && !isShut(room)) game.emit("unshut", foe);
	answerFall(game, foe);
}

/** Opens the door of the Abyss when its guardian yields, and gives the character their weapon once. */
export function giveUp(game: Game): void {
	let { hero, progress, room, seed } = game;
	if (isGuardianHome(progress.world)) return;
	let { encounter, isFirst, world } = yieldAtDoor(progress.world, progress.day);
	progress.world = world;
	game.encounter = encounter;
	game.arrows = [];
	if (room.world !== undefined) room.world.guardian = null;
	let making = { level: game.floor, taken: takenIn(game) };
	if (isFirst) leaveItem(game, findMythic(seed, progress, making), hero);
}

/** What an encounter reads of the playthrough. */
function partyOf({ floor, progress }: Game): Party<Game["progress"]> {
	return { account: progress, god: progress.god, floor, world: progress.world };
}

/** Uses something of the world: some answer at once, and the rest open an encounter. */
export function useService(game: Game, fixture: WorldFixture): void {
	let { hero, place, progress, room } = game;
	switch (fixture.kind) {
		case "merchant":
		case "repairer":
			game.trading = fixture.kind === "merchant" ? "shop" : "smith";
			game.emit("counter", fixture);
			break;
		case "banker":
			game.visiting = "bank";
			game.emit("counter", fixture);
			break;
		case "clerk":
			game.trading = "guild";
			game.emit("counter", fixture);
			break;
		case "shelter":
			getOff(game);
			hero.wounds = 0;
			hero.stamina = game.effects.stamina;
			game.emit("sheltered", hero);
			break;
		case "inn":
			getOff(game);
			game.lodge(fixture);
			break;
		case "shrine":
			if (progress.god === null) game.pray(fixture);
			else game.encounter = encounterWith(fixture, partyOf(game));
			break;
		case "circle":
			if (isLair(room)) wakeTiamat(game, fixture);
			else touchCircle(game, fixture);
			break;
		case "lair-door":
			touchDoor(game, fixture);
			break;
		case "fallen":
			search(game, fixture);
			break;
		case "lost":
			if (fixture.who === undefined) break;
			game.encounter = {
				kind: "lost",
				who: fixture.who,
				hasPotion: progress.belt.potions > 0,
			};
			break;
		case "remains":
			if (fixture.who === undefined) break;
			bringHome(game);
			game.encounter = { kind: "remains", who: fixture.who };
			break;
		case "trace":
			readTrace(game);
			break;
		case "hurt":
			findHurt(game);
			break;
		case "awaited":
			reachAwaited(game, fixture);
			break;
		case "keepsake":
			takeKeepsake(game);
			break;
		case "animal":
			calmAnimal(game);
			break;
		case "grazer":
			chooseMount(game, fixture);
			break;
		case "feast":
			eat(game);
			break;
		case "guardian": {
			if (place === "floor") {
				game.encounter = meetAtDoor(progress.world);
				break;
			}
			let { encounter, world } = visitAtHome(progress.world);
			progress.world = world;
			game.encounter = encounter;
			break;
		}
		default:
			game.encounter = encounterWith(fixture, partyOf(game));
	}
}

/** Searches somebody who fell here, once a day. Some get up instead, and keep what they had until they fall again. */
function search(game: Game, fixture: WorldFixture): void {
	let { current, floor, hero, progress, seed } = game;
	let item = findEquipment(seed, progress, {
		level: floor,
		most: DROPS.most,
		...chanceIn(game),
	});
	if (isRestless(seed, { day: progress.day, floor, room: current })) {
		rise(game, fixture, item);
		return;
	}
	empty(game, fixture);
	leaveItem(game, item, hero);
	game.emit("searched", fixture, { item });
}

/**
 * Opens a counter of the town. The Guild registers a new character before anything else, and later tells
 * what it knows to whoever has earned its trust. The smith explains the first gem before trading.
 */
export function openCounter(game: Game): void {
	let { building, progress } = game;
	if (building === null || building === "church") return;
	if (isHouse(building)) {
		visitPlace(game, building);
		return;
	}
	if (building === "bank") {
		game.visiting = building;
		return;
	}
	if (building === "guild" && !progress.registered) {
		game.welcome = register(progress, game.seed);
		game.emit("registered", game.hero);
		return;
	}
	if (building === "smith" && !progress.knowsGems && gemsIn(progress) > 0) {
		progress.knowsGems = true;
		game.isTaught = true;
		return;
	}
	let truth = building === "guild" ? nextTruth(progress.world, progress) : null;
	if (truth === null) game.trading = building;
	else game.encounter = { kind: "truth", truth };
}

/** Answers what the character stopped for, and does what follows from it. */
export function answer(game: Game, by: EncounterAnswer): void {
	let before = game.encounter;
	if (before === null) return;
	if (before.kind === "lost" && by === "accept") {
		if (giveLostPotion(game)) game.encounter = { kind: "thanks", who: before.who };
		return;
	}
	if (before.kind === "hurt") {
		game.encounter = null;
		if (by === "accept" && before.canCome) takeAlong(game);
		return;
	}
	if (before.kind === "request") {
		answerRequest(game, by);
		return;
	}
	if (before.kind === "keepsake") {
		answerKeepsake(game, by === "accept");
		return;
	}
	if (before.kind === "kitchen") {
		if (by === "accept") dine(game);
		else game.encounter = null;
		return;
	}
	let { hero, progress } = game;
	let { account, consequence, encounter, world } = answerEncounter(before, by, partyOf(game));
	Object.assign(progress, account, { world });
	game.encounter = encounter;
	switch (consequence?.kind) {
		case "fight":
			startGuardian(game);
			break;
		case "travel":
			game.travelTo(consequence.to);
			break;
		case "prays":
			game.pray(hero);
			break;
		case "blessed":
		case "refused":
			game.emit(consequence.kind, hero);
			break;
		case "inherited":
			for (let one of game.room.world?.fixtures ?? []) if (one.kind === "grave") one.used = true;
			giveItem(game, consequence.item);
			break;
	}
	if (encounter !== null) return;
	if (before.kind === "truth") game.trading = "guild";
	if (before.kind === "scene" && before.scene === "opening") openDoor(game);
}

/** The one who went before raises their guard where they stood. */
function startGuardian(game: Game): void {
	let { floor, room } = game;
	let at = room.world?.guardian ?? null;
	if (at === null) return;
	let guardian = createFoe(1, "forerunner", at, { floor });
	guardian.action = { kind: "hunt", time: 0 };
	room.foes.push(guardian);
	game.emit("boss", at);
}

/** Changes the room of the shut door for the one with its stairs, with whatever lies on its floor. */
function openDoor(game: Game): void {
	let { current, floor, progress, room, rooms, seed } = game;
	let opened = furnishFloor(seed, progress, floor)[current];
	if (opened === undefined) return;
	let loot = room.fixtures.filter(({ kind }) => kind === "loot" || kind === "bag");
	opened.fixtures = [...opened.fixtures.filter(({ kind }) => kind !== "bag"), ...loot];
	opened.crystals = room.crystals;
	opened.foes = [];
	opened.visited = true;
	passLight(room, opened);
	rooms[current] = opened;
	game.emit("unshut", game.hero);
}
