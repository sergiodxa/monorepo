/**
 * How the character moves between places: through the doors of the town, down and up the floors of the
 * dungeon, from room to room, and home. It keeps each floor of a trip as it was left, and the streets.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { Game } from "./engine";
import type { WalkedFloor } from "./trip/changes";
import type { SavedTrip } from "./trip/save";
import type { BuildingId, Facing, Fixture, InteriorId, Person, Room, Side, Vector } from "./types";

import { cure } from "./ailing";
import { bringAllies, dismissAll, restoreAllies } from "./allies/company";
import { followGuardian } from "./answering";
import { FIXED_STEP, GLOW } from "./balance";
import { enterRoom } from "./below";
import { BEFORE_STATUE } from "./church";
import { TRUST } from "./companions/balance";
import { joinCompanions, lookAround, restoreCompanions } from "./companions/company";
import { endContracts, voidContracts } from "./companions/contract";
import { restoreEscort } from "./companions/escorts";
import { noVoices } from "./companions/voice";
import { waitingOutside } from "./companions/waiting";
import { noWarnings } from "./companions/warnings";
import { restedFor } from "./days";
import { endTrip } from "./economy/home";
import { greatIn } from "./finds";
import {
	arrivalOn,
	besideEnd,
	cornerOf,
	createChurch,
	createInterior,
	createKeeper,
	endOf,
	clearDoors,
	isShut,
	OPPOSITE,
	sizeOf,
	PASSAGE_IN,
	STEPS,
	TILE,
	stepOffFurniture,
} from "./floor";
import { closePassage, furnishFloor, hasPassage, openPassage } from "./floors";
import { isAwake } from "./foes";
import { forebodingOn } from "./foreboding";
import { createGlow, followHero, meetGlow, sweepRoom } from "./glow";
import { placeMission, skipCrossing, tell, tellFlight } from "./growing";
import { gateAt } from "./growth/prayer";
import { newTrip } from "./growth/witness";
import { guildmatesHere, strollersOn } from "./guildmates/gathering";
import { meetFighter } from "./guildmates/others/fighting";
import { comeBack } from "./guildmates/others/meeting";
import { placeOthers } from "./guildmates/others/placing";
import { calendarOf } from "./guildmates/whereabouts";
import { createHomeOf, createVisitRoom, hasVisitRoom, stageOf } from "./homes";
import { placeLife } from "./life/placing";
import { scarceFor } from "./life/wild";
import { settleLuck } from "./luck";
import { placeAnimal } from "./mounts/finding";
import { fillField } from "./mounts/herd";
import { hasRanch, tellRanch } from "./mounts/ranch";
import { restoreMount } from "./mounts/riding";
import { isFeast } from "./neighborhood/feast";
import { tellPlaces } from "./neighborhood/places";
import { settlePlaces } from "./neighborhood/town";
import { isLoot, isSmall } from "./pack";
import { createPeople } from "./people";
import { isOnWay, REACH } from "./reach";
import { loseEscort, placeTraveler, setOutWithEscort } from "./requests/escorts";
import { followWanted, placeWanted } from "./requests/placing";
import { placeRivals } from "./rivals/rivals";
import { createHero, HOME_SPOT } from "./start";
import { placeGolden } from "./styles/slimes/golden";
import { placeMimic } from "./styles/wild/false-chest";
import { hush } from "./talk";
import { DOORSTEP as LAIR_DOORSTEP, STAIRS } from "./tiamat/balance";
import { beyondStairs } from "./tiamat/lair";
import { createTown } from "./town";
import { describeTrip, rebuildFloors } from "./trip/changes";
import { isVeiled } from "./veil";
import { placeVeteran } from "./veterans/placing";
import { followWanderer, placeWanderer } from "./wandering";
import { comeHome, chartRooms, visitCity } from "./world/memory";
import { isCity } from "./world/strata";
import { createWorshippers } from "./worshippers";
import { endPractice, raiseDummy } from "./yard";

/** Where the character stands for each way of coming to a floor. */
const ARRIVALS = { entrance: "above", end: "below", trip: "trip" } as const;

/** The buildings with a counter. */
const INTERIORS: ReadonlySet<BuildingId | undefined> = new Set<BuildingId>([
	"guild",
	"smith",
	"shop",
	"church",
	"bank",
	"house-1",
	"house-5",
]);

/** Whether a building of the town has an inside, besides their home. The door may still be shut today. */
export function isInterior(building: BuildingId | undefined): building is InteriorId {
	return INTERIORS.has(building);
}

/** How far in front of a door of the town the character comes out. */
const DOORSTEP = 11;

/** How far from the foot of a door the character stands once inside, in pixels. */
const DOORMAT = 10;

/** Whether something on the floor is close enough for the character to pick up. */
function isAtFeet(hero: Vector, { x, y }: Vector): boolean {
	return Math.hypot(x - hero.x, y - hero.y) <= REACH.crystal;
}

/** The moves of one playthrough. */
export class Ways {
	readonly #game: Game;
	/** Decides where the people of the town start from. */
	readonly #strolls: SeededRandom;
	/** The floors walked on this trip, as they were left. */
	#floors = new Map<number, WalkedFloor>();
	/** Seconds of this trip, which a good rest wears off with. */
	elapsed = Infinity;
	/** The streets and who is in them, which go on from where they were on every visit. */
	#town: { room: Room; people: Person[] } | null = null;
	/** The way out the character's feet touch, so each time they step on one takes it once. */
	#touched: Fixture | null = null;
	/**
	 * Where the character came out of the last way, until they let go of the direction or move on. It
	 * keeps a direction still held from taking them straight back.
	 */
	#arrival: Vector | null = null;

	/** Moves the character of a game, whose streets fill with people by a stream of chance. */
	constructor(game: Game, strolls: SeededRandom) {
		this.#game = game;
		this.#strolls = strolls;
	}

	/** Moves to the next room once the character walks past the edge of this one. */
	leaveRoom(): void {
		let game = this.#game;
		let { hero, room } = game;
		let { columns, rows } = sizeOf(room);
		let [width, height] = [columns * TILE, rows * TILE];
		let side: Side | null = null;
		if (hero.y < 8) side = "up";
		else if (hero.y > height - 3) side = "down";
		else if (hero.x < 7) side = "left";
		else if (hero.x > width - 7) side = "right";
		if (side === null) return;
		let next = room.doors[side];
		if (next === undefined || isShut(room)) return;

		sweepRoom(game);
		tellFlight(game);
		let from = cornerOf(game.rooms, room);
		game.travel = { from: game.current, side, time: 0 };
		game.current = next;
		game.arrows = [];
		game.magic.leave();
		let step = STEPS[side];
		let to = cornerOf(game.rooms, game.room);
		if (step.x !== 0) {
			hero.x = OPPOSITE[side] === "left" ? 14 : sizeOf(game.room).columns * TILE - 14;
			hero.y += from.y - to.y;
		} else hero.x += from.x - to.x;
		if (step.y !== 0) hero.y = OPPOSITE[side] === "up" ? 18 : sizeOf(game.room).rows * TILE - 8;
		game.room.visited = true;
		clearDoors(game.room, hero);
		followHero(game, step);
		bringAllies(game);
		followWanderer(game);
		followGuardian(game);
		game.emit("travelled", hero);
		enterRoom(game);
	}

	/**
	 * The way out the character has just walked into, or null without one to take. Foes awake close it, save the
	 * stairs to one they do not see and those of the lair, which nothing closes; reached during a fight, or with a crystal beside it and no glow to take
	 * it, it waits to be stepped on again.
	 */
	steppedOn(move: Vector): Fixture | null {
		let game = this.#game;
		let { hero } = game;
		let from = this.#arrival;
		let isStill = move.x === 0 && move.y === 0;
		if (
			from !== null &&
			(isStill || Math.hypot(hero.x - from.x, hero.y - from.y) > REACH.fixture)
		) {
			this.#arrival = null;
		}
		let before = this.#touched;
		let way = game.room.fixtures.find((fixture) => isOnWay(game, fixture, move)) ?? null;
		this.#touched = way;
		if (way === null || way === before || this.#arrival !== null) return null;
		if (way.kind === "stairs-down" && game.isGuarded) {
			game.emit("guarded", way);
			return null;
		}
		let isFree = way.kind === "lair-stairs";
		let isOpen =
			isFree || (isVeiled(hero) && (way.kind === "stairs-down" || way.kind === "stairs-up"));
		if (hero.action.kind !== "free" || (!isOpen && game.room.foes.some(isAwake))) return null;
		let isBeside = ({ x, y }: Vector) => Math.hypot(x - way.x, y - way.y) < REACH.fixture;
		return game.glow === null && game.room.crystals.some(isBeside) ? null : way;
	}

	/** Has the character stand still after using something, so the way under their feet waits for a new step. */
	settle(): void {
		let game = this.#game;
		let { x, y } = game.hero;
		let still = { x: 0, y: 0 };
		this.#touched = game.room.fixtures.find((fixture) => isOnWay(game, fixture, still)) ?? null;
		this.#arrival = { x, y };
	}

	/** Goes through a door, from either side, or finds the building closed. */
	open(door: Fixture): void {
		let game = this.#game;
		let { building } = door;
		if (game.place !== "town") this.goToTown(building!);
		else if (building === "home") this.goHome();
		else if (isInterior(building) && game.opens(building)) this.goInside(building);
		else {
			game.emit("closed", door, { building: door.building });
			return;
		}
		game.emit("door", game.hero);
	}

	/** A floor as this trip left it, or with its foes back and any dropped bag where it fell. */
	#floorAt(floor: number): Room[] {
		let game = this.#game;
		let known = this.#floors.get(floor);
		if (known !== undefined) return known.rooms;
		let rooms = furnishFloor(game.seed, game.progress, floor);
		placeMission(game.seed, game.progress, { floor, rooms });
		placeRivals(game.seed, game.progress, { floor, rooms });
		placeWanted(game.seed, game.progress, { floor, rooms });
		placeWanderer(game.seed, game.progress, { floor, rooms });
		placeVeteran(game.seed, game.progress, { floor, rooms });
		placeMimic(game.seed, game.progress, { floor, rooms });
		placeGolden(game.seed, game.progress, { floor, rooms });
		let scarce = scarceFor(game.progress);
		placeLife(game.seed, game.progress, { floor, rooms, scarce });
		placeOthers(game.seed, game.progress, { floor, rooms });
		placeAnimal(game.seed, game.progress, { floor, rooms });
		this.#floors.set(floor, { day: game.progress.day, rooms, isLively: true, scarce });
		return rooms;
	}

	/** Every room of the floors walked on this trip, as they were left. */
	get rooms(): Room[] {
		return [...this.#floors.values()].flatMap(({ rooms }) => rooms);
	}

	/** The trip in progress as a save keeps it. */
	describe(): SavedTrip {
		return describeTrip(this.#game, this.#floors, this.elapsed);
	}

	/**
	 * Goes on with a saved trip where it was left, with its foes back at their posts. Answers whether it
	 * could; one that is not possible leaves the character at home, back from it with nothing it carried.
	 */
	resume(trip: SavedTrip): boolean {
		let game = this.#game;
		let { hero, progress, seed } = game;
		let floors = rebuildFloors(seed, progress, trip);
		if (floors === null) {
			progress.economy = endTrip(progress.economy);
			progress.world = comeHome(progress.world);
			voidContracts(progress);
			return false;
		}
		let { burning, carried, elapsed, facing, floor, memory, poisoned, room, shards } = trip;
		let { slowed, stamina, tireless = 0, venom, wounds } = trip;
		this.#floors = floors;
		this.elapsed = elapsed;
		game.place = "floor";
		game.floor = floor;
		game.current = room;
		game.trip = memory;
		game.carried = carried;
		game.shards = shards;
		game.rooms = floors.get(floor)!.rooms;
		let at = stepOffFurniture(game.room, trip);
		Object.assign(hero, { ...at, facing, wounds, burning, slowed, poisoned, venom, tireless });
		hero.stamina = Math.min(stamina, game.effects.stamina);
		if (trip.mount !== undefined) restoreMount(game, trip.mount);
		game.magic.mana = trip.mana;
		game.magic.fit(game.magicStats);
		if (progress.hasGlow) game.glow = createGlow(hero);
		restoreCompanions(game, trip.companions ?? []);
		if (trip.escort !== undefined) restoreEscort(game, trip.escort);
		restoreAllies(game, trip.allies ?? []);
		game.lastBeaten = trip.lastBeaten ?? null;
		game.lucky = trip.lucky ?? [];
		game.refused =
			game.room.fixtures.find((one) => isLoot(one) && isSmall(one) && isAtFeet(hero, one)) ?? null;
		this.settle();
		meetFighter(game);
		game.people = guildmatesHere(game);
		game.emit("arrived", hero);
		return true;
	}

	/**
	 * Goes down to the entrance of a floor, or where a trip leaves the character on it, unless the Guild stops
	 * them: unregistered, or below its level.
	 */
	descend(floor: number, at: "entrance" | "trip" = "entrance"): void {
		let game = this.#game;
		let { deepest, growth, registered } = game.progress;
		game.gate = registered ? gateAt(floor, growth, deepest) : { kind: "guild" };
		if (game.gate === null) this.enter(floor, at);
	}

	/** Comes out on a floor: at its entrance, beside its way down from below, or where a trip leaves the character. */
	enter(floor: number, at: "entrance" | "end" | "trip"): void {
		let game = this.#game;
		let { progress } = game;
		let isLeaving = game.floor === 0;
		let isLate = isLeaving && progress.deepest >= GLOW.joins;
		sweepRoom(game);
		let left = isLeaving ? 0 : greatIn(game.rooms).length;
		let mana = game.magicStats.mana;
		if (isLeaving) game.trip = newTrip();
		else tellFlight(game);
		tell(game, { kind: "arrived", floor });
		game.place = "floor";
		this.#leaveTown();
		game.floor = floor;
		settleLuck(game);
		if (isLeaving) {
			this.#setOut(mana);
			joinCompanions(game);
			setOutWithEscort(game);
		}
		let isNew = !this.#floors.has(floor);
		game.rooms = this.#floorAt(floor);
		let foreboding = isNew ? forebodingOn(progress, game) : null;
		followWanted(game);
		progress.deepest = Math.max(progress.deepest, floor);
		if (isCity(floor)) progress.world = visitCity(progress.world, floor);
		let { room, ...spot } = arrivalOn(game.rooms, ARRIVALS[at]);
		this.#stand(room, spot);
		lookAround(game);
		game.emit("arrived", game.hero, {
			...(left > 0 ? { count: left } : {}),
			...(foreboding === null ? {} : { foreboding }),
		});
		if (isLate) meetGlow(game, game.hero);
		game.note({ kind: "depth", floor });
	}

	/** Begins a trip with whatever the bed and the blessing add to the full bars. */
	#setOut(mana: number): void {
		let game = this.#game;
		this.elapsed = 0;
		game.voices = noVoices();
		game.warnings = noWarnings();
		if (game.progress.hasGlow) game.glow = createGlow(game.hero);
		game.hero.stamina = game.effects.stamina;
		game.magic.mana *= game.magicStats.mana / mana;
	}

	/** Counts the trip's time, and takes back what the bed gave once a good rest wears off. */
	tire(): void {
		let game = this.#game;
		let before = this.elapsed;
		this.elapsed += FIXED_STEP;
		let end = restedFor(game.progress);
		if (before >= end || this.elapsed < end) return;
		game.hero.stamina = Math.min(game.hero.stamina, game.effects.stamina);
		game.magic.fit(game.magicStats);
	}

	/** Puts the character at a point of a room, facing whoever plays unless told otherwise. */
	#stand(room: number, { x, y }: Vector, facing: Facing = "down"): void {
		let game = this.#game;
		game.current = room;
		game.room.visited = true;
		followWanderer(game);
		followGuardian(game);
		game.arrows = [];
		game.magic.leave();
		Object.assign(game.hero, { x, y, facing });
		followHero(game);
		bringAllies(game);
		game.emit("travelled", game.hero);
		enterRoom(game);
	}

	/** Takes the stairs of the lair of Tiamat, down through its door or back up to it. */
	takeLairStairs(): void {
		let game = this.#game;
		let ways = beyondStairs(game);
		if (ways === null) return;
		let { door, host, lair } = ways;
		sweepRoom(game);
		if (game.room === lair) this.#stand(host.id, { x: door.x, y: LAIR_DOORSTEP });
		else this.#stand(lair.id, { x: STAIRS.x, y: STAIRS.landing }, "up");
	}

	/** Takes the passage between a floor's two stairs, which stays open once used from the far side. */
	cross(): void {
		let game = this.#game;
		let { floor, progress, rooms } = game;
		sweepRoom(game);
		if (game.current === 0) {
			this.#stand(endOf(rooms), besideEnd(rooms[endOf(rooms)]!).left);
			skipCrossing(game);
			return;
		}
		let isNew = !hasPassage(progress, floor);
		if (!progress.passages.includes(floor)) progress.passages.push(floor);
		openPassage(rooms);
		this.#stand(0, PASSAGE_IN.landing);
		skipCrossing(game);
		if (isNew) game.emit("opened", game.hero);
	}

	/** Has the passage of every floor of the trip open or closed as the playthrough has it now. */
	fitPassages(): void {
		for (let [floor, { rooms }] of this.#floors) {
			if (hasPassage(this.#game.progress, floor)) openPassage(rooms);
			else closePassage(rooms);
		}
	}

	/**
	 * Has every floor of the trip, or only one, be new the next time the character comes to it, which leaves the
	 * one they are on as it is. What they walked stays on the map, and counts for the trust of their company.
	 */
	forgetFloors(only?: number): void {
		let game = this.#game;
		let { progress } = game;
		if (this.#floors.size >= TRUST.floors) {
			progress.company = { ...progress.company, hasDeed: true };
		}
		for (let floor of this.#floors.keys()) {
			if (floor === game.floor || (only !== undefined && floor !== only)) continue;
			this.#chart(floor);
			this.#floors.delete(floor);
		}
	}

	/** Adds what was walked of a floor on this trip to the map. */
	#chart(floor: number): void {
		let { progress } = this.#game;
		let known = this.#floors.get(floor)?.rooms ?? [];
		let walked = known.filter(({ visited }) => visited).map(({ id }) => id);
		progress.world = chartRooms(progress.world, floor, walked);
	}

	/** Ends a trip: the crystals in the bag are safe, what ailed the character is over, and foes come back. */
	#leaveDungeon(...rooms: Room[]): void {
		let game = this.#game;
		if (game.floor > 0 && game.hero.action.kind !== "fallen") {
			sweepRoom(game);
			tellFlight(game);
			tell(game, { kind: "left" });
		}
		if (game.floor > 0) {
			game.progress.economy = endTrip(game.progress.economy);
			let hasFallen = game.hero.action.kind === "fallen";
			endContracts(game, { floors: this.#floors.size, hasFallen });
			loseEscort(game, hasFallen ? "fell" : "returned");
			comeBack(game, game.floor, hasFallen);
		}
		this.elapsed = Infinity;
		game.floor = 0;
		for (let floor of this.#floors.keys()) this.#chart(floor);
		this.#floors.clear();
		game.rooms = rooms;
		game.current = 0;
		game.arrows = [];
		game.magic.leave();
		game.travel = null;
		cure(game.hero);
		let { carried } = game;
		game.progress.crystals += carried;
		game.carried = 0;
		game.shards = 0;
		game.refused = null;
		game.fresh = null;
		game.glow = null;
		dismissAll(game);
		if (carried > 0) game.note({ kind: "crystals", count: carried });
	}

	/** Leaves the streets, and whoever was speaking there. */
	#leaveTown(): void {
		let game = this.#game;
		endPractice(game);
		hush(game);
		game.people = [];
	}

	/** The streets as they were left, or built again around a home the character has just moved to. */
	#streets(): { room: Room; people: Person[] } {
		let game = this.#game;
		let { home } = game.progress.economy;
		let isToday = isFeast(game.progress.day);
		let isRanch = hasRanch(game.progress);
		if (this.#town !== null && stageOf(this.#town.room) === home) {
			let { room } = this.#town;
			if (room.isFeast === isToday && room.isRanch === isRanch) return this.#town;
		}
		let room = createTown(home, isToday, isRanch);
		raiseDummy(room);
		this.#town = { room, people: createPeople(this.#strolls) };
		return this.#town;
	}

	/** Comes out to the town, in front of a building's door or of the way down to the dungeon. */
	goToTown(from: BuildingId | "dungeon"): void {
		let game = this.#game;
		let { people, room } = this.#streets();
		hush(game);
		game.place = "town";
		game.building = null;
		game.keeper = null;
		this.#leaveDungeon(room);
		let strollers = strollersOn(people, game);
		settlePlaces(strollers, game.progress);
		placeTraveler(people, game.progress, { isAtOnce: true });
		game.people = [...strollers, ...waitingOutside(game)];
		if (room.isFeast === true && from === "home") game.emit("feast", game.hero);
		tellPlaces(game);
		fillField(game);
		tellRanch(game);
		let way = room.fixtures.find(({ building, kind }) => from === (building ?? kind))!;
		Object.assign(game.hero, { x: way.x, y: way.y + DOORSTEP, facing: "down", buffer: null });
	}

	/** Goes into a building of the town, up to the inner side of its door. */
	goInside(building: InteriorId): void {
		let game = this.#game;
		game.place = "interior";
		game.building = building;
		game.keeper = null;
		this.#leaveTown();
		if (building === "church") {
			this.#leaveDungeon(createChurch());
			let { day } = game.progress;
			let calendar = calendarOf(game.seed, game.progress);
			game.people = createWorshippers(game.seed, day, calendar);
		} else if (hasVisitRoom(building)) {
			this.#leaveDungeon(createVisitRoom(building));
		} else {
			game.keeper = createKeeper(building);
			this.#leaveDungeon(createInterior(building));
			if (building === "guild") game.people = guildmatesHere(game);
		}
		let { x, y } = game.room.fixtures.find(({ kind }) => kind === "door")!;
		Object.assign(game.hero, { x, y: y - DOORMAT, facing: "up", buffer: null });
	}

	/** Wakes in the church after a fall, before its statue. */
	wake(): void {
		let game = this.#game;
		this.goInside("church");
		this.#endRoad(BEFORE_STATUE);
		game.hero = createHero(BEFORE_STATUE, game.progress, game.effects);
	}

	/** Ends the blessing of the road, once the character is safe in the city. */
	#endRoad(at: Vector): void {
		let { progress } = this.#game;
		if (progress.world.blessing !== null) this.#game.emit("unblessed", at);
		progress.world = comeHome(progress.world);
	}

	/** Comes in through the door of the home, with whatever was in the bag kept in the chest. */
	goHome(): void {
		let game = this.#game;
		game.place = "home";
		this.#leaveTown();
		this.#leaveDungeon(...createHomeOf(game.progress.economy.home));
		game.current = 0;
		this.#endRoad(HOME_SPOT.door);
		Object.assign(game.hero, { ...HOME_SPOT.door, facing: "up", buffer: null });
	}
}
