/**
 * The game's rules put together: it owns the character, the floor and what stays between trips, and
 * advances all of it one fixed step at a time from what the player holds down. It knows nothing about
 * screens, sound or devices, so a test or a scripted player can run it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";
import type { Result } from "@sdxc/result";

import { createRandom } from "@sdxc/random";

import type { Hit } from "./combat";
import type { GrowthEffects, Moment } from "./growth/effects";
import type { Track } from "./growth/missions";
import type { Gate, Prayer } from "./growth/prayer";
import type { Trip } from "./growth/types";
import type { VisitId } from "./homes";
import type { ItemError } from "./inventory";
import type { Deed } from "./jobs";
import type { SpellEvent, SpellWorld } from "./magic/field";
import type { MagicStats } from "./magic/progress";
import type { SpellId } from "./magic/spells";
import type { Attribute } from "./progress";
import type { Usable } from "./reach";
import type { Landed } from "./strikes";
import type { Spoken } from "./talk";
import type {
	Arrow,
	BuildingId,
	Controls,
	Fixture,
	Foe,
	GameEvent,
	GodId,
	Hero,
	InteriorId,
	Item,
	Keeper,
	Person,
	Progress,
	Room,
	Side,
	Speech,
	TradeId,
	Vector,
} from "./types";
import type { Conditions } from "./world/conditions";
import type { Encounter, EncounterAnswer } from "./world/encounter";
import type { WorldFixture } from "./world/types";
import type { Practice } from "./yard";

import { robBags } from "./bags";
import { CAMP, DAY, EXPERIENCE, FIXED_STEP } from "./balance";
import {
	answer,
	clockOf,
	conditionsOf,
	enterRoom,
	openCounter,
	servicesOf,
	stepPlace,
	trapFoe,
	useService,
} from "./below";
import { createSpellWorld, magicOf, stepMagic } from "./casting";
import { helped, passMorning, payForRescue, restedFor } from "./days";
import { endTrip, rest } from "./economy/home";
import {
	arrivalOn,
	createChurch,
	createInterior,
	createKeeper,
	endOf,
	isShut,
	OPPOSITE,
	sizeOf,
	STEPS,
	TILE,
	BESIDE,
} from "./floor";
import { furnishFloor, openPassage } from "./floors";
import { isAwake, stepArrows, stepFoe } from "./foes";
import { isBoss } from "./foes/bosses";
import { weigh } from "./gear";
import { favored } from "./gods";
import {
	nearHero,
	placeMission,
	rollThrough,
	stepMission,
	tell,
	tellFlight,
	tracksOn,
} from "./growing";
import { CALM, effectsOf } from "./growth/effects";
import { learned, worthOf } from "./growth/layers";
import { answerPrayer, beginPrayer, gateAt } from "./growth/prayer";
import { newTrip } from "./growth/witness";
import { stepHero } from "./hero";
import { bedsideOf, createHomeOf, createVisitRoom, stageOf } from "./homes";
import { discardItem } from "./inventory";
import { skillWith } from "./items";
import { noteDeed, turnBoard } from "./jobs";
import { Aim } from "./magic/aim";
import { Magic } from "./magic/magic";
import { forgetSpell, giveFirstSpell, knownSpell, learnSpell } from "./magic/progress";
import { collect, leaveItem, recoverBag, unlock } from "./pack";
import { createPeople, stepPeople } from "./people";
import { applyExperience, hasExperience, noAttributes, powerFrom } from "./progress";
import { fixtureNear, hasGuard, isOnWay, isService, listenerNear, REACH } from "./reach";
import { moveReputation } from "./reputation";
import { createHero, HOME_SPOT, newProgress, NO_CONTROLS } from "./start";
import { ailHero, alert, returnHit, stepSign, strikeFoe, strikeHero, suffer } from "./strikes";
import { endFarTalk, hush, speakTo } from "./talk";
import { passTime } from "./time";
import { createTown } from "./town";
import { AILMENTS } from "./weapons/effects";
import { comeHome, settleWorld, visitCity } from "./world/memory";
import { isCity } from "./world/strata";
import { endPractice, raiseDummy, stepPractice, watchYard } from "./yard";

export { newProgress, NO_CONTROLS };

/** How long the screen takes to move to the next room; the fight waits meanwhile. */
export const TRAVEL_TIME = 0.32;

/** The buildings with a counter. */
const INTERIORS: ReadonlySet<BuildingId | undefined> = new Set<BuildingId>([
	"guild",
	"smith",
	"shop",
	"church",
	"bank",
	"workshop",
]);

/** Whether the character can go inside a building of the town, besides their home. */
function isInterior(building: BuildingId | undefined): building is InteriorId {
	return INTERIORS.has(building);
}

/** How a playthrough opens. */
export interface GameOptions {
	/** Where the character is: rested by their bed, or before the altars to choose a god. */
	from?: "bed" | "church";
}

/** How far in front of a door of the town the character comes out. */
const DOORSTEP = 11;

/** One playthrough, from the character's room down to the floor and back. */
export class Game {
	readonly seed: number;
	/** Where the character is: their own room, the town, inside one of its buildings, or the dungeon. */
	place: "home" | "town" | "interior" | "floor" = "home";
	/** The building of the town the character is inside of, or null at home and outside. */
	building: InteriorId | null = null;
	/** Who stands behind the counter, or null outside the buildings that trade. */
	keeper: Keeper | null = null;
	/** The building the character is trading with; the game waits until {@link closeTrade}. */
	trading: TradeId | null = null;
	/** The bank or the workshop the character is at the counter of; the game waits until {@link closeVisit}. */
	visiting: VisitId | null = null;
	/** What the character practices with in the yard of their home, or null anywhere else. */
	practice: Practice | null = null;
	/** The god whose altar the character is looking at; the game waits until they choose or leave it. */
	choosing: GodId | null = null;
	/** The floor of the dungeon the character is on, or 0 outside it. */
	floor = 0;
	rooms: Room[];
	hero: Hero;
	arrows: Arrow[] = [];
	progress: Progress;
	/** The value of the crystals in the bag, at risk until the character is out. */
	carried = 0;
	/** How many crystals those are, which is what fills the pouch of the bag. */
	shards = 0;
	/** Where the right stick points, and for a moment after it is let go. */
	readonly aim = new Aim();
	/** Whether the character is running, which foes hear from further away. */
	running = false;
	/** Everyone in the streets; empty outside the town. */
	people: Person[] = [];
	/** What someone is saying to the character, or null when nobody is. */
	speech: Speech | null = null;
	/** The move between two rooms, while it lasts. */
	travel: { from: number; side: Side; time: number } | null = null;
	/** The number of the room the character is in. */
	current = 0;
	/** What the character stands on and leaves there, for lack of room or because they just dropped it. */
	refused: Vector | null = null;
	/** The character's magic: its mana, its cooldowns and what the spells in the room are doing. */
	readonly magic: Magic;
	/** Whether the chest at home is open; the game waits until {@link closeChest}. */
	storing = false;
	/** The grimoire being read; the game waits until its spell is learned or it is closed. */
	reading: { id: string; spell: SpellId } | null = null;
	/** The step of a prayer the player is reading; the game waits until {@link answerPrayer}. */
	prayer: Prayer | null = null;
	/** Where the Guild has just stopped the character; the game waits until {@link closeGate}. */
	gate: Gate | null = null;
	/** What the growth remembers of this trip. */
	trip: Trip = newTrip();
	/** What the character stopped for in the world below; the game waits for {@link answerEncounter}. */
	encounter: Encounter | null = null;
	/** The floors walked on this trip, as they were left. */
	#floors = new Map<number, Room[]>();
	/** Seconds of this trip, which a good rest wears off with. */
	#elapsed = Infinity;
	#events: GameEvent[] = [];
	/** What the spells see of the room and touch in it. */
	readonly #spells: SpellWorld;
	#spellEvents: SpellEvent[] = [];
	#held: Controls = NO_CONTROLS;
	/** The streets and who is in them, which go on from where they were on every visit. */
	#town: { room: Room; people: Person[] } | null = null;
	/** Decides where the people of the town walk. */
	#strolls: SeededRandom;
	/** How many times each person has spoken, which picks their next line. */
	#spoken: Spoken = new Map();
	/** The way out the character's feet touch, so each time they step on one takes it once. */
	#touched: Fixture | null = null;
	/**
	 * Where the character came out of the last way, until they let go of the direction or move on. It
	 * keeps a direction still held from taking them straight back.
	 */
	#arrival: Vector | null = null;

	/** Opens a playthrough, at home unless it is told otherwise. */
	constructor(
		seed: number,
		progress: Progress = newProgress(),
		{ from = "bed" }: GameOptions = {},
	) {
		progress.jobs.depth ??= progress.deepest;
		progress.world = settleWorld(progress.world, progress.deepest);
		giveFirstSpell(progress.magic, progress.god);
		this.seed = seed;
		this.#strolls = createRandom(`${seed}/people`);
		this.rooms = [createHomeOf(progress.economy.home)];
		this.progress = progress;
		this.magic = new Magic(progress.magic, magicOf(progress, this.#fitnessIn(CALM)));
		let echoes = createRandom(`${seed}/echoes`);
		this.#spells = createSpellWorld(this, {
			note: (event) => this.#spellEvents.push(event),
			random: () => echoes.next(),
		});
		this.hero = createHero(bedsideOf(this.room), progress, this.#fitnessIn(CALM));
		if (from === "church") this.#goInside("church");
	}

	/** What the attributes, the weight of the armor, a foe's slowness and the place change right now. */
	get effects(): GrowthEffects {
		let fitness = this.#fitness;
		let { cost, recovery, speed } = conditionsOf(this);
		let slowed = this.hero.slowed > 0 ? AILMENTS.slow : 1;
		return {
			...fitness,
			speed: fitness.speed * slowed * speed,
			cost: fitness.cost * cost,
			recovery: fitness.recovery * recovery,
		};
	}

	/** What the place where the character stands does to them; its `sight` counts their skills too. */
	get conditions(): Conditions {
		let conditions = conditionsOf(this);
		return { ...conditions, sight: conditions.sight * this.#fitness.light };
	}

	/** Whether a menu the character opened holds the game still. */
	get isPaused(): boolean {
		let { choosing, gate, prayer, reading, storing, trading, visiting } = this;
		return (
			storing || [choosing, gate, prayer, reading, trading, visiting].some((open) => open !== null)
		);
	}

	/** Seconds spent in this room on this trip, which the traps keep their time by. */
	get clock(): number {
		return clockOf(this.room);
	}

	/** Whether a boss still closes the stairs of this room. */
	get isGuarded(): boolean {
		return hasGuard(this.room);
	}

	/** The people and places of the world to use here, besides the fixtures of the room. */
	get services(): ReadonlyArray<WorldFixture> {
		return servicesOf(this);
	}

	/** What the character can do with their wounds and the foes around them. */
	get #fitness(): GrowthEffects {
		return this.#fitnessIn({ near: nearHero(this), wounds: this.hero.wounds });
	}

	/** The tracks of the prey on this floor, which each lead to a door; empty without a hunt. */
	get tracks(): ReadonlyArray<Track> {
		return tracksOn(this.rooms);
	}

	/**
	 * What every layer, the skills and the weight of the armor change. The weapon held decides which
	 * attributes its power comes from, and the skills multiply that.
	 */
	#fitnessIn(moment: Moment): GrowthEffects {
		let { attributes, gear, growth } = this.progress;
		let effects = effectsOf(growth, attributes, moment);
		let worth = worthOf(growth, attributes);
		let skilled = effects.power / powerFrom(worth.strength);
		let power = skillWith(gear.main?.weapon ?? "long-sword", worth) * skilled;
		let whole = weigh({ ...effects, power }, gear);
		return this.floor === 0 ? whole : helped(whole, this.progress, this.#elapsed);
	}

	/**
	 * Whether the weapons, the shield and the belt stay away here: everywhere but in the dungeon and the yard. The one
	 * place that says so, for whoever draws the character or offers its buttons.
	 */
	get weaponsAway(): boolean {
		return this.place !== "floor" && this.practice === null;
	}

	/** Whether no foe is awake, which armor waits for to be changed. */
	get isCalm(): boolean {
		return !this.room.foes.some(isAwake);
	}

	/** The room the character is in. */
	get room(): Room {
		return this.rooms[this.current]!;
	}

	/** Notes something the page draws or sounds. */
	emit(kind: GameEvent["kind"], at: Vector, about: Omit<GameEvent, "kind" | "x" | "y"> = {}): void {
		this.#events.push({ kind, x: at.x, y: at.y, ...about });
	}

	/** Everything that happened since the last call, in order. */
	takeEvents(): GameEvent[] {
		let events = this.#events;
		this.#events = [];
		return events;
	}

	/** What the character's magic is capable of right now. */
	get magicStats(): MagicStats {
		return magicOf(this.progress, this.#fitness);
	}

	/** Everything the spells did since the last call, in order, apart from {@link takeEvents}. */
	takeSpellEvents(): SpellEvent[] {
		let events = this.#spellEvents;
		this.#spellEvents = [];
		return events;
	}

	/** Opens a grimoire of the bag, answering whether there was one; the game waits until it is closed. */
	read(id: string): boolean {
		let book = this.progress.bag.items.find((item) => item.id === id);
		if (book?.type !== "grimoire") return false;
		this.reading = { id, spell: book.spell };
		return true;
	}

	/**
	 * Learns the spell of the grimoire being read, which spends it and closes it. One already known, or
	 * without a free slot for it, keeps the book open; null when none is being read.
	 */
	learn(): ReturnType<typeof learnSpell> | null {
		if (this.reading === null) return null;
		let { id, spell } = this.reading;
		let answer = learnSpell(this.progress.magic, spell);
		if (answer !== "learned") return answer;
		discardItem(this.progress, id, 1);
		this.reading = null;
		return answer;
	}

	/** Forgets the spell of a slot, with its progress, and learns the grimoire's in its place. */
	forget(slot: number): ReturnType<typeof learnSpell> | null {
		if (this.reading === null) return null;
		if (knownSpell(this.progress.magic, this.reading.spell) !== null) return "known";
		forgetSpell(this.progress.magic, slot);
		return this.learn();
	}

	/** Closes the grimoire unread, which keeps it, and lets the game go on. */
	closeReading(): void {
		this.reading = null;
	}

	/** Advances one step of {@link FIXED_STEP} with the buttons the player holds. */
	step(controls: Controls): void {
		let presses = {
			attack: controls.attack && !this.#held.attack,
			off: controls.block && !this.#held.block,
			dodge: controls.dodge && !this.#held.dodge,
			item: controls.item && !this.#held.item,
		};
		let swaps = controls.swap === true && this.#held.swap !== true;
		this.#held = controls;
		if (this.isPaused) return;
		if (this.encounter !== null) {
			let isTalk = this.encounter.kind === "scene";
			if (presses.dodge) this.answerEncounter(isTalk ? "accept" : "close");
			return;
		}
		if (swaps) this.#swap();
		this.#passTime();
		if (this.travel !== null) {
			this.travel.time += FIXED_STEP;
			if (this.travel.time >= TRAVEL_TIME) this.travel = null;
			return;
		}
		watchYard(this);
		if (presses.dodge && (this.#talk() || this.#use())) return;
		if (this.weaponsAway) {
			this.#walkUnarmed(controls, presses.dodge);
			this.#walkOut(controls.move);
			return;
		}
		if (this.practice !== null) {
			stepPractice(this, { controls, presses }, { spells: this.#spells, strolls: this.#strolls });
			endFarTalk(this);
			this.#walkOut(controls.move);
			return;
		}
		this.#tire();
		ailHero(this);
		this.aim.step(controls.aim, FIXED_STEP);
		stepHero(this, controls, presses, FIXED_STEP);
		rollThrough(this);
		stepMagic(this, this.#spells, controls);
		if (this.hero.action.kind !== "fallen") {
			for (let foe of this.room.foes) stepSign(this, foe);
			for (let foe of this.room.foes) stepFoe(this, foe, FIXED_STEP);
			for (let foe of this.room.foes) suffer(this, foe);
			stepArrows(this, FIXED_STEP);
			stepPlace(this);
			stepMission(this);
		}
		if (this.hero.action.kind === "fallen") return;
		collect(this);
		if (!this.#walkOut(controls.move)) this.#leaveRoom();
	}

	/** What the character could use right now, with no foe awake, nobody speaking and no one closer to talk to. */
	nearby(): Usable | null {
		return fixtureNear(this);
	}

	/** Who the character could talk to right now: the closest person, when no fixture is closer. */
	listener(): Person | null {
		return listenerNear(this);
	}

	/** Wakes every foe in the room; one caught by `surprise` keeps its back to the character. */
	alert(surprised: Foe | null = null): void {
		alert(this, surprised);
	}

	/** Lands an attack on the character and answers what became of it. */
	strikeHero(hit: Hit): Landed {
		return strikeHero(this, hit);
	}

	/** Lands a hit of the character's on a foe. */
	strikeFoe(foe: Foe, hit: Hit): void {
		strikeFoe(this, foe, hit);
	}

	/** Gives a foe its own attack back. */
	returnHit(foe: Foe, direction: Vector): void {
		returnHit(this, foe, direction);
	}

	/** Lands a trap of the dungeon on a foe. */
	trapFoe(foe: Foe, hit: Hit): void {
		trapFoe(this, foe, hit);
	}

	/** Answers what the character stopped for, and lets the game go on once nothing else follows. */
	answerEncounter(by: EncounterAnswer): void {
		answer(this, by);
	}

	/** Takes the character to a city below, or out to the dungeon's entrance with 0, with their bag. */
	travelTo(floor: number): void {
		if (floor > 0) {
			this.#descend(floor);
			return;
		}
		this.#goToTown("dungeon");
		this.emit("travelled", this.hero);
	}

	/** Takes the character out to the dungeon's entrance, with the bag, and spends the return stone. */
	recall(): void {
		let { belt } = this.progress;
		belt.stones--;
		if (belt.stones === 0) belt.selected = "potion";
		this.hero.action = { kind: "free" };
		this.#goToTown("dungeon");
		this.emit("recalled", this.hero);
	}

	/** Whether the character can go in through a building's door. */
	opens(building: BuildingId): boolean {
		return building === "home" || isInterior(building);
	}

	/**
	 * Answers the step of the prayer: a yes accepts what it asks, and any answer moves on from what it only
	 * tells. A new level rests the character.
	 */
	answerPrayer(isYes: boolean): void {
		if (this.prayer === null) return;
		let { progress, seed } = this;
		let after = answerPrayer(this.prayer, isYes, { believer: progress, seed });
		let { attributes, growth, prayer, reputation } = after;
		this.prayer = prayer;
		Object.assign(progress, { attributes, growth });
		moveReputation(progress, reputation);
		if (prayer?.step === "risen") this.hero.stamina = this.effects.stamina;
	}

	/** Leaves the closed way down, and lets the game go on. */
	closeGate(): void {
		this.gate = null;
	}

	/** Closes the chest at home, and lets the game go on. */
	closeChest(): void {
		this.storing = false;
	}

	/** Leaves the counter of the bank or the workshop, and lets the game go on. */
	closeVisit(): void {
		this.visiting = null;
	}

	/** Ends the trade at the counter, and lets the game go on. */
	closeTrade(): void {
		this.trading = null;
	}

	/** Takes the god of the altar, for the whole playthrough, unless one was chosen before. */
	chooseGod(): void {
		if (this.choosing === null) return;
		if (this.progress.god === null) {
			this.progress.god = this.choosing;
			giveFirstSpell(this.progress.magic, this.choosing);
			this.emit("chosen", this.hero);
		}
		this.choosing = null;
	}

	/** Steps back from the altar without choosing, and lets the game go on. */
	closeChoice(): void {
		this.choosing = null;
	}

	/** Chooses the belt's other item. */
	#swap(): void {
		let { belt } = this.progress;
		belt.selected = belt.selected === "potion" ? "stone" : "potion";
		this.emit("swapped", this.hero);
	}

	/** Takes the character home after a fall, unless it was their only life: bag and experience are lost. */
	rescue(): void {
		if (this.progress.world.hardcore) return;
		this.progress.pending = noAttributes();
		let bill = payForRescue(this);
		this.#sleep();
		this.#goHome("bed");
		this.emit("rescued", this.hero, { bill });
	}

	/** Notes a deed on the job taken from the Guild, and tells when that finishes it. */
	note(deed: Deed): void {
		if (noteDeed(this.progress, deed)) this.emit("job-ready", this.hero);
	}

	/** Earns experience, less from a foe far above the character's level. It stays pending until the statue. */
	train(attribute: Attribute, amount: number, foe: Foe | null = null): void {
		if (this.practice !== null) return;
		let { growth, pending } = this.progress;
		let teacher = {
			floor: Math.max(1, this.floor),
			isStrong: foe?.strong === true,
			isBoss: foe !== null && isBoss(foe.species),
		};
		let share = EXPERIENCE.share * this.#fitness.learning;
		pending[attribute] += learned(growth, amount * share, teacher);
	}

	/**
	 * Drops an item of the bag, or some of a stack of parts, at the character's feet, where it stays
	 * until they walk back over it or the trip ends. Outside the dungeon it is thrown away.
	 */
	dropItem(id: string, count = Infinity): Result<Item, ItemError> {
		let dropped = discardItem(this.progress, id, count);
		if (dropped.status === "success" && this.place === "floor") {
			this.refused = leaveItem(this, dropped.data, this.hero);
		}
		return dropped;
	}

	/** Moves to the next room once the character walks past the edge of this one. */
	#leaveRoom(): void {
		let { hero, room } = this;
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

		tellFlight(this);
		this.travel = { from: this.current, side, time: 0 };
		this.current = next;
		this.arrows = [];
		this.magic.leave();
		let step = STEPS[side];
		if (step.x !== 0)
			hero.x = OPPOSITE[side] === "left" ? 14 : sizeOf(this.room).columns * TILE - 14;
		if (step.y !== 0) hero.y = OPPOSITE[side] === "up" ? 18 : sizeOf(this.room).rows * TILE - 8;
		this.room.visited = true;
		this.emit("travelled", hero);
		enterRoom(this);
	}

	/** Uses what is nearby, answering whether there was anything. */
	#use(): boolean {
		let usable = this.nearby();
		if (usable === null) return false;
		if (isService(usable)) useService(this, usable);
		else this.#apply(usable);
		return true;
	}

	/**
	 * Takes the way the character has just walked into, answering whether there was one. Foes awake and
	 * a crystal beside it close it, and one reached during a fight waits to be stepped on again, so
	 * nobody is taken away from what the foes drop.
	 */
	#walkOut(move: Vector): boolean {
		let { hero } = this;
		let from = this.#arrival;
		let isStill = move.x === 0 && move.y === 0;
		if (
			from !== null &&
			(isStill || Math.hypot(hero.x - from.x, hero.y - from.y) > REACH.fixture)
		) {
			this.#arrival = null;
		}
		let before = this.#touched;
		let way = this.room.fixtures.find((fixture) => isOnWay(this, fixture, move)) ?? null;
		this.#touched = way;
		if (way === null || way === before || this.#arrival !== null) return false;
		if (way.kind === "stairs-down" && this.isGuarded) {
			this.emit("guarded", way);
			return false;
		}
		if (hero.action.kind !== "free" || this.room.foes.some(isAwake)) return false;
		if (this.room.crystals.some(({ x, y }) => Math.hypot(x - way.x, y - way.y) < REACH.fixture)) {
			return false;
		}
		this.#apply(way);
		return true;
	}

	/** Does what a fixture is for. */
	#apply(fixture: Fixture): void {
		switch (fixture.kind) {
			case "bed":
				this.#sleep();
				this.progress.economy = rest(this.progress.economy);
				this.hero = createHero(bedsideOf(this.room), this.progress, this.effects);
				this.emit("slept", fixture);
				break;
			case "statue":
				this.#pray(fixture);
				break;
			case "stairs-down":
				this.#descend(this.floor + 1);
				break;
			case "stairs-up":
				if (this.floor > 1) {
					this.#enter(this.floor - 1, "end");
					break;
				}
				this.#goToTown("dungeon");
				this.emit("travelled", this.hero);
				break;
			case "dungeon":
				this.#descend(1);
				break;
			case "door":
				this.#open(fixture);
				break;
			case "counter":
				openCounter(this);
				this.emit("counter", fixture);
				break;
			case "altar":
				this.choosing = fixture.god ?? null;
				break;
			case "passage":
				this.#cross();
				break;
			case "campfire":
				this.#rest(fixture);
				break;
			case "bag":
				recoverBag(this, fixture);
				break;
			case "chest":
				if (this.place === "home") this.storing = true;
				else unlock(this, fixture);
				break;
		}
		this.#touched = null;
		this.#arrival = { x: this.hero.x, y: this.hero.y };
	}

	/** Goes through a door, from either side, or finds the building closed. */
	#open(door: Fixture): void {
		let { building } = door;
		if (this.place !== "town") this.#goToTown(building!);
		else if (building === "home") this.#goHome("door");
		else if (isInterior(building)) this.#goInside(building);
		else {
			this.emit("closed", door);
			return;
		}
		this.emit("door", this.hero);
	}

	/** Ends the talk, or starts one with whoever is near. Answers whether there was anyone. */
	#talk(): boolean {
		if (this.speech !== null) {
			hush(this);
			return true;
		}
		let person = this.listener();
		if (person === null) return false;
		speakTo(this, person, this.#spoken);
		return true;
	}

	/** A step where the weapons stay away: the character only walks, runs and rolls. */
	#walkUnarmed({ move, run }: Controls, dodge: boolean): void {
		let presses = { attack: false, off: false, dodge, item: false };
		stepHero(this, { ...NO_CONTROLS, move, run }, presses, FIXED_STEP);
		stepPeople(this, this.#strolls, FIXED_STEP);
		endFarTalk(this);
	}

	/**
	 * Applies the pending experience, the only place where it counts, and hears what the god has to say.
	 * Every prayer tells one of `prayed`, `unmoved` and `heard`.
	 */
	#pray(statue: Fixture): void {
		let { progress, seed } = this;
		let before = progress.attributes;
		let isMoved = hasExperience(progress.pending);
		if (isMoved) {
			progress.attributes = applyExperience(before, favored(progress.pending, progress.god));
			progress.pending = noAttributes();
		}
		this.prayer = beginPrayer(progress, before, seed);
		if (isMoved) this.emit("prayed", statue);
		else this.emit(this.prayer === null ? "unmoved" : "heard", statue);
	}

	/** A floor as this trip left it, or with its foes back and any dropped bag where it fell. */
	#floorAt(floor: number): Room[] {
		let known = this.#floors.get(floor);
		if (known !== undefined) return known;
		let rooms = furnishFloor(this.seed, this.progress, floor);
		placeMission(this.seed, this.progress, { floor, rooms });
		this.#floors.set(floor, rooms);
		return rooms;
	}

	/** Goes down to the entrance of a floor, unless the Guild keeps it closed to the character's level. */
	#descend(floor: number): void {
		let { deepest, growth } = this.progress;
		this.gate = gateAt(floor, growth, deepest);
		if (this.gate === null) this.#enter(floor, "entrance");
	}

	/** Comes out of the stairs of a floor: at its entrance, or beside its way down from below. */
	#enter(floor: number, at: "entrance" | "end"): void {
		let { progress } = this;
		let isLeaving = this.floor === 0;
		let mana = this.magicStats.mana;
		if (isLeaving) this.trip = newTrip();
		else tellFlight(this);
		tell(this, { kind: "arrived", floor });
		this.place = "floor";
		this.#leaveTown();
		this.floor = floor;
		if (isLeaving) this.#setOut(mana);
		this.rooms = this.#floorAt(floor);
		progress.deepest = Math.max(progress.deepest, floor);
		if (isCity(floor)) progress.world = visitCity(progress.world, floor);
		let { room, ...spot } = arrivalOn(this.rooms, at === "entrance" ? "above" : "below");
		this.#stand(room, spot);
		this.emit("arrived", this.hero);
		this.note({ kind: "depth", floor });
	}

	/** Begins a trip with whatever the bed and the blessing add to the full bars. */
	#setOut(mana: number): void {
		this.#elapsed = 0;
		this.hero.stamina = this.effects.stamina;
		this.magic.mana *= this.magicStats.mana / mana;
	}

	/** Counts the trip's time, and takes back what the bed gave once a good rest wears off. */
	#tire(): void {
		let before = this.#elapsed;
		this.#elapsed += FIXED_STEP;
		let end = restedFor(this.progress);
		if (before >= end || this.#elapsed < end) return;
		this.hero.stamina = Math.min(this.hero.stamina, this.effects.stamina);
		this.magic.fit(this.magicStats);
	}

	/** Puts the character at a point of a room, facing whoever plays. */
	#stand(room: number, { x, y }: Vector): void {
		this.current = room;
		this.room.visited = true;
		this.arrows = [];
		this.magic.leave();
		Object.assign(this.hero, { x, y, facing: "down" });
		this.emit("travelled", this.hero);
		enterRoom(this);
	}

	/** Takes the passage between a floor's two stairs, which stays open once used from the far side. */
	#cross(): void {
		let { floor, progress, rooms } = this;
		if (this.current === 0) {
			this.#stand(endOf(rooms), BESIDE.left);
			return;
		}
		let isNew = !progress.passages.includes(floor);
		if (isNew) {
			progress.passages.push(floor);
			openPassage(rooms);
		}
		this.#stand(0, BESIDE.right);
		if (isNew) this.emit("opened", this.hero);
	}

	/** Rests by a camp's fire, which burns out: one rest for each trip. */
	#rest(fire: Fixture): void {
		let { hero } = this;
		let { body, feet, head, off } = this.progress.gear;
		hero.wounds = Math.max(0, hero.wounds - CAMP.wounds - this.effects.camp);
		for (let piece of [head, body, feet, off?.type === "shield" ? off : null]) {
			if (piece !== null) piece.condition = Math.min(1, piece.condition + CAMP.mended);
		}
		hero.stamina = this.effects.stamina;
		this.magic.restore(Infinity);
		fire.kind = "embers";
		this.emit("rested", hero);
	}

	/** Ends a trip: the crystals in the bag are safe, and the dungeon fills with foes again. */
	#leaveDungeon(room: Room): void {
		if (this.floor > 0 && this.hero.action.kind !== "fallen") {
			tellFlight(this);
			tell(this, { kind: "left" });
		}
		if (this.floor > 0) this.progress.economy = endTrip(this.progress.economy);
		this.#elapsed = Infinity;
		this.floor = 0;
		this.#floors.clear();
		this.rooms = [room];
		this.current = 0;
		this.arrows = [];
		this.magic.leave();
		this.travel = null;
		let { carried } = this;
		this.progress.crystals += carried;
		this.carried = 0;
		this.shards = 0;
		this.refused = null;
		if (carried > 0) this.note({ kind: "crystals", count: carried });
	}

	/** Leaves the streets, and whoever was speaking there. */
	#leaveTown(): void {
		endPractice(this);
		hush(this);
		this.people = [];
	}

	/** The streets as they were left, or built again around a home the character has just moved to. */
	#streets(): { room: Room; people: Person[] } {
		let { home } = this.progress.economy;
		if (this.#town !== null && stageOf(this.#town.room) === home) return this.#town;
		let room = createTown(home);
		raiseDummy(room);
		this.#town = { room, people: createPeople(this.#strolls) };
		return this.#town;
	}

	/** Comes out to the town, in front of a building's door or of the way down to the dungeon. */
	#goToTown(from: BuildingId | "dungeon"): void {
		let { people, room } = this.#streets();
		this.place = "town";
		this.building = null;
		this.keeper = null;
		this.#leaveDungeon(room);
		this.people = people;
		let way = room.fixtures.find(({ building, kind }) => from === (building ?? kind))!;
		Object.assign(this.hero, { x: way.x, y: way.y + DOORSTEP, facing: "down", buffer: null });
	}

	/** Goes into a building of the town, up to the inner side of its door. */
	#goInside(building: InteriorId): void {
		this.place = "interior";
		this.building = building;
		this.keeper = null;
		this.#leaveTown();
		if (building === "church") this.#leaveDungeon(createChurch());
		else if (building === "bank" || building === "workshop") {
			this.#leaveDungeon(createVisitRoom(building));
		} else {
			this.keeper = createKeeper(building);
			this.#leaveDungeon(createInterior(building));
		}
		Object.assign(this.hero, HOME_SPOT.door, { facing: "up", buffer: null });
	}

	/** Returns home, with whatever was in the bag kept in the chest. */
	#goHome(spot: "bed" | "door"): void {
		let { hero } = this;
		let fallen = hero.action.kind === "fallen";
		this.place = "home";
		this.#leaveTown();
		this.#leaveDungeon(createHomeOf(this.progress.economy.home));
		let at = spot === "bed" ? bedsideOf(this.room) : HOME_SPOT.door;
		if (this.progress.world.blessing !== null) this.emit("unblessed", at);
		this.progress.world = comeHome(this.progress.world);
		if (fallen) this.hero = createHero(at, this.progress, this.effects);
		else {
			let facing = spot === "door" ? "up" : "down";
			Object.assign(hero, { x: at.x, y: at.y, facing, buffer: null });
		}
	}

	/**
	 * Lets the play's time pass, and begins a new day in the morning wherever the character is. It
	 * stands still while they lie fallen, since the rescue already takes them to the next day.
	 */
	#passTime(): void {
		if (this.hero.action.kind === "fallen") return;
		let { hour, isNewDay } = passTime(this.progress.time, FIXED_STEP);
		this.progress.time = hour;
		if (isNewDay) this.#nextDay();
	}

	/** Sleeps until the next morning, one day later whatever the hour. */
	#sleep(): void {
		this.#nextDay();
		this.progress.time = DAY.wakes;
		this.magic.rest(this.magicStats);
	}

	/**
	 * Passes a day: a new board at the Guild, new stock in the shops and new chests below, while other
	 * adventurers take from the bags left there.
	 */
	#nextDay(): void {
		let { progress } = this;
		progress.day++;
		progress.opened = [];
		progress.market = { ...progress.market, bought: [] };
		robBags(this.seed, progress);
		if (turnBoard(progress)) this.emit("job-failed", this.hero);
		passMorning(this);
	}
}
