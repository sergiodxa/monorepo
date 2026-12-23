/**
 * The game's rules put together: it owns the character, the floor and what stays between trips, and
 * advances all of it one fixed step at a time from what the player holds down. It knows nothing about
 * screens, sound or devices, so a test or a scripted player can run it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { Hit } from "./combat";
import type { Deed } from "./jobs";
import type { Attribute, Effects } from "./progress";
import type {
	Arrow,
	Controls,
	DroppedBag,
	Fixture,
	BuildingId,
	Foe,
	GameEvent,
	GearKind,
	GodId,
	Hero,
	InteriorId,
	Keeper,
	Person,
	PersonId,
	Progress,
	Room,
	Side,
	Speech,
	TradeId,
	Vector,
} from "./types";

import {
	BAG_KEPT_PER_DAY,
	CAMP,
	COMBO,
	CRYSTAL_VALUES,
	DAY,
	FIXED_STEP,
	FOE_ARMOR_LOSS,
	HURT,
	KAGUTSUCHI,
	LARGER_CRYSTALS_FROM,
	NEITH,
	NOTICE_TIME,
	PARRY,
	PEOPLE,
	REPUTATION,
	PUSH,
	SHIELD,
	SHIELD_BEARER,
	STAMINA,
	SWORD,
	WEAR,
	WOUNDS,
} from "./balance";
import { directionTo, facingOf, resolveHit } from "./combat";
import {
	BESIDE,
	createChurch,
	createFloor,
	createHome,
	createInterior,
	createKeeper,
	HOME_DOOR,
	LANDINGS,
	OPPOSITE,
	SCREEN,
	sizeOf,
	STEPS,
	TILE,
} from "./floor";
import { isAwake, isGuarding, stepArrows, stepFoe } from "./foes";
import { isWorn, protectionOf, startingBelt, startingGear, weigh } from "./gear";
import { ambushOf, burnOf, favored, parryOf, PLAIN_HIT } from "./gods";
import { stepHero } from "./hero";
import { noJobs, noteDeed, turnBoard } from "./jobs";
import { createPeople, stepPeople } from "./people";
import { applyExperience, effectsOf, hasExperience, noAttributes } from "./progress";
import { passTime } from "./time";
import { createTown } from "./town";

/** How close the character has to be to use something, or to pick up a crystal. */
const REACH = { fixture: 28, crystal: 14 } as const;

/** How long the screen takes to move to the next room; the fight waits meanwhile. */
export const TRAVEL_TIME = 0.32;

/** Where the character wakes up, and where they stand once they come in through a door. */
const HOME_SPOT = {
	bed: { x: 122, y: 112 },
	door: { x: HOME_DOOR.x, y: HOME_DOOR.y - 10 },
} as const;

/** Half the size of what the character's feet have to touch to take each way out on foot. */
const WAYS = {
	exit: { x: 18, y: 3 },
	door: { x: 11, y: 9 },
	dungeon: { x: 15, y: 9 },
	floor: { x: 11, y: 10 },
} as const;

/** The buildings with a counter. */
const TRADES: ReadonlySet<BuildingId | undefined> = new Set<TradeId>(["guild", "smith", "shop"]);

/** Whether a building has a counter inside. */
function isTrade(building: BuildingId | undefined): building is TradeId {
	return TRADES.has(building);
}

/** Whether the character can go inside a building of the town, besides their home. */
function isInterior(building: BuildingId | undefined): building is InteriorId {
	return building === "church" || isTrade(building);
}

/** How a playthrough opens. */
export interface GameOptions {
	/** Where the character is: rested by their bed, or before the altars to choose a god. */
	from?: "bed" | "church";
}

/** How far in front of a door of the town the character comes out. */
const DOORSTEP = 11;

/** Buttons nobody is holding. */
export const NO_CONTROLS: Controls = {
	move: { x: 0, y: 0 },
	attack: false,
	block: false,
	dodge: false,
	run: false,
	item: false,
};

/**
 * A rested character standing at a point. Armor, shield and potions are read from the playthrough each
 * time, so what the character wears and what is saved are always the same.
 */
function createHero(at: Vector, progress: Progress, effects: Effects): Hero {
	return {
		...at,
		facing: "down",
		action: { kind: "free" },
		stamina: effects.stamina,
		breath: 0,
		get armor() {
			return protectionOf(progress.gear);
		},
		get shield() {
			return progress.gear.shield?.condition ?? 0;
		},
		guard: null,
		wounds: 0,
		get potions() {
			return progress.belt.potions;
		},
		safe: 0,
		chain: { step: 0, time: 0 },
		combo: { hits: 0, time: 0 },
		buffer: null,
		walked: 0,
		moving: false,
	};
}

/** What a new playthrough has: nothing yet. */
export function newProgress(): Progress {
	return {
		god: null,
		reputation: REPUTATION.start,
		jobs: noJobs(),
		day: 1,
		time: DAY.first,
		attributes: noAttributes(),
		pending: noAttributes(),
		crystals: 0,
		coins: 0,
		gear: startingGear(),
		belt: startingBelt(),
		bags: [],
		deepest: 0,
		passages: [],
	};
}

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
	/** Whether the character is running, which foes hear from further away. */
	running = false;
	/** Everyone in the streets; empty outside the town. */
	people: Person[] = [];
	/** What someone is saying to the character, or null when nobody is. */
	speech: Speech | null = null;
	/** The move between two rooms, while it lasts. */
	travel: { from: number; side: Side; time: number } | null = null;
	#current = 0;
	/** The floors walked on this trip, as they were left. */
	#floors = new Map<number, Room[]>();
	#events: GameEvent[] = [];
	/** The rooms whose foes have already noticed the character on this trip. */
	#woken = new WeakSet<Room>();
	#held: Controls = NO_CONTROLS;
	/** The streets and who is in them, which go on from where they were on every visit. */
	#town: { room: Room; people: Person[] } | null = null;
	/** Decides where the people of the town walk. */
	#strolls: SeededRandom;
	/** How many times each person has spoken, which picks their next line. */
	#spoken = new Map<PersonId, number>();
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
		this.seed = seed;
		this.#strolls = createRandom(`${seed}/people`);
		this.rooms = [createHome()];
		this.progress = progress;
		this.hero = createHero(HOME_SPOT.bed, progress, this.effects);
		if (from === "church") this.#goInside("church");
	}

	/** What the attributes the statue applied and the weight of the armor change right now. */
	get effects(): Effects {
		return weigh(effectsOf(this.progress.attributes), this.progress.gear);
	}

	/**
	 * Whether the weapons, the shield and the belt stay away here: everywhere but in the dungeon. The one
	 * place that says so, for whoever draws the character or offers its buttons.
	 */
	get weaponsAway(): boolean {
		return this.place !== "floor";
	}

	/** The room the character is in. */
	get room(): Room {
		return this.rooms[this.#current]!;
	}

	/** Notes something the page draws or sounds. */
	emit(kind: GameEvent["kind"], at: Vector, piece?: GearKind): void {
		let event: GameEvent = { kind, x: at.x, y: at.y };
		this.#events.push(piece === undefined ? event : { ...event, piece });
	}

	/** Everything that happened since the last call, in order. */
	takeEvents(): GameEvent[] {
		let events = this.#events;
		this.#events = [];
		return events;
	}

	/** Advances one step of {@link FIXED_STEP} with the buttons the player holds. */
	step(controls: Controls): void {
		let presses = {
			attack: controls.attack && !this.#held.attack,
			dodge: controls.dodge && !this.#held.dodge,
			item: controls.item && !this.#held.item,
		};
		let swaps = controls.swap === true && this.#held.swap !== true;
		this.#held = controls;
		if (this.trading !== null || this.choosing !== null) return;
		if (swaps) this.#swap();
		this.#passTime();
		if (this.travel !== null) {
			this.travel.time += FIXED_STEP;
			if (this.travel.time >= TRAVEL_TIME) this.travel = null;
			return;
		}
		if (presses.dodge && (this.#talk() || this.#use())) return;
		if (this.weaponsAway) {
			this.#walkUnarmed(controls, presses.dodge);
			this.#walkOut(controls.move);
			return;
		}
		stepHero(this, controls, presses, FIXED_STEP);
		if (this.hero.action.kind !== "fallen") {
			for (let foe of this.room.foes) this.#stepSign(foe);
			for (let foe of this.room.foes) stepFoe(this, foe, FIXED_STEP);
			for (let foe of this.room.foes) this.#burn(foe);
			stepArrows(this, FIXED_STEP);
		}
		if (this.hero.action.kind === "fallen") return;
		this.#collect();
		if (!this.#walkOut(controls.move)) this.#leaveRoom();
	}

	/**
	 * What the character could use right now: the closest fixture, with no foe awake, nobody speaking
	 * and no one closer to talk to.
	 */
	nearby(): Fixture | null {
		if (this.speech !== null || this.listener() !== null) return null;
		return this.#fixtureNearby();
	}

	/** Who the character could talk to right now: the closest person, when no fixture is closer. */
	listener(): Person | null {
		if (this.speech !== null || this.hero.action.kind !== "free") return null;
		let fixture = this.#fixtureNearby();
		let found: Person | null = null;
		let closest: number = Math.min(
			PEOPLE.reach,
			fixture === null ? Infinity : Math.hypot(fixture.x - this.hero.x, fixture.y - this.hero.y),
		);
		for (let person of this.people) {
			let distance = Math.hypot(person.x - this.hero.x, person.y - this.hero.y);
			if (distance < closest) [found, closest] = [person, distance];
		}
		return found;
	}

	/** The closest fixture within reach, or null while the character is busy or a foe is awake. */
	#fixtureNearby(): Fixture | null {
		if (this.room.foes.some(isAwake) || this.hero.action.kind !== "free") return null;
		let found: Fixture | null = null;
		let closest: number = REACH.fixture;
		for (let fixture of this.room.fixtures) {
			if (fixture.kind === "embers") continue;
			let distance = Math.hypot(fixture.x - this.hero.x, fixture.y - this.hero.y);
			if (distance < closest) [found, closest] = [fixture, distance];
		}
		return found;
	}

	/**
	 * Wakes every foe in the room, since one that notices the character warns the rest. Each turns to
	 * look at the character, except one caught by surprise, which keeps its back to them.
	 */
	alert(surprised: Foe | null = null): void {
		for (let foe of this.room.foes) {
			if (isAwake(foe)) continue;
			foe.action = { kind: "hunt", time: 0 };
			if (foe === surprised) {
				foe.surprised = true;
				continue;
			}
			foe.facing = facingOf(directionTo(foe, this.hero));
			this.#notice(foe);
		}
	}

	/**
	 * Lands an attack on the character and answers what became of it, or `missed` while they are
	 * still safe from the last one.
	 */
	strikeHero(hit: Hit): ReturnType<typeof resolveHit>["result"] | "missed" {
		let { hero } = this;
		if (hero.safe > 0 || hero.action.kind === "fallen") return "missed";
		let dodging = hero.action.kind === "dodge";
		let guard =
			hero.guard === null ? null : { facing: hero.facing, time: hero.guard, ...this.#shield() };
		let { armor, cost, stamina } = { ...hero, cost: this.effects.cost };
		let outcome = resolveHit({ dodging, guard, stamina, cost, armor }, hit);
		if (guard !== null) this.#wear("shield", outcome.shield);
		hero.stamina = outcome.stamina;
		this.#wear("armor", outcome.armor);

		switch (outcome.result) {
			case "dodged":
				this.#creditDodge();
				return outcome.result;
			case "parried":
				this.#learn("endurance", 9);
				this.#learn("dexterity", 4);
				this.emit("parried", hero);
				return outcome.result;
			case "blocked":
				hero.breath = STAMINA.delay;
				this.#learn("endurance", 6);
				this.emit("blocked", hero);
				return outcome.result;
		}

		hero.combo = { hits: 0, time: 0 };
		hero.safe = HURT.safe;
		hero.guard = null;
		if (hero.action.kind === "recall") this.emit("interrupted", hero);
		hero.action = {
			kind: "stagger",
			time: 0,
			length: outcome.broken ? HURT.broken : HURT.stagger,
		};
		if (outcome.broken) this.emit("broken", hero);
		if (outcome.result === "stopped") {
			this.#learn("endurance", 4);
			this.emit("stopped", hero);
			return outcome.result;
		}
		this.#learn("endurance", 8);
		hero.wounds++;
		this.emit("wounded", hero);
		if (hero.wounds >= WOUNDS) this.#fall();
		return outcome.result;
	}

	/** Lands a hit of the character's sword on a foe, which extends the combo. */
	strikeFoe(foe: Foe, hit: Hit): void {
		let { combo } = this.hero;
		combo.hits++;
		combo.time = COMBO.window;
		this.#learn("strength", foe.strong ? 6 : 4);
		let { gear, god } = this.progress;
		let { sword } = gear;
		let isAmbush = !isAwake(foe);
		let ambush = isAmbush ? ambushOf(this.progress) : PLAIN_HIT;
		let bite = (sword === null ? 1 : SWORD[sword.material].bite) + ambush.bite;
		let power = hit.power * ambush.power;
		let landed = this.#hurt(foe, { ...hit, power }, ambush.stun, bite);
		if (landed && isAmbush && god === "neith") this.#learn("dexterity", NEITH.earns);
		if (landed && god === "kagutsuchi" && this.hero.action.kind === "spin") {
			foe.burning = KAGUTSUCHI.time;
		}
		if (sword === null) return;
		this.#wear("sword", sword.condition - WEAR.sword * SWORD[sword.material].wear);
	}

	/** Gives a foe its own attack back, and leaves it open to the next hits. */
	returnHit(foe: Foe, direction: Vector): void {
		let back = { x: -direction.x, y: -direction.y };
		let { bite, power } = parryOf(this.progress);
		this.#hurt(foe, { power: power * this.effects.power, direction: back }, PARRY.stun, bite);
		foe.turning = 0;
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

	/** Ends the trade at the counter, and lets the game go on. */
	closeTrade(): void {
		this.trading = null;
	}

	/** Takes the god of the altar, for the whole playthrough, unless one was chosen before. */
	chooseGod(): void {
		if (this.choosing === null) return;
		if (this.progress.god === null) {
			this.progress.god = this.choosing;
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

	/** The shield carried, as a guard measures it. */
	#shield(): { condition: number; wear?: number; cost?: number } {
		let { shield } = this.progress.gear;
		if (shield === null) return { condition: 0 };
		return { condition: shield.condition, ...SHIELD[shield.material] };
	}

	/** Leaves a piece in a condition: it warns once when it is about to break, and is lost at zero. */
	#wear(kind: GearKind, condition: number): void {
		let { gear } = this.progress;
		let piece = gear[kind];
		if (piece === null) return;
		if (condition <= 0) {
			gear[kind] = null;
			this.emit("lost", this.hero, kind);
			return;
		}
		if (isWorn(condition) && !isWorn(piece.condition)) this.emit("worn", this.hero, kind);
		piece.condition = condition;
	}

	/** Takes the character home after a fall: the bag stays below and the experience is lost. */
	rescue(): void {
		this.progress.pending = noAttributes();
		this.#sleep();
		this.#goHome(HOME_SPOT.bed);
		this.emit("rescued", this.hero);
	}

	/**
	 * Resolves a hit on a foe, and removes it when it runs out of wounds. A hit its armor stops
	 * leaves an attack already on its way untouched, so striking first is no defense, and one during an
	 * opening never shortens it. The hit that breaks a shield is spent on it, and wounds nobody.
	 * @returns whether it got past the shield.
	 */
	#hurt(foe: Foe, hit: Hit, stagger: number, bite = 1): boolean {
		let surprise = !isAwake(foe);
		let guard = isGuarding(foe) ? { facing: foe.facing, time: Infinity, condition: 1 } : null;
		let push = {
			x: hit.direction.x * hit.power * PUSH,
			y: hit.direction.y * hit.power * PUSH,
		};
		let outcome = resolveHit(
			{ dodging: false, guard, stamina: foe.stamina, cost: 1, armor: foe.armor },
			{ ...hit, surprise },
		);
		if (outcome.result === "blocked" || outcome.broken) {
			foe.shield = Math.max(0, (foe.shield ?? 0) - hit.power * foe.shieldWear);
			foe.stamina = outcome.stamina;
			if (foe.shield === 0) {
				this.emit("shattered", foe);
				this.alert(foe);
				foe.action = { kind: "stagger", time: 0, length: SHIELD_BEARER.broken, push };
				return false;
			}
		}
		if (outcome.result === "blocked") {
			this.emit("blocked", foe);
			this.alert(foe);
			return false;
		}
		if (outcome.broken) this.emit("broken", foe);
		if (outcome.result === "stopped")
			foe.armor.condition = Math.max(0, outcome.armor - FOE_ARMOR_LOSS);
		else foe.life = Math.max(0, foe.life - bite);
		this.emit(outcome.result === "stopped" ? "stopped" : "hit", foe);
		this.alert(foe);
		if (foe.life > 0) {
			let attacking = foe.action.kind === "windup" || foe.action.kind === "charge";
			let steady = attacking && outcome.result === "stopped" && stagger < 1;
			let open = foe.action.kind === "stagger" ? foe.action.length - foe.action.time : 0;
			let length = Math.max(open, stagger, outcome.broken ? SHIELD_BEARER.broken : 0);
			if (!steady) foe.action = { kind: "stagger", time: 0, length, push };
			return true;
		}
		this.#fell(foe);
		return true;
	}

	/** Shows that a foe has noticed the character, which is heard once for each room that wakes. */
	#notice(foe: Foe): void {
		foe.surprised = false;
		foe.noticed = NOTICE_TIME;
		if (this.#woken.has(this.room)) return;
		this.#woken.add(this.room);
		this.emit("noticed", foe);
	}

	/** Runs a foe's sign out, or shows that of one caught by surprise once it looks at the character. */
	#stepSign(foe: Foe): void {
		foe.noticed = Math.max(0, foe.noticed - FIXED_STEP);
		if (!foe.surprised || foe.action.kind === "stagger") return;
		if (foe.facing === facingOf(directionTo(foe, this.hero))) this.#notice(foe);
	}

	/** Burns a foe on fire a little more: its armor wears, its life goes, and each second earns magic. */
	#burn(foe: Foe): void {
		if (foe.burning <= 0) return;
		let { armor, life } = burnOf(this.progress);
		let before = foe.burning;
		foe.burning = Math.max(0, before - FIXED_STEP);
		foe.armor.condition = Math.max(0, foe.armor.condition - armor * FIXED_STEP);
		foe.life = Math.max(0, foe.life - life * FIXED_STEP);
		if (Math.ceil(foe.burning) < Math.ceil(before)) this.#learn("magic", KAGUTSUCHI.earns);
		if (foe.life === 0) this.#fell(foe);
	}

	/** Takes a foe out of the room, with its crystal where it stood. */
	#fell(foe: Foe): void {
		this.room.foes = this.room.foes.filter((other) => other !== foe);
		let deep = this.floor >= LARGER_CRYSTALS_FROM ? 1 : 0;
		let size = Math.min(
			CRYSTAL_VALUES.length - 1,
			(foe.rare ? 2 : 0) + (foe.strong ? 1 : 0) + deep,
		);
		this.room.crystals.push({ x: foe.x, y: foe.y, size, time: 0 });
		this.emit("fell", foe);
		this.#note({ kind: "hunt", species: foe.species });
	}

	/** Notes a deed on the job taken from the Guild, and tells when that finishes it. */
	#note(deed: Deed): void {
		if (noteDeed(this.progress, deed)) this.emit("job-ready", this.hero);
	}

	/** Agility grows once per roll that something passed through. */
	#creditDodge(): void {
		let { action } = this.hero;
		if (action.kind !== "dodge" || action.evaded) return;
		action.evaded = true;
		this.#learn("agility", 10);
	}

	/** Earns experience, which stays pending until the statue applies it. */
	#learn(attribute: Attribute, amount: number): void {
		this.progress.pending[attribute] += amount;
	}

	/** Leaves the bag where the character fell, with the crystals in it. */
	#fall(): void {
		let { hero } = this;
		hero.action = { kind: "fallen", time: 0 };
		if (this.carried > 0) {
			let { carried: crystals, floor } = this;
			this.progress.bags.push({ floor, room: this.#current, x: hero.x, y: hero.y, crystals });
			this.carried = 0;
		}
		this.arrows = [];
		this.emit("fallen", hero);
	}

	/** Picks up the crystals the character walks over. */
	#collect(): void {
		let { hero, room } = this;
		room.crystals = room.crystals.filter((crystal) => {
			crystal.time += FIXED_STEP;
			let distance = Math.hypot(crystal.x - hero.x, crystal.y - hero.y);
			if (crystal.time < 0.3 || distance > REACH.crystal) return true;
			this.carried += CRYSTAL_VALUES[crystal.size]!;
			this.emit("crystal", crystal);
			return false;
		});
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
		if (next === undefined) return;

		this.travel = { from: this.#current, side, time: 0 };
		this.#current = next;
		this.arrows = [];
		let step = STEPS[side];
		if (step.x !== 0) hero.x = OPPOSITE[side] === "left" ? 14 : SCREEN.width - 14;
		if (step.y !== 0) hero.y = OPPOSITE[side] === "up" ? 18 : SCREEN.height - 8;
		this.room.visited = true;
		this.emit("travelled", hero);
	}

	/** Uses what is nearby, answering whether there was anything. */
	#use(): boolean {
		let fixture = this.nearby();
		if (fixture === null) return false;
		this.#apply(fixture);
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
		let way = this.room.fixtures.find((fixture) => this.#touches(fixture, move)) ?? null;
		this.#touched = way;
		if (way === null || way === before || this.#arrival !== null) return false;
		if (hero.action.kind !== "free" || this.room.foes.some(isAwake)) return false;
		if (this.room.crystals.some(({ x, y }) => Math.hypot(x - way.x, y - way.y) < REACH.fixture)) {
			return false;
		}
		this.#apply(way);
		return true;
	}

	/** Whether the character walks against an open door, or has their feet on stairs or a passage. */
	#touches({ building, kind, x, y }: Fixture, move: Vector): boolean {
		let across = Math.abs(this.hero.x - x);
		let along = Math.abs(this.hero.y - y);
		if (kind === "stairs-down" || kind === "stairs-up" || kind === "passage") {
			return across <= WAYS.floor.x && along <= WAYS.floor.y;
		}
		if (kind !== "door" && kind !== "dungeon") return false;
		let isInside = this.place !== "town";
		if (!isInside && building !== undefined && !this.opens(building)) return false;
		let towards = isInside ? move.y : -move.y;
		let { x: width, y: depth } = isInside ? WAYS.exit : WAYS[kind];
		return towards > Math.abs(move.x) && across <= width && along <= depth;
	}

	/** Does what a fixture is for. */
	#apply(fixture: Fixture): void {
		switch (fixture.kind) {
			case "bed":
				this.#sleep();
				this.hero = createHero(HOME_SPOT.bed, this.progress, this.effects);
				this.emit("slept", fixture);
				break;
			case "statue":
				this.#pray(fixture);
				break;
			case "stairs-down":
				this.#enter(this.floor + 1, "entrance");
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
				this.#enter(1, "entrance");
				break;
			case "door":
				this.#open(fixture);
				break;
			case "counter":
				this.trading = this.building === "church" ? null : this.building;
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
				this.#recoverBag(fixture);
				break;
		}
		this.#touched = null;
		this.#arrival = { x: this.hero.x, y: this.hero.y };
	}

	/** Goes through a door, from either side, or finds the building closed. */
	#open(door: Fixture): void {
		let { building } = door;
		if (this.place !== "town") this.#goToTown(building!);
		else if (building === "home") this.#goHome(HOME_SPOT.door);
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
			this.#hush();
			return true;
		}
		let person = this.listener();
		if (person === null) return false;
		let times = this.#spoken.get(person.id) ?? 0;
		this.#spoken.set(person.id, times + 1);
		person.talking = true;
		person.goal = null;
		person.facing = facingOf(directionTo(person, this.hero));
		this.hero.facing = facingOf(directionTo(this.hero, person));
		this.speech = { person: person.id, line: times % PEOPLE.lines };
		this.emit("talked", person);
		return true;
	}

	/** Ends what someone was saying, and lets them go on with their day. */
	#hush(): void {
		this.speech = null;
		for (let person of this.people) {
			if (person.talking) person.pause = PEOPLE.pause.from;
			person.talking = false;
		}
	}

	/** A step where the weapons stay away: the character only walks, runs and rolls. */
	#walkUnarmed({ move, run }: Controls, dodge: boolean): void {
		let presses = { attack: false, dodge, item: false };
		stepHero(this, { ...NO_CONTROLS, move, run }, presses, FIXED_STEP);
		stepPeople(this, this.#strolls, FIXED_STEP);
		let speaker = this.people.find((person) => person.talking);
		if (speaker === undefined) return;
		let distance = Math.hypot(speaker.x - this.hero.x, speaker.y - this.hero.y);
		if (distance > PEOPLE.leave) this.#hush();
	}

	/** Applies the pending experience, the only place where it counts. */
	#pray(statue: Fixture): void {
		let { progress } = this;
		if (!hasExperience(progress.pending)) {
			this.emit("unmoved", statue);
			return;
		}
		progress.attributes = applyExperience(
			progress.attributes,
			favored(progress.pending, progress.god),
		);
		progress.pending = noAttributes();
		this.emit("prayed", statue);
	}

	/** A floor as this trip left it, or with its foes back and any dropped bag where it fell. */
	#floorAt(floor: number): Room[] {
		let known = this.#floors.get(floor);
		if (known !== undefined) return known;
		let { bags, day, passages } = this.progress;
		let rooms = createFloor(this.seed, { day, floor });
		if (passages.includes(floor)) rooms[0]!.fixtures.push({ kind: "passage", ...LANDINGS.right });
		for (let bag of bags) {
			if (bag.floor !== floor) continue;
			this.#settleBag(bag, rooms);
			rooms[bag.room]!.fixtures.push({ kind: "bag", x: bag.x, y: bag.y });
		}
		this.#floors.set(floor, rooms);
		return rooms;
	}

	/**
	 * Moves a bag to where it can be reached: out of a doorway, and into the last room when its own is
	 * gone, as happens to a bag saved before the floor's rooms changed.
	 */
	#settleBag(bag: DroppedBag, rooms: Room[]): void {
		if (rooms[bag.room] === undefined) bag.room = this.#endOf(rooms);
		bag.x = Math.min(SCREEN.width - TILE * 1.5, Math.max(TILE * 1.5, bag.x));
		bag.y = Math.min(SCREEN.height - TILE * 1.5, Math.max(TILE * 3.75, bag.y));
	}

	/** Comes out of the stairs of a floor: at its entrance, or beside its way down from below. */
	#enter(floor: number, at: "entrance" | "end"): void {
		this.place = "floor";
		this.#leaveTown();
		this.floor = floor;
		this.rooms = this.#floorAt(floor);
		this.progress.deepest = Math.max(this.progress.deepest, floor);
		this.#stand(at === "entrance" ? 0 : this.#endOf(this.rooms), at === "end" ? "right" : "left");
		this.emit("arrived", this.hero);
		this.#note({ kind: "depth", floor });
	}

	/** The room that holds the way down. */
	#endOf(rooms: Room[]): number {
		return rooms.findIndex((room) => room.fixtures.some(({ kind }) => kind === "stairs-down"));
	}

	/** Puts the character in a room, beside what stands on one of its sides. */
	#stand(room: number, side: keyof typeof BESIDE): void {
		this.#current = room;
		this.room.visited = true;
		this.arrows = [];
		Object.assign(this.hero, BESIDE[side], { facing: "down" });
		this.emit("travelled", this.hero);
	}

	/** Takes the passage between a floor's two stairs, which stays open once used from the far side. */
	#cross(): void {
		let { floor, progress, rooms } = this;
		if (this.#current === 0) {
			this.#stand(this.#endOf(rooms), "left");
			return;
		}
		let isNew = !progress.passages.includes(floor);
		if (isNew) {
			progress.passages.push(floor);
			rooms[0]!.fixtures.push({ kind: "passage", ...LANDINGS.right });
		}
		this.#stand(0, "right");
		if (isNew) this.emit("opened", this.hero);
	}

	/** Rests by a camp's fire, which burns out: one rest for each trip. */
	#rest(fire: Fixture): void {
		let { hero } = this;
		let { armor, shield } = this.progress.gear;
		hero.wounds = Math.max(0, hero.wounds - CAMP.wounds);
		for (let piece of [armor, shield]) {
			if (piece !== null) piece.condition = Math.min(1, piece.condition + CAMP.mended);
		}
		hero.stamina = this.effects.stamina;
		fire.kind = "embers";
		this.emit("rested", hero);
	}

	/** Ends a trip: the crystals in the bag are safe, and the dungeon fills with foes again. */
	#leaveDungeon(room: Room): void {
		this.floor = 0;
		this.#floors.clear();
		this.rooms = [room];
		this.#current = 0;
		this.arrows = [];
		this.travel = null;
		let { carried } = this;
		this.progress.crystals += carried;
		this.carried = 0;
		if (carried > 0) this.#note({ kind: "crystals", count: carried });
	}

	/** Leaves the streets, and whoever was speaking there. */
	#leaveTown(): void {
		this.#hush();
		this.people = [];
	}

	/** Comes out to the town, in front of a building's door or of the way down to the dungeon. */
	#goToTown(from: BuildingId | "dungeon"): void {
		this.#town ??= { room: createTown(), people: createPeople(this.#strolls) };
		let { people, room } = this.#town;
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
		this.keeper = building === "church" ? null : createKeeper(building);
		this.#leaveTown();
		this.#leaveDungeon(building === "church" ? createChurch() : createInterior(building));
		Object.assign(this.hero, HOME_SPOT.door, { facing: "up", buffer: null });
	}

	/** Returns home, with whatever was in the bag kept in the chest. */
	#goHome(at: Vector): void {
		let { hero } = this;
		let fallen = hero.action.kind === "fallen";
		this.place = "home";
		this.#leaveTown();
		this.#leaveDungeon(createHome());
		if (fallen) this.hero = createHero(at, this.progress, this.effects);
		else {
			let facing = at === HOME_SPOT.door ? "up" : "down";
			Object.assign(hero, { x: at.x, y: at.y, facing, buffer: null });
		}
	}

	/** Takes back a bag left on an earlier trip. */
	#recoverBag(fixture: Fixture): void {
		let isHere = (bag: DroppedBag) =>
			bag.floor === this.floor &&
			bag.room === this.#current &&
			bag.x === fixture.x &&
			bag.y === fixture.y;
		for (let bag of this.progress.bags.filter(isHere)) this.carried += bag.crystals;
		this.progress.bags = this.progress.bags.filter((bag) => !isHere(bag));
		this.room.fixtures = this.room.fixtures.filter(
			(other) => other.kind !== "bag" || other.x !== fixture.x || other.y !== fixture.y,
		);
		this.emit("bag", fixture);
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
	}

	/**
	 * Passes a day, with a new board at the Guild. Other adventurers take from the bags left below, but
	 * never the last crystal.
	 */
	#nextDay(): void {
		let { progress } = this;
		progress.day++;
		progress.bags = progress.bags.map((bag) => ({
			...bag,
			crystals: Math.round(bag.crystals * BAG_KEPT_PER_DAY),
		}));
		if (turnBoard(progress)) this.emit("job-failed", this.hero);
	}
}
