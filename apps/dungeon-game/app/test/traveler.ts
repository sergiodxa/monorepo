/**
 * A scripted player that lives a whole playthrough: it explores and fights below, decides when to come
 * back, and in the town sells, mends, buys, takes a job and prays before it goes down again. It keeps
 * the numbers of every trip, so the balance can be measured without a person.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CommissionRequest } from "../services/game/economy/state";
import type { MissionStatus } from "../services/game/growth/missions";
import type { FeatName } from "../services/game/growth/types";
import type { GuildmateId } from "../services/game/guildmates/cast";
import type { SpellId } from "../services/game/magic/spells";
import type { Attributes } from "../services/game/progress";
import type { Usable } from "../services/game/reach";
import type { Trade } from "../services/game/trade";
import type {
	BuildingId,
	Controls,
	Fixture,
	Foe,
	FoeSpecies,
	GameEvent,
	GodId,
	Item,
	Gear,
	Hand,
	HeldItem,
	PotionKind,
	Progress,
	Room,
	Side,
	Slot,
	TradeId,
	Vector,
	FocusKind,
	WeaponKind,
	UniqueId,
} from "../services/game/types";
import type { StyleId } from "../services/game/world/types";

import { CRYSTAL_VALUES, GEAR_PRICES, GRIMOIRES, WEAPONS } from "../services/game/balance";
import { addItem } from "../services/game/belt";
import { carefulWay } from "../services/game/caution/paths";
import { placesOpen } from "../services/game/companions/board";
import { hire, offersToday, priceOf } from "../services/game/companions/hiring";
import { isHired } from "../services/game/companions/state";
import {
	collectOrder,
	commission,
	commissionPrice,
	makeOrder,
	masteryOf,
	partsNeeded,
} from "../services/game/economy/artisans";
import { RARE_METAL } from "../services/game/economy/balance";
import { keep } from "../services/game/economy/state";
import { Game, newProgress } from "../services/game/engine";
import { doorAt, isHall, isShut, isSolid, sizeOf, STEPS, TILE } from "../services/game/floor";
import { isAwake, isBeaten, isHiding } from "../services/game/foes/state";
import {
	isHeavy,
	MATERIALS,
	otherHand,
	plainFocus,
	plainShield,
	plainWeapon,
	weaponsOf,
} from "../services/game/gear";
import { gemsIn, improvementOf } from "../services/game/gems";
import { GIFTS } from "../services/game/gifts";
import { FIELD } from "../services/game/growth/balance";
import { levelOf } from "../services/game/growth/layers";
import { isCrossing, missionStatus } from "../services/game/growth/missions";
import { gateAt } from "../services/game/growth/prayer";
import { equip, putItem, roomIn, takeItem } from "../services/game/inventory";
import {
	HANDS,
	isDurable,
	isEquipment,
	listPrice,
	needsHand,
	powerOf,
	focusOf,
	protectionOfItem,
	WEAPON_MATERIALS,
} from "../services/game/items";
import { handIn, isDone, jobsToday, takeJob } from "../services/game/jobs";
import { isKing } from "../services/game/kings/kinds";
import { knownSpell, learnSpell } from "../services/game/magic/progress";
import { SPELL_RANKS, SPELLBOOK } from "../services/game/magic/spells";
import { buyBag, buyOffer, nextBag, sellItem, stockToday, trades } from "../services/game/market";
import { waitingIn } from "../services/game/pack";
import { pricesOf } from "../services/game/prices";
import { escortBelow } from "../services/game/requests/escorts";
import { signOver, speakOfRequest } from "../services/game/requests/talking";
import { hush } from "../services/game/talk";
import {
	beltRoom,
	buyGear,
	buyItem,
	gearPrice,
	itemPrice,
	repair,
	repairPrice,
	sellCrystals,
	takeUsed,
} from "../services/game/trade";
import { FOCUS_KINDS } from "../services/game/types";
import { isVeiled } from "../services/game/veil";
import { withoutHall } from "../services/game/world/halls";

import type { SkillName } from "./player";
import type { RequestRecord, TeamRecord } from "./teamwork";

import { paceOf, planHeist } from "./heist";
import { pieceNamed, unnamed, wearing } from "./named";
import { Player } from "./player";
import { noTeam, TeamLog } from "./teamwork";

/** What a hand can hold, as a plan names it. */
export type Holding = WeaponKind | FocusKind | "shield";

/** Who plays, with what and for whom. */
export interface Person {
	skill: SkillName;
	/** The weapon they bring; without one, they keep and look for what their god gives. */
	weapon?: WeaponKind;
	god: GodId;
	/** What goes in the other hand, a shield unless told another; null, or a two-handed weapon, for nothing. */
	other?: Holding | null;
	/** Whether the weapon goes in the left hand, and the rest in the right one. */
	isSwapped?: boolean;
	/**
	 * The spells they know from the first day, all of a level, or each once they have been as deep as its
	 * grimoires begin; and whether calling allies is all they do.
	 */
	spells?: { ids: SpellId[]; level: number; isFound?: boolean };
	isCaller?: boolean;
	/** Whether they only cast, and never strike. */
	isCaster?: boolean;
	/** Whether they go straight down past everybody, and fight only behind a shut door. */
	isSneak?: boolean;
	/** Whether they only learn what they find, and never buy a grimoire. */
	isThrifty?: boolean;
	/** A piece they wear from the first day and never change, with its name or, to compare, without it. */
	piece?: { id: UniqueId; isNamed: boolean };
	/** Whether they never cast, read or buy a spell. */
	isMundane?: boolean;
	/** Whether they give up a basic spell, for a better one of their god's branch. */
	upgrades?: boolean;
	/** Whether they keep away while they have mana, or close in; what their god suggests without it. */
	keepsAway?: boolean;
	/** Whether they try to surprise whoever has not seen them; what their god suggests without it. */
	stalks?: boolean;
	/** Whether they keep their spells for foes out of reach; what their god suggests without it. */
	brawls?: boolean;
	/** Whether they refuse heavy armor, waiting for a light one that protects more. */
	isLight?: boolean;
	/** What they do with gems: improve what they wear, unless told to improve what they sell, or to ignore them. */
	gems?: "wear" | "sell" | "ignore";
	/** How many companions they hire for each trip, while they can pay for them; nobody unless told. */
	company?: number;
	/** The only ones they go with, whoever is on the board that day, for the same price. */
	mates?: ReadonlyArray<GuildmateId>;
	/** Whether they do what the people of the town ask for, and take neighbors to a floor. */
	helps?: boolean;
	escorts?: boolean;
	/** The potions for a fight they want on the belt; every other place is for healing, and so are the first two. */
	belt?: Partial<Record<"mana" | "stamina", number>>;
}

/** How far from a counter somebody stands to use it from another side, in pixels. */
const BESIDE = 22;

/** The healing potions somebody buys before any other. */
const HEALS_FIRST = 2;

/** What a piece of a hand is, as a plan names it. */
function kindOf(piece: HeldItem): Holding {
	if (piece.type === "focus") return piece.focus;
	return piece.type === "weapon" ? piece.weapon : "shield";
}

/** Whether a plan for a hand is an object for spells. */
function isFocus(kind: Holding): kind is FocusKind {
	return FOCUS_KINDS.includes(kind as FocusKind);
}

/** A plain piece of the first material for a hand. */
function firstOf(id: string, kind: Holding): HeldItem {
	if (kind === "shield") return plainShield(id, "wood");
	return isFocus(kind) ? plainFocus(id, "wood", kind) : plainWeapon(id, materialOf(kind), kind);
}

/** What a player holds the first day, whole and of the first material. */
function firstHands({ god, isSwapped, other = "shield", weapon }: Person): Pick<Gear, Hand> {
	if (weapon === undefined)
		return structuredClone({ right: GIFTS[god].right, left: GIFTS[god].left });
	let own = plainWeapon("first", materialOf(weapon), weapon);
	if (WEAPONS[weapon].hands === 2) return { right: own, left: null };
	if (other === null) return isSwapped ? { right: null, left: own } : { right: own, left: null };
	let beside = firstOf("beside", other);
	return isSwapped ? { right: beside, left: own } : { right: own, left: beside };
}

/** The floor the piece somebody never changes is made for, about as deep as a descent of a trial gets. */
const KEPT_LEVEL = 8;

/** What wearing the piece somebody never changes adds to what they hold the first day. */
function firstPiece({ piece }: Person): Partial<Gear> {
	if (piece === undefined) return {};
	let made = piece.isNamed ? pieceNamed(piece.id) : unnamed(piece.id);
	return wearing({ ...made, id: KEPT, level: KEPT_LEVEL });
}

/** The id of the piece somebody never changes. */
const KEPT = "kept";

/** What happened on one floor during a trip. */
export interface FloorRecord {
	floor: number;
	seconds: number;
	wounds: number;
	falls: number;
	/** The value of the crystals picked up. */
	crystals: number;
	/** The coins a shop pays for what was found, and the coins of the chests. */
	finds: number;
	/** The coins it costs to mend what wore down. */
	wear: number;
	/** What the floor is dressed in. */
	style: StyleId;
	/** The rooms with somebody to fight that were walked into. */
	rooms: number;
	/** The wounds by what landed them, a species or a trap, and the falls by the last of them. */
	blows: Record<string, number>;
	deaths: Record<string, number>;
	/** What was met there, by its species. */
	met: Partial<Record<FoeSpecies, Meeting>>;
	/** What the company did. */
	team: TeamRecord;
	/** The potions drunk, by their kind. */
	drunk: Record<PotionKind, number>;
	/** Seconds with somebody awake, and those of them with mana for no spell, and out of breath. */
	fight: number;
	dry: number;
	tired: number;
}

/** How the ones of a species fared on a floor. */
export interface Meeting {
	/** How many woke up, and how many fell. */
	woke: number;
	fell: number;
	/** The seconds from waking to falling of those who did, and of the ones who fought alone, with how many. */
	seconds: number;
	alone: number;
	lone: number;
}

/** The coins a trip brought by where they came from, and those it took by what they paid for. */
export interface Ledger {
	crystals: number;
	jobs: number;
	items: number;
	chests: number;
	repairs: number;
	books: number;
	potions: number;
	gear: number;
	bags: number;
	rides: number;
	/** The gems picked up, which are not coins. */
	gems: number;
}

/** A grimoire a chest gave. */
export interface FoundBook {
	spell: SpellId;
	floor: number;
}

/** Something a level asks for that was done, and how long the character had been below. */
export interface Milestone {
	level: number;
	/** The attribute that has to grow, the feat, or the mission. */
	kind: "score" | "feat" | "mission";
	feat: FeatName | null;
	/** Seconds below since the level began. */
	seconds: number;
	/** The attempts at the mission lost before it. */
	tries: number;
}

/** One trip, from the door of the home until the character is ready for the next. */
export interface TripRecord extends Ledger {
	trip: number;
	/** Seconds below, and seconds walking the town before and after. */
	below: number;
	above: number;
	deepest: number;
	fell: boolean;
	floors: FloorRecord[];
	/** The coins left once everything is paid. */
	coins: number;
	/** What ended the way down: a fall, the wounds, the bag or the gear, stepping out by mistake, or anything else. */
	ended: string;
	/** The deepest floor before it, for a trip played again; missing on any other. */
	before?: number;
	attributes: Attributes;
	/** The experience it gave before the statue, of every attribute together. */
	practice: number;
	reputation: number;
	level: number;
	/** How far the mission of the level is, once everything is prayed for. */
	mission: MissionStatus["state"];
	/** The times the god's feat was done during the level, up to the ones it takes. */
	feats: number;
	/** The spells known. */
	spells: number;
	/** The chests opened, the grimoires they gave, the ones brought home, and the coins from the ones sold. */
	opened: number;
	found: FoundBook[];
	brought: SpellId[];
	soldBooks: number;
	/** The floors whose boss fell at some time. */
	bosses: number[];
	/** The attempts at the mission that ended without winning it, during the level. */
	losses: number;
	/** What the level asks for that was done on this trip. */
	milestones: Milestone[];
	/** The pieces that broke. */
	broken: string[];
	weapon: string;
	/** The coins paid in advance to whoever came along on this trip. */
	advance: number;
	/** The requests that ended on this trip. */
	requests: RequestRecord[];
	/** What stopped the player from going on, which means a hole in the script. */
	stuck: string | null;
}

/** When a trip ends for reasons other than the wounds. */
export interface Plan {
	/** Seconds below after which the player heads home. */
	seconds: number;
	/** The floor from which the player heads home. */
	floor: number;
	/**
	 * Whether nothing sends the player home and the gear is whole again on every floor, which leaves
	 * only the fights to tell one weapon from another.
	 */
	isTrial?: boolean;
}

/** A trip without a goal: down until something says to come back, for about as long as a sitting. */
export const FREELY: Readonly<Plan> = { seconds: 25 * 60, floor: Infinity };

/** What the first trip of the proposal is: down to the first camp, and back. */
export const FIRST: Readonly<Plan> = { seconds: Infinity, floor: 3 };

/** Down until the character falls, to compare weapons. */
export const TRIAL: Readonly<Plan> = { seconds: Infinity, floor: Infinity, isTrial: true };

/** The seconds after which somebody who walks a single floor gives up. */
const LONGEST_FLOOR = 1200;

/** The coins kept aside when buying something better, against a bad trip. */
const SAVINGS = 1.25;

/** How much better than the one in hand a weapon made to order has to be. */
const UPGRADE = 1.25;

/** The bones kept from sale, enough for a weapon with a few properties. */
const BONES = 8;

/** A trip with nothing earned or paid. */
function noCoins(): Ledger {
	return {
		crystals: 0,
		jobs: 0,
		items: 0,
		chests: 0,
		repairs: 0,
		books: 0,
		potions: 0,
		gear: 0,
		bags: 0,
		rides: 0,
		gems: 0,
	};
}

/** Whether a room is still to be walked by somebody who leaves the halls alone, whose hordes nobody has to face. */
function isUnwalked(room: Room): boolean {
	return !room.visited && !isHall(room);
}

/** Plays trip after trip in one game. */
export class Traveler extends Player {
	readonly person: Person;
	#floors = new Map<number, FloorRecord>();
	#team = new TeamLog();
	#advance = 0;
	#requests: RequestRecord[] = [];
	/** The deepest floor before the trip. */
	#reach = 0;
	#ledger = noCoins();
	#broken: string[] = [];
	#opened = 0;
	#found = new Map<string, FoundBook>();
	#soldBooks = 0;
	/** The most experience that has waited for the statue on this trip, since a fall costs some. */
	#practice = 0;
	#milestones: Milestone[] = [];
	/** The level being counted, what of it is done, and the seconds below since it began. */
	#level = { number: 1, seconds: 0, done: new Set<Milestone["kind"]>() };
	#stuck: string | null = null;
	#ended = "other";
	#trips = 0;
	#left = 0;
	/** Whether the character fell on this trip, which stays true once somebody has carried them home. */
	#hasFallen = false;
	/** Whether a fight ended somewhere else than it began, so the player has to look around again. */
	#isLost = false;

	/**
	 * Opens a new playthrough, chooses the god, takes the weapon in hand instead of the
	 * gift, and registers at the Guild. With a playthrough to go on from, it wakes up in that one instead, and
	 * the hands that play it are another person's.
	 */
	constructor(person: Person, seed: number, from?: { progress: Progress; hands: number }) {
		super(new Game(seed, from?.progress ?? newProgress()), person.skill, from?.hands ?? seed);
		this.person = person;
		this.onEvent = (event) => this.#note(event);
		this.isCaller = person.isCaller === true;
		this.isCaster = person.isCaster === true;
		this.isMundane = person.isMundane === true;
		this.keepsAway = person.keepsAway ?? null;
		this.stalks = person.stalks ?? null;
		this.brawls = person.brawls ?? null;
		if (from !== undefined) return;
		this.#choose(person.god);
		let { progress } = this.game;
		progress.gear = { ...progress.gear, ...firstHands(person), ...firstPiece(person) };
		this.#learnPlanned();
		this.#register();
	}

	/**
	 * Learns the spells of the plan whose time has come, and says whether one still waits for its button. Without room
	 * for a plan known from the first day, it takes the place of the gift of the god.
	 */
	#learnPlanned(): boolean {
		let { ids = [], isFound = false, level = 1 } = this.person.spells ?? {};
		let { deepest, magic } = this.game.progress;
		let waiting = ids.filter((id) => knownSpell(magic, id) === null);
		let isTime = (id: SpellId) => !isFound || deepest >= GRIMOIRES.from[SPELLBOOK[id].rank];
		let isFull = magic.slots.filter((slot) => slot === null).length < waiting.length;
		if (!isFound && isFull) magic.slots.fill(null);
		for (let id of waiting.filter(isTime)) {
			learnSpell(magic, id);
			knownSpell(magic, id)!.level = level;
		}
		return !waiting.every(isTime);
	}

	/** Goes down, comes back by foot, by stone or carried, and gets ready for the next trip. */
	trip(plan: Plan = FREELY): TripRecord {
		this.#floors.clear();
		this.#ledger = noCoins();
		this.#broken = [];
		this.#opened = 0;
		this.#found.clear();
		this.#soldBooks = 0;
		this.#practice = 0;
		this.#milestones = [];
		this.#stuck = null;
		this.#reach = this.game.progress.deepest;
		this.#requests = [];
		let start = this.time;
		let fell = false;
		let { mission } = this.game.progress.growth;
		let goal = mission.state === "taken" ? mission.floor : Infinity;
		let { deepest, world } = this.game.progress;
		let isOpen = (one: number) =>
			one <= goal && gateAt(one + 1, this.game.progress.growth, deepest) === null;
		let { taken } = this.game.progress.requests;
		let asked = Math.min(...taken.flatMap(({ floor, isDone }) => (isDone ? [] : floor)), Infinity);
		let city = Math.max(0, ...world.cities.filter((one) => isOpen(one) && one <= asked));
		if (this.#descend(city)) {
			this.#left = this.time;
			this.#explore(plan);
		}
		let below = this.time - this.#left;
		fell = this.isFallen;
		let floors = [...this.#floors.values()];
		let brought = this.game.progress.bag.items.flatMap((item) =>
			item.type === "grimoire" ? [item.spell] : [],
		);
		let advance = this.#advance;
		this.#advance = 0;
		if (this.#stuck === null) this.#settle();
		let { progress } = this.game;
		let { growth } = progress;
		let { feats, state } = missionStatus(growth, progress.attributes, progress.god);
		return {
			...this.#ledger,
			trip: ++this.#trips,
			below,
			above: this.time - start - below,
			deepest: Math.max(0, ...floors.map(({ floor }) => floor)),
			fell,
			floors,
			coins: progress.coins,
			attributes: { ...progress.attributes },
			practice: this.#practice,
			reputation: progress.reputation,
			level: levelOf(growth),
			mission: state,
			feats,
			spells: progress.magic.slots.filter((slot) => slot !== null).length,
			opened: this.#opened,
			found: [...this.#found.values()],
			brought,
			soldBooks: this.#soldBooks,
			bosses: progress.world.bosses.map(({ floor }) => floor),
			losses: growth.mission.tries,
			milestones: this.#milestones,
			broken: this.#broken,
			advance,
			requests: this.#requests,
			weapon: weaponsOf(progress.gear)[0]?.weapon ?? "fists",
			stuck: this.#stuck,
			ended: this.#ended,
		};
	}

	/** Walks a single floor as a trip does, from its way in to the room of its stairs down, and says how it went. */
	crossOne(floor: number): FloorRecord & { won: boolean } {
		let { game } = this;
		this.#floors.clear();
		this.#stuck = null;
		game.travelTo(floor);
		let start = this.time;
		let isLate = () => this.time - start > LONGEST_FLOOR;
		for (;;) {
			this.#isLost = false;
			this.#crossFloor(isLate, true);
			if (!this.#isLost || isLate() || this.isFallen || game.floor !== floor) break;
		}
		let isThere = game.floor === floor && this.#find("stairs-down") !== undefined;
		if (this.#stuck !== null) this.#ended = this.#stuck;
		let record = this.#floors.get(floor)!;
		return { ...record, won: isThere && !this.isFallen && this.foes().length === 0 };
	}

	/** Why the last floor was not crossed, when it was the script that found no way. */
	get lostWay(): string | null {
		return this.#stuck === null ? null : String(this.#stuck);
	}

	/** Goes back and forth for some seconds between the rooms of a floor that somebody holds, as one who only wants their crystals. */
	paceFloor(floor: number, seconds: number): FloorRecord & { won: boolean } {
		let { game } = this;
		this.#floors.clear();
		this.#stuck = null;
		game.travelTo(floor);
		let start = this.time;
		let isHeld = ({ foes }: Game["room"]) =>
			foes.length > 0 && !foes.some(({ species }) => isKing(species));
		let goesOn = this.#clear();
		while (goesOn && this.time - start < seconds) {
			this.#isLost = false;
			goesOn = this.#cross(isHeld) || this.#isLost;
		}
		return { ...this.#floors.get(floor)!, won: !this.isFallen && game.floor === floor };
	}

	override get isFallen(): boolean {
		return this.#hasFallen;
	}

	/** Goes down through the entrance, or straight to the deepest city when that is cheap. */
	#descend(city: number): boolean {
		if (city > 0) {
			if (!this.#leaveHouse()) return false;
			if (this.#ride(city, 0.25)) return true;
			if (this.#stuck !== null) return false;
		}
		return this.#goTo("dungeon");
	}

	/** The record of the floor the character is on. */
	get #floor(): FloorRecord {
		let { floor, room } = this.game;
		let known = this.#floors.get(floor);
		if (known !== undefined) return known;
		let record: FloorRecord = {
			floor,
			seconds: 0,
			wounds: 0,
			falls: 0,
			crystals: 0,
			finds: 0,
			wear: 0,
			style: room.world?.style ?? "caves",
			rooms: 0,
			blows: {},
			deaths: {},
			met: {},
			team: noTeam(),
			drunk: { potion: 0, mana: 0, stamina: 0 },
			fight: 0,
			dry: 0,
			tired: 0,
		};
		this.#floors.set(floor, record);
		return record;
	}

	/** Writes down what happens below. */
	#note(event: GameEvent): void {
		let { end, item, kind, request, x, y } = event;
		this.#team.hear(event);
		if (request !== undefined && (kind === "request-paid" || kind === "request-failed")) {
			let { floor, goal, pay } = request;
			this.#requests.push({ kind: goal.kind, end: end ?? "paid", pay, floor, reach: this.#reach });
		}
		if (kind === "fallen") this.#hasFallen = true;
		if (kind === "lost") this.#broken.push(item?.type ?? "piece");
		if (this.game.place !== "floor") return;
		let record = this.#floor;
		let { lastBlow } = this.game;
		let cause = lastBlow?.by === "foe" ? lastBlow.species : (lastBlow?.trap ?? "other");
		if (kind === "wounded") {
			record.wounds++;
			record.blows[cause] = (record.blows[cause] ?? 0) + 1;
		}
		if (kind === "drank" && event.potion !== undefined) record.drunk[event.potion]++;
		if (kind === "fallen") {
			record.falls++;
			record.deaths[cause] = (record.deaths[cause] ?? 0) + 1;
		}
		if (kind === "looted" && item !== undefined) {
			if (item.type === "gem") this.#ledger.gems += item.count;
			else record.finds += pricesOf(this.game.progress, item).sell;
		}
		if (kind === "crystal") {
			let size = this.#sizes.get(`${x}/${y}`) ?? 0;
			record.crystals += CRYSTAL_VALUES[size]!;
		}
	}

	/** The foes awake in the room, with the seconds each has been, and whether another ever was with it. */
	#awake = new Map<Foe, { seconds: number; isAlone: boolean }>();
	/** The room they are in. */
	#fought: object | null = null;

	/** Counts how long every foe of the room lasts from when it wakes. */
	#watch(): void {
		let { foes } = this.game.room;
		if (this.#fought !== this.game.room) {
			this.#fought = this.game.room;
			this.#awake.clear();
			if (foes.length > 0) this.#floor.rooms++;
		}
		let { met } = this.#floor;
		let about = (species: FoeSpecies) =>
			(met[species] ??= { woke: 0, fell: 0, seconds: 0, alone: 0, lone: 0 });
		for (let [foe, { isAlone, seconds }] of this.#awake) {
			if (foes.includes(foe) && !isBeaten(foe)) continue;
			this.#awake.delete(foe);
			let one = about(foe.species);
			one.fell++;
			one.seconds += seconds;
			if (!isAlone) continue;
			one.alone += seconds;
			one.lone++;
		}
		let awake = foes.filter((foe) => isAwake(foe) && !isBeaten(foe));
		for (let foe of awake) {
			let known = this.#awake.get(foe);
			if (known === undefined) {
				known = { seconds: 0, isAlone: true };
				this.#awake.set(foe, known);
				about(foe.species).woke++;
			}
			known.seconds += 1 / 60;
			if (awake.length > 1) known.isAlone = false;
		}
	}

	/** The rooms it has already looked around in. */
	#hasSeen = new WeakSet<object>();
	/** The sizes of the crystals of the room, by where they lie, for when they are picked up. */
	#sizes = new Map<string, number>();

	/** Plays one step, and keeps the clock and the wear of the floor. */
	override step(controls: Parameters<Player["step"]>[0] = {}): void {
		let { game } = this;
		if (game.place === "floor") {
			this.#floor.seconds += 1 / 60;
			this.#level.seconds += 1 / 60;
			if (this.tick % 30 === 0) {
				let earned = Object.values(game.progress.pending).reduce((sum, one) => sum + one, 0);
				this.#practice = Math.max(this.#practice, earned);
				this.#measure();
				this.#sizes.clear();
				for (let { size, x, y } of game.room.crystals) this.#sizes.set(`${x}/${y}`, size);
			}
		}
		this.#team.begin(game);
		super.step(controls);
		if (game.place === "floor") {
			if (this.foes().some(isAwake)) {
				this.#floor.fight += 1 / 60;
				if (this.isDry) this.#floor.dry += 1 / 60;
				if (this.isTired) this.#floor.tired += 1 / 60;
			}
			this.#watch();
			this.#team.end(game, this.#floor.team);
		}
		let { encounter } = game;
		if (encounter !== null && encounter.kind !== "trips") {
			game.answerEncounter(encounter.kind === "scene" ? "accept" : "close");
		}
		while (game.prayer !== null) game.answerPrayer(true);
		game.closeGate();
	}

	/** Writes down what the level asks for as soon as it is done. */
	#measure(): void {
		let { attributes, god, growth } = this.game.progress;
		let number = levelOf(growth);
		if (number !== this.#level.number) this.#level = { number, seconds: 0, done: new Set() };
		let { done, seconds } = this.#level;
		let { feat, feats, hasScore, needed, state } = missionStatus(growth, attributes, god);
		let isDone = { score: hasScore, feat: feats >= needed, mission: state === "won" };
		for (let kind of ["score", "feat", "mission"] as const) {
			if (!isDone[kind] || done.has(kind)) continue;
			done.add(kind);
			let { tries } = growth.mission;
			this.#milestones.push({ level: number, kind, feat, seconds, tries });
		}
	}

	/** Says why the player cannot go on, once. */
	#fail(why: string): false {
		let { floor, hero, place, room } = this.game;
		let at = `${Math.round(hero.x)},${Math.round(hero.y)}`;
		let left = room.foes.map((foe) => {
			let doing = "move" in foe.action ? `${foe.action.kind} ${foe.action.move}` : foe.action.kind;
			return `${foe.species} ${doing} ${Math.round(foe.x)},${Math.round(foe.y)}`;
		});
		let style = room.world?.style ?? "none";
		this.#stuck ??= `${why}, at ${at} of room ${room.id} in ${place} ${floor} (${style}) with ${left.join("; ")}`;
		return false;
	}

	/**
	 * Walks to a point around whatever stands between, fighting whoever wakes up, and rolls through what holds it
	 * in one spot. Answers whether it got there, or `isOver` became true on the way.
	 */
	#walk(to: Vector, near: number, isOver: () => boolean = () => false): boolean {
		let { game } = this;
		let ends = this.time + 90;
		let from = game.room;
		let way: Vector = { x: 0, y: 0 };
		for (let steps = 0; this.time < ends; steps++) {
			if (this.isFallen) return false;
			if (isOver()) return true;
			if (game.room !== from) {
				this.#isLost = true;
				return false;
			}
			let { hero, room } = game;
			if (
				!this.#isSlipping &&
				game.place === "floor" &&
				room.foes.some((foe) => isAwake(foe) && !isBeaten(foe))
			) {
				if (!this.fight()) return this.isFallen ? false : this.#fail("a fight without end");
				continue;
			}
			if (Math.hypot(to.x - hero.x, to.y - hero.y) <= near) return true;
			if (steps % 5 === 0) way = carefulWay(room, hero, to);
			let isFar = Math.hypot(to.x - hero.x, to.y - hero.y) > 60;
			let runs =
				game.place === "town" || (this.#isSlipping && !isVeiled(hero) && room.foes.some(isAwake));
			let escape = this.#isSlipping ? (this.evade() ?? this.#hidden()) : null;
			let isHeld = escape === null && this.isCaught(way) && steps % 60 === 0;
			let walks = this.treading({ move: way, run: isFar && runs && hero.stamina > 30 });
			this.step(escape ?? (isHeld ? { move: way, dodge: true } : walks));
		}
		return this.#fail(`no way to ${Math.round(to.x)},${Math.round(to.y)}`);
	}

	/**
	 * Steps onto a fixture, or goes to another side of one behind a counter, for when something else is nearer
	 * to the button from here.
	 */
	#goAround(fixture: Usable): boolean {
		let { hero, room } = this.game;
		if (!isSolid(room, fixture.x, fixture.y)) return this.#walk(fixture, 5);
		let sides = Object.values(STEPS)
			.map(({ x, y }) => ({ x: fixture.x + x * BESIDE, y: fixture.y + y * BESIDE }))
			.filter(({ x, y }) => !isSolid(room, x, y))
			.sort(
				(a, b) => Math.hypot(b.x - hero.x, b.y - hero.y) - Math.hypot(a.x - hero.x, a.y - hero.y),
			);
		return sides[0] === undefined || this.#walk(sides[0], 5);
	}

	/** Uses a fixture with the button, from beside it. */
	#use(fixture: Usable): boolean {
		if (!this.#walk(fixture, 20)) return false;
		for (let tries = 0; tries < 120; tries++) {
			if (tries === 20 && !this.#goAround(fixture)) return false;
			if (this.game.speech === null && this.game.nearby()?.kind === fixture.kind) {
				this.step({ dodge: true });
				this.step();
				return true;
			}
			this.step(this.game.speech === null || tries % 2 === 0 ? {} : { dodge: true });
		}
		if (["bag", "chest", "loot"].includes(fixture.kind)) return true;
		return this.#fail(`nothing to use at the ${fixture.kind}`);
	}

	/** Whether something is still on the floor of the room, since the glow may gather it first. */
	#lies(one: Vector): boolean {
		let { crystals, fixtures } = this.game.room;
		return [...crystals, ...fixtures].some((other) => other === one);
	}

	/** The fixture of a kind in the room. */
	#find(kind: Fixture["kind"]): Fixture | undefined {
		return this.game.room.fixtures.find((fixture) => fixture.kind === kind);
	}

	/** Somebody or something of the world in the room. */
	#service(kind: Usable["kind"]): Usable | undefined {
		return this.game.services.find((one) => one.kind === kind);
	}

	/** Pays a trip to a city, or home with 0, when it costs little of what the player has. */
	#ride(to: number, share: number): boolean {
		let { game } = this;
		let carrier = this.#service("carrier");
		if (carrier === undefined || !this.#use(carrier)) return false;
		if (game.encounter?.kind !== "trips") return false;
		let trip = game.encounter.trips.find((one) => one.to === to);
		let before = game.progress.coins;
		let isWorth = trip !== undefined && trip.isAffordable && trip.price <= before * share;
		game.answerEncounter(isWorth ? { to } : "close");
		if (game.encounter !== null) game.answerEncounter("close");
		if (isWorth) this.#ledger.rides += trip!.price;
		return isWorth;
	}

	/** Walks onto stairs or a passage, answering whether it took the character somewhere. */
	#take(kind: "stairs-down" | "stairs-up" | "passage"): boolean {
		let { game } = this;
		let way = this.#find(kind);
		if (way === undefined) {
			this.#isLost = true;
			return false;
		}
		let { place, room } = game;
		let hasLeft = () => game.room !== room || game.place !== place;
		this.step();
		if (!this.#walk(way, 2, hasLeft)) return false;
		if (!hasLeft() && !this.#getAway(way, hasLeft)) return false;
		if (hasLeft()) return true;
		return this.#use(way) && (hasLeft() || this.#fail(`the ${kind} led nowhere`));
	}

	/**
	 * Has somebody who slips past the foes leave by a way they closed: unseen, stepping on it again, or with a
	 * fight when that is not to be. Answers false when the fight went wrong.
	 */
	#getAway(way: Vector, hasLeft: () => boolean): boolean {
		let ends = this.time + 4;
		while (this.#isSlipping && !hasLeft() && this.foes().some(isAwake)) {
			if (this.isFallen) return false;
			if (this.time > ends) return this.fight();
			let { hero } = this.game;
			let aside = { x: way.x, y: way.y + 30 };
			let isUnseen = isVeiled(hero);
			let escape = isUnseen ? null : (this.evade() ?? this.#hidden());
			if (escape !== null) this.step(escape);
			else if (!isUnseen) this.step();
			else if (!this.#walk(aside, 4) || !this.#walk(way, 2, hasLeft)) return false;
		}
		return true;
	}

	/** Whether the character is in the streets. */
	get #isOutside(): boolean {
		return this.game.place === "town";
	}

	/** Comes out to the street, from wherever the character is in the town. */
	#leaveHouse(): boolean {
		if (this.#isOutside) return true;
		let out = this.#find("door")!;
		if (!this.#walk({ x: out.x, y: out.y - 8 }, 3)) return false;
		this.step();
		for (let i = 0; i < 60 && !this.#isOutside; i++) this.step({ move: { x: 0, y: 1 } });
		if (!this.#isOutside) return this.#fail("the way out is shut");
		this.step();
		return true;
	}

	/** Goes through a door of the town, or out of a building. */
	#goTo(building: BuildingId | "dungeon"): boolean {
		let { game } = this;
		let { building: inside, place } = game;
		if (place !== "town" && (place === "home" ? "home" : inside) === building) return true;
		if (!this.#leaveHouse()) return false;
		let door = game.room.fixtures.find(
			(one) => (building === "dungeon" ? one.kind : one.building) === building,
		)!;
		for (let tries = 0; tries < 5; tries++) {
			if (!this.#walk({ x: door.x, y: door.y + 14 }, 3, () => game.place !== "town")) return false;
			for (let i = 0; i < 60 && game.place === "town"; i++) this.step({ move: { x: 0, y: -1 } });
			if (game.place !== "town") return true;
			for (let i = 0; i < 60; i++) this.step();
		}
		return this.#fail(`the door of the ${building} is shut`);
	}

	/** Chooses a god, and takes leave of them. */
	#choose(god: GodId): void {
		this.game.chooseGod(god);
		this.game.closeGift();
	}

	/** Has the Guild write down the name of a new character, with the bag and the first job. */
	#register(): void {
		if (this.game.errand !== "guild") return;
		if (!this.#goTo("guild") || !this.#use(this.#find("counter")!)) return;
		if (this.game.welcome === null) this.#fail("nobody to register with");
		this.game.closeWelcome();
	}

	/** Goes down floor by floor, until the plan or the body says to turn back, and comes back. */
	#explore(plan: Plan): void {
		let { game } = this;
		let start = this.time;
		this.#worst = { ...this.#conditions() };
		this.#isLost = false;
		let isDone = () => {
			if (plan.isTrial === true) return false;
			let hasWon = game.progress.growth.mission.state === "won";
			return hasWon || this.#spent() !== null || this.time - start > plan.seconds;
		};
		while (game.place === "floor") {
			let before = repairPrice(game.progress, "all");
			let { floor } = game;
			if (plan.isTrial === true) this.#renew();
			let goesOn = this.#crossFloor(isDone, floor >= plan.floor);
			let record = this.#floors.get(floor);
			if (record !== undefined) {
				record.wear += Math.max(0, repairPrice(game.progress, "all") - before);
			}
			let isElsewhere = this.#isLost || game.floor !== floor;
			this.#isLost = false;
			if (!goesOn && (!isElsewhere || this.isFallen || this.#stuck !== null || isDone())) break;
		}
		this.#ended = this.isFallen
			? "fell"
			: (this.#spent() ?? (game.place === "floor" ? "other" : "left"));
		if (this.isFallen || this.#stuck !== null || game.place !== "floor") return;
		this.#comeBack();
	}

	/** Explores a floor to its way down and takes it, unless the trip is over. Answers whether it did. */
	#crossFloor(isDone: () => boolean, isLast: boolean): boolean {
		let { game } = this;
		let hasDown = (room: typeof game.room) =>
			room.fixtures.some(({ kind }) => kind === "stairs-down");
		if (!this.#clear()) return false;
		let isOpen = game.progress.passages.includes(game.floor);
		let isShort =
			isOpen &&
			game.floor < game.progress.deepest &&
			!isLast &&
			!this.#isHunting &&
			!this.#isSearching;
		if (isShort && this.#find("passage") !== undefined && !hasDown(game.room)) {
			if (!this.#take("passage") || !this.#clear()) return false;
		}
		let isStraight = this.#isSlipping || escortBelow(game.progress) !== null;
		let isNew = game.floor >= game.progress.deepest && !isStraight;
		let wants = isNew ? Math.ceil(withoutHall(game.rooms).length * this.skill.explores) : 0;
		while (game.rooms.filter(({ visited }) => visited).length < wants) {
			if (isDone()) return false;
			if (!this.#cross(isUnwalked)) return false;
		}
		while (this.#isSearching) {
			if (isDone()) return false;
			if (!game.rooms.some(isUnwalked)) break;
			if (!this.#cross(isUnwalked)) return false;
		}
		let { tries } = game.progress.growth.mission;
		while (this.#isHunting && !this.#isCrossing && game.progress.growth.mission.tries === tries) {
			if (isDone()) return false;
			if (!game.rooms.some(isUnwalked)) break;
			if (!this.#cross(isUnwalked)) return false;
		}
		while (!hasDown(game.room)) {
			if (isDone()) return false;
			let known = game.rooms.some((room) => room.visited && hasDown(room));
			if (!this.#cross((room) => (known ? hasDown(room) : isUnwalked(room)))) return false;
		}
		if (this.#isSlipping && !this.#walk(this.#find("stairs-down")!, 14)) return false;
		let isUnopened = !game.progress.passages.includes(game.floor) && !this.#isSlipping;
		if (isUnopened && this.#find("passage") !== undefined) {
			if (!this.#take("passage")) return false;
			if (!isLast && !isDone() && !this.#take("passage")) return false;
		}
		if (isLast || isDone() || this.#isShut) return false;
		return this.#take("stairs-down");
	}

	/** Whether the god's mission waits on this floor. */
	get #isHunting(): boolean {
		let { floor, progress } = this.game;
		let { mission } = progress.growth;
		return mission.state === "taken" && mission.floor === floor;
	}

	/** Whether something somebody asked for is still somewhere on this floor. */
	get #isSearching(): boolean {
		let { floor, progress } = this.game;
		return progress.requests.taken.some(
			({ floor: on, goal, isDone }) =>
				on === floor && !isDone && goal.kind !== "escort" && goal.kind !== "bring",
		);
	}

	/** Whether the mission is to go straight from one end of this floor to the other. */
	get #isCrossing(): boolean {
		let { mission } = this.game.progress.growth;
		return this.#isHunting && mission.state === "taken" && isCrossing(mission.god);
	}

	/** Whether nobody on this floor is worth a fight: for a mission, or for whoever slips past them all. */
	get #isSlipping(): boolean {
		return this.#isCrossing || (this.person.isSneak === true && this.game.place === "floor");
	}

	/** What hides them now, when they go past the foes with it. */
	#hidden(): Partial<Controls> | null {
		return this.person.isSneak === true ? this.hide() : null;
	}

	/** Whether the Guild keeps the next floor shut until the next level. */
	get #isShut(): boolean {
		let { floor, progress } = this.game;
		return gateAt(floor + 1, progress.growth, progress.deepest) !== null;
	}

	/** What they went to pick up once: loot beside a passage would send them round the floor for ever. */
	readonly #tried = new WeakSet<object>();

	/** The condition of the weapons and the armor as the trip began. */
	#worst = { weapon: 1, body: 1 };

	/** The condition of the most worn weapon and of the armor; zero for what is missing. */
	#conditions(): { weapon: number; body: number } {
		let { gear } = this.game.progress;
		let conditions = weaponsOf(gear).map(({ condition }) => condition);
		let weapon = conditions.length === 0 ? 0 : Math.min(...conditions);
		return { weapon, body: gear.body?.condition ?? 0 };
	}

	/** Makes everything worn whole again. */
	#renew(): void {
		for (let item of Object.values(this.game.progress.gear)) {
			if (item !== null && isDurable(item)) item.condition = 1;
		}
	}

	/** What sends the player home: the wounds, the bag or the gear; null while nothing does. */
	#spent(): "wounds" | "bag" | "gear" | null {
		let { hero, progress } = this.game;
		let { patience, thrift } = this.skill;
		if (hero.potions === 0 && hero.wounds >= patience) return "wounds";
		if (roomIn(progress, "bag") === 0) return "bag";
		let { body, weapon } = this.#conditions();
		let isWorn =
			weapon < Math.min(thrift, this.#worst.weapon - 0.15) ||
			body < Math.min(thrift, this.#worst.body - 0.15);
		return isWorn ? "gear" : null;
	}

	/** Comes back to the town: with the return stone when badly wounded, and otherwise on foot. */
	#comeBack(): void {
		let { game } = this;
		let { belt } = game.progress;
		if (belt.stones > 0 && (game.hero.wounds >= 2 || game.floor > 6)) {
			for (let tries = 0; tries < 4 && belt.selected !== "stone"; tries++) {
				this.step({ swap: true });
				this.step();
			}
			for (let i = 0; i < 600 && game.place === "floor" && !this.isFallen; i++) {
				if (this.foes().some(isAwake)) this.fight();
				else this.step({ item: i % 60 === 1 });
			}
			if (game.place !== "floor" || this.isFallen) return;
		}
		for (let tries = 0; tries < 200 && game.place === "floor"; tries++) {
			if (this.isFallen || this.#stuck !== null) return;
			this.#climb();
		}
		if (game.place === "floor") this.#fail("no way back");
	}

	/** Goes one floor up, through the passage when it is at the far end. */
	#climb(): void {
		let { game } = this;
		if (this.#service("carrier") !== undefined && this.#ride(0, 0.25)) return;
		let hasUp = (room: typeof game.room) => room.fixtures.some(({ kind }) => kind === "stairs-up");
		let isAtEnd = this.#find("passage") !== undefined && !hasUp(game.room);
		if (isAtEnd && !this.#take("passage")) return;
		while (!hasUp(game.room)) if (!this.#cross(hasUp)) return;
		this.#take("stairs-up");
	}

	/** Goes to the closest room that fits, through known doors, and leaves each one clear. */
	#cross(fits: (room: Game["room"]) => boolean): boolean {
		let { game } = this;
		let from = game.room.id;
		let steps = new Map<number, { side: Side; before: number } | null>([[from, null]]);
		for (let [id] of steps) {
			if (id !== from && fits(game.rooms[id]!)) {
				let first: Side | null = null;
				for (let at = id; at !== from; at = steps.get(at)!.before) first = steps.get(at)!.side;
				let { floor } = game;
				if (!this.#leaveBy(first!)) return false;
				if (game.floor === floor) return this.#clear();
				this.#isLost = true;
				return false;
			}
			for (let [side, next] of Object.entries(game.rooms[id]!.doors)) {
				if (!steps.has(next)) steps.set(next, { side: side as Side, before: id });
			}
		}
		if (game.place !== "floor") return false;
		return this.#fail("no room left to look in");
	}

	/** Leaves the room through one of its doors. */
	#leaveBy(side: Side): boolean {
		let { game } = this;
		let { room } = game;
		let step = STEPS[side];
		let { columns, rows } = sizeOf(room);
		let [width, height] = [columns * TILE, rows * TILE];
		let way = doorAt(room, side);
		let door = {
			up: { x: way.x, y: 58 },
			down: { x: way.x, y: height - 20 },
			left: { x: 24, y: way.y + 4 },
			right: { x: width - 24, y: way.y + 4 },
		}[side];
		for (let tries = 0; tries < 6; tries++) {
			if (isShut(room) && !this.#rouse()) return false;
			if (!this.#walk(door, 3, () => game.room !== room)) return false;
			for (let i = 0; i < 90 && game.room === room; i++) {
				let isHeld = isShut(room) && this.foes().length > 0;
				let isFight = isHeld || (!this.#isSlipping && this.foes().some(isAwake));
				if (isFight && !this.fight()) return false;
				this.step(this.treading({ move: step }));
			}
			if (game.room !== room) break;
		}
		if (game.room === room) return this.#fail(`the ${side} door is shut`);
		while (game.travel !== null) this.step();
		if (this.#hasSeen.has(game.room)) return true;
		this.#hasSeen.add(game.room);
		for (let i = 0; i < this.skill.looks * 60 && !game.room.foes.some(isAwake); i++) {
			this.step(this.treading({}));
		}
		return true;
	}

	/**
	 * Beats whoever is in the room, takes what it holds and treats the wounds. Answers false when the
	 * character fell, or a fight beside the stairs ended on another floor.
	 */
	#clear(): boolean {
		let { game } = this;
		let { room } = game;
		if (this.#isSlipping) return this.foes().some(isAwake) ? !this.isFallen : this.#treat();
		if (game.prize !== null) this.#steal(game.prize);
		if (game.field !== null && this.foes().length === 0) {
			this.#walk(game.field, FIELD.radius * 0.4, () => this.foes().length > 0);
		}
		if (this.foes().length > 0 && !this.fight()) {
			return this.isFallen ? false : this.#fail("a fight without end");
		}
		if (!this.#rouse() || !this.#attend()) return false;
		for (let i = 0; i < 20; i++) this.step();
		if (game.room !== room) {
			this.#isLost = true;
			return false;
		}
		let seen = this.#tried;
		for (;;) {
			let isLoot = ({ kind }: Fixture) => kind === "loot" || kind === "bag";
			let next = [...game.room.crystals, ...game.room.fixtures.filter(isLoot)].find(
				(one) => !seen.has(one),
			);
			if (next === undefined) break;
			seen.add(next);
			let isBag = "kind" in next && next.kind === "bag";
			let isUsed = isBag || waitingIn(game.room).some((one) => one === next);
			let isTaken = isUsed
				? this.#use(next as Fixture)
				: this.#walk(next, 9, () => !this.#lies(next));
			if (!isTaken) return false;
			this.step();
		}
		let chest = game.room.fixtures.find((one) => one.kind === "chest" && one.isOpen !== true);
		if (chest !== undefined && !this.#openChest(chest)) return false;
		this.#dress();
		if (!this.#visit()) return false;
		let fire = this.#find("campfire");
		let { body } = game.progress.gear;
		if (fire !== undefined && (game.hero.wounds > 0 || (body?.condition ?? 1) < 0.6)) {
			if (!this.#use(fire)) return false;
		}
		return this.#treat();
	}

	/** Helps up whoever is on their knees once the room is quiet, answering whether the character is still up. */
	#attend(): boolean {
		for (let ends = this.time + 25; this.time < ends && !this.isFallen;) {
			let aid = this.foes().some(isAwake) ? null : this.aid();
			if (aid === null) break;
			this.step(aid);
		}
		return !this.isFallen;
	}

	/** Takes what a god wants stolen, waiting behind the turns of its guards as it watched them make. */
	#steal(prize: Vector): void {
		let { game } = this;
		let { hero, room } = game;
		let since = room.foes[0]?.action.time ?? 0;
		let way = planHeist(room, hero, { guards: room.foes, prize, since });
		if (way === null) return;
		let from = this.time;
		let isQuiet = () => room.foes.every((foe) => !isAwake(foe));
		while (game.prize !== null && isQuiet() && this.time - from < way.length) {
			this.step({ move: paceOf(way, hero, this.time - from) });
		}
	}

	/** Walks under whoever hides in a shut room until they come out, since its doors wait for them. */
	#rouse(): boolean {
		let { room } = this.game;
		for (let tries = 0; tries < 20 && this.game.room === room && isShut(room); tries++) {
			let hidden = room.foes.find((foe) => isHiding(foe));
			let isOut = () => this.foes().length > 0;
			if (hidden !== undefined && !this.#walk(hidden, 8, isOut)) return false;
			if (isOut() && !this.fight()) return false;
			this.step();
		}
		return true;
	}

	/** Uses what a safe zone, a city or somebody who fell here offers. */
	#visit(): boolean {
		let { game } = this;
		let { progress } = game;
		let fallen = this.#service("fallen");
		if (fallen !== undefined && "used" in fallen && fallen.used !== true) {
			if (!this.#use(fallen)) return false;
			for (let i = 0; i < 10; i++) this.step();
		}
		let { taken } = progress.requests;
		let awaited = game.services.find(
			(one) =>
				one.kind === "awaited" && taken.some(({ id, isDone }) => id === one.request && !isDone),
		);
		if (awaited !== undefined && !this.#use(awaited)) return false;
		let shelter = this.#service("shelter") ?? this.#service("inn");
		if (shelter !== undefined && game.hero.wounds > 0 && !this.#use(shelter)) return false;
		let smith = this.#service("repairer");
		let { body, weapon } = this.#conditions();
		if (smith !== undefined && Math.min(body, weapon) < 0.5 && progress.coins > 0) {
			if (!this.#use(smith)) return false;
			this.#mend();
			game.closeTrade();
		}
		let merchant = this.#service("merchant");
		if (merchant === undefined || beltRoom(progress, "potion") === 0) return true;
		if (progress.coins < itemPrice("potion", progress)) return true;
		if (!this.#use(merchant)) return false;
		this.#fillBelt();
		game.closeTrade();
		return true;
	}

	/** Opens a chest and picks up what it leaves. */
	#openChest(chest: Fixture): boolean {
		let { progress } = this.game;
		let before = progress.coins;
		if (!this.#use(chest)) return false;
		let found = progress.coins - before;
		this.#ledger.chests += found;
		this.#floor.finds += found;
		this.#opened++;
		for (let { item } of this.game.room.fixtures) {
			if (item?.type !== "grimoire" || this.#found.has(item.id)) continue;
			this.#found.set(item.id, { spell: item.spell, floor: this.game.floor });
		}
		for (let i = 0; i < 10; i++) this.step();
		for (let loot of waitingIn(this.game.room)) {
			if (!this.#tried.has(loot) && !this.#use(loot)) return false;
			this.#tried.add(loot);
		}
		return !this.isFallen;
	}

	/** Drinks while there is a wound and a potion for it. */
	#treat(): boolean {
		let { game } = this;
		let { belt } = game.progress;
		for (let tries = 0; tries < 4 && game.hero.wounds > 0 && belt.potions > 0; tries++) {
			if (belt.selected === "potion") break;
			this.step({ swap: true });
			this.step();
		}
		for (let tries = 0; tries < 6 && game.hero.wounds > 0 && belt.potions > 0; tries++) {
			this.step({ item: true });
			for (let i = 0; i < 100; i++) this.step();
		}
		return !this.isFallen;
	}

	/** Puts on whatever in the bag is better than what is worn, of the kind of weapon it plays with. */
	#dress(): void {
		let { isCalm, progress } = this.game;
		let carried = [...progress.bag.items];
		for (let item of carried) {
			let slot = this.#slotFor(item);
			if (slot === null || !isEquipment(item)) continue;
			if (this.#worth(item) > this.#worth(progress.gear[slot])) {
				equip(progress, item.id, needsHand(item) ? { isCalm, hand: slot as Hand } : { isCalm });
			}
		}
	}

	/** What the player means to hold in each hand. */
	get #plan(): Record<Hand, Holding | null> {
		let { god, isSwapped, other = "shield", weapon } = this.person;
		if (weapon === undefined) {
			let { left, right } = GIFTS[god];
			return { right: right && kindOf(right), left: left && kindOf(left) };
		}
		let beside = WEAPONS[weapon].hands === 2 ? null : other;
		return isSwapped ? { right: beside, left: weapon } : { right: weapon, left: beside };
	}

	/** The hand of the weapon the player is known for. */
	get #own(): Hand {
		return this.person.isSwapped ? "left" : "right";
	}

	/** Where the player would wear an item, or null for one that only makes coins. */
	#slotFor(item: Item): Slot | null {
		if (item.type === "weapon" || item.type === "shield" || item.type === "focus") {
			let kind = kindOf(item);
			let hands = HANDS.filter((hand) => this.#plan[hand] === kind);
			let { gear } = this.game.progress;
			return hands.sort((a, b) => this.#worth(gear[a]) - this.#worth(gear[b]))[0] ?? null;
		}
		if (item.type === "armor") {
			return this.person.isLight === true && isHeavy(item.material) ? null : item.slot;
		}
		return item.type === "accessory" ? "accessory" : null;
	}

	/** How good a piece is, for choosing between two of the same slot. */
	#worth(item: Item | null): number {
		if (item === null || !isEquipment(item)) return 0;
		if (item.id === KEPT) return Infinity;
		let properties = 1 + item.properties.length * 0.05;
		if (!isDurable(item)) return properties;
		if (item.condition < 0.3) return 0.01;
		if (item.type === "weapon") {
			return (
				(Object.values(this.#plan).includes(item.weapon) ? 1 : 0.2) * powerOf(item) * properties
			);
		}
		if (item.type === "armor") return protectionOfItem(item) * properties;
		if (item.type === "focus") return (focusOf(item)?.power ?? 0) * 5 * properties;
		return (1 + MATERIALS.shield.indexOf(item.material as "wood")) * properties;
	}

	/** Everything in the town between two trips. */
	#settle(): void {
		let { game } = this;
		for (let i = 0; i < 300 && this.isFallen && game.place === "floor"; i++) this.step();
		this.#hasFallen = false;
		let visits = [
			() => this.#at("guild", () => this.#dealWithGuild()),
			() => this.#dealWithArtisan(),
			() => this.#at("smith", () => this.#dealWithSmith()),
			() => this.#at("shop", () => this.#dealWithShop()),
			() => this.#askAround(),
			() => this.#hire(),
		];
		for (let visit of visits) if (!visit()) return;
		if (!this.#goTo("home")) return;
		if (!this.#use(this.#find("statue")!)) return;
		for (let i = 0; i < 20; i++) this.step();
		this.#use(this.#find("bed")!);
		if (game.place !== "home") this.#fail("no bed");
	}

	/** Hears who has something to ask in the streets and in the Guild, says yes, and tells what is done. */
	#askAround(): boolean {
		let { escorts = false, helps = false } = this.person;
		if (!helps && !escorts) return true;
		if (!this.#leaveHouse()) return false;
		this.#talkAll();
		if (!this.#goTo("guild")) return false;
		this.#talkAll();
		return true;
	}

	/** Talks to everybody here with a sign over them. */
	#talkAll(): void {
		let { game } = this;
		let { escorts = false, helps = false } = this.person;
		let { progress } = game;
		for (let person of game.people) {
			let sign = signOver(progress, person.id);
			if (sign === null) continue;
			let asked = progress.requests.asked.find(({ from }) => from === person.id);
			let isWanted = asked?.goal.kind === "escort" ? escorts : helps;
			if (sign === "asks" && (!isWanted || this.#isUnwise(asked!.floor))) continue;
			hush(game);
			if (!speakOfRequest(game, person)) speakOfRequest(game, person);
			if (game.encounter?.kind === "request") {
				game.answerEncounter(game.encounter.isFull ? "close" : "accept");
			}
			hush(game);
		}
	}

	/** Whether a floor is above the city the character sets out from, where nobody goes back to. */
	#isUnwise(floor: number): boolean {
		return floor < Math.max(0, ...this.game.progress.world.cities);
	}

	/** Hires whoever can be paid for the next trip at the notice board: the ones they know best first. */
	#hire(): boolean {
		let { game } = this;
		let { progress } = game;
		let { company = 0, mates } = this.person;
		let isFull = () => progress.company.hired.length >= company;
		if (company === 0 || isFull() || placesOpen(progress) === 0) return true;
		if (mates !== undefined) {
			for (let who of mates) this.#bring(who);
			return true;
		}
		if (!this.#goTo("guild") || !this.#use(this.#find("notice-board")!)) return false;
		if (!game.isAtBoard) return this.#fail("the notice board is not open");
		let offers = offersToday(game).filter(({ isHired: isTaken }) => !isTaken);
		for (let { price, who } of offers.sort((a, b) => b.trust - a.trust)) {
			if (isFull() || progress.coins < price * SAVINGS) continue;
			if (hire(game, who) === null) this.#advance += price;
		}
		game.closeBoard();
		return true;
	}

	/** Has somebody come along for their price even when they are not on the board. */
	#bring(who: GuildmateId): void {
		let { progress } = this.game;
		let price = priceOf(progress, who);
		if (isHired(progress, who) || progress.coins < price * SAVINGS) return;
		progress.coins -= price;
		this.#advance += price;
		let contract = { who, paid: price, day: progress.day };
		progress.company = { ...progress.company, hired: [...progress.company.hired, contract] };
	}

	/** Does business at a counter. */
	#at(building: TradeId, deal: () => void): boolean {
		if (!this.#goTo(building) || !this.#use(this.#find("counter")!)) return false;
		if (this.game.isTaught) this.game.closeTeaching();
		if (this.game.trading !== building) return this.#fail(`nobody at the ${building}`);
		deal();
		this.game.closeTrade();
		return true;
	}

	/** Adds a trade to the ledger, answering whether it happened. */
	#pay(entry: keyof Ledger, trade: Trade): boolean {
		if (trade.status !== "success") return false;
		this.#ledger[entry] += trade.data;
		return true;
	}

	/** Sells the crystals, hands the job in, takes the one that pays the most, and buys a larger bag. */
	#dealWithGuild(): void {
		let { progress, seed } = this.game;
		this.#pay("crystals", sellCrystals(progress));
		if (isDone(progress.jobs.taken)) this.#pay("jobs", handIn(progress));
		let isFit = ({ goal }: ReturnType<typeof jobsToday>[number]) =>
			goal.kind !== "depth" || goal.floor <= progress.deepest + 1;
		let [best] = jobsToday(seed, progress)
			.filter(isFit)
			.sort((a, b) => b.pay - a.pay);
		if (best !== undefined && progress.jobs.taken === null) takeJob(progress, best);
	}

	/** Picks up the weapon it ordered and orders a better one, walking to the workshop only for that. */
	#dealWithArtisan(): boolean {
		let { game } = this;
		let { progress, seed } = game;
		let { order } = progress.economy.artisans.smith;
		let isReady = order !== null && order.ready <= progress.day && roomIn(progress, "bag") > 0;
		if (!isReady && this.#wish() === null) return true;
		if (!this.#goTo("workshop") || !this.#use(this.#find("counter")!)) return false;
		if (game.visiting !== "workshop") return this.#fail("nobody at the workshop");
		let made = isReady ? collectOrder(progress, seed, "smith") : null;
		if (made?.status === "success") {
			keep(progress, made.data.account);
			putItem(progress, "bag", made.data.item);
			this.#dress();
		}
		let wish = this.#wish();
		if (wish !== null) {
			let ordered = commission(progress, wish, { bone: this.#bones });
			if (ordered.status === "success") {
				takeItem(progress, "bag", "part-bone", ordered.data.parts.bone);
				keep(progress, ordered.data.account);
				this.#ledger.gear += ordered.data.coins;
			}
		}
		game.closeVisit();
		return true;
	}

	/** The bones in the bag. */
	get #bones(): number {
		let bones = this.game.progress.bag.items.find((item) => item.id === "part-bone");
		return bones?.type === "part" ? bones.count : 0;
	}

	/** The best weapon it could order today for the worse of its hands, or null when none is worth it. */
	#wish(): CommissionRequest | null {
		let { progress } = this.game;
		if (progress.economy.artisans.smith.order !== null) return null;
		let mastery = masteryOf(progress.economy, "smith");
		let wishes = HANDS.flatMap((hand) => {
			let weapon = this.#plan[hand];
			if (weapon === null || weapon === "shield" || isFocus(weapon)) return [];
			let worn = this.#worth(progress.gear[hand]);
			return WEAPON_MATERIALS[weapon]
				.filter((material) => material !== RARE_METAL.material || mastery >= RARE_METAL.mastery)
				.flatMap((material) =>
					Array.from({ length: mastery + 1 }, (_, properties): CommissionRequest => ({
						piece: { type: "weapon", weapon },
						material,
						level: Math.max(1, progress.deepest),
						properties,
						chosen: [],
					})),
				)
				.map((request) => ({ request, gain: this.#worth(makeOrder(0, "", request)) / worn }));
		});
		let [best] = wishes
			.filter(({ gain }) => gain > UPGRADE)
			.filter(({ request }) => (partsNeeded(request).bone ?? 0) <= this.#bones)
			.filter(({ request }) => commissionPrice(progress, request) * SAVINGS <= progress.coins)
			.sort((a, b) => b.gain - a.gain);
		return best?.request ?? null;
	}

	/** Spends every gem it can on a piece, always with the first property offered. */
	#improve(item: Item): boolean {
		let { game } = this;
		let step = improvementOf(game.seed, game.progress, item);
		if (step === null || step.cost > gemsIn(game.progress)) return false;
		return game.improve(item.id, step.choices[0]?.effect ?? null).status === "success";
	}

	/** Spends the gems as this player does: on the weapon and then on the armor, or on what will bring the most coins. */
	#spendGems(): void {
		let { gems = "wear" } = this.person;
		let { progress } = this.game;
		if (gems === "ignore") return;
		if (gems === "wear") {
			for (let slot of [this.#own, "body", otherHand(this.#own)] as const) {
				let worn = progress.gear[slot];
				while (worn !== null && this.#improve(worn));
			}
			return;
		}
		let [best] = progress.bag.items
			.filter((item) => trades("smith", item) && this.#slotFor(item) !== this.#own)
			.sort((a, b) => listPrice(b) - listPrice(a));
		while (best !== undefined && this.#improve(best));
	}

	/** Sells what it does not use, mends what it wears and buys the next better piece it can afford. */
	#dealWithSmith(): void {
		let { progress, seed } = this.game;
		this.#dress();
		this.#spendGems();
		this.#sellAll("smith");
		takeUsed(progress, "sword", this.#own);
		takeUsed(progress, "armor");
		if (Object.values(this.#plan).includes("shield")) {
			takeUsed(progress, "shield", otherHand(this.#own));
		}
		this.#mend();
		this.#restock();
		for (let { item, price } of stockToday(seed, progress, "smith")) {
			let slot = this.#slotFor(item);
			if (slot === null || progress.coins < price * SAVINGS) continue;
			if (this.#worth(item) <= this.#worth(progress.gear[slot]) * 1.15) continue;
			if (this.#pay("gear", buyOffer(seed, progress, "smith", item.id))) this.#dress();
		}
		this.#sellAll("smith");
	}

	/** Mends everything worn, or as much as there are coins for, the weapon first. */
	#mend(): void {
		let { progress } = this.game;
		if (this.#pay("repairs", repair(progress, "all", this.game.priceRate))) return;
		for (let slot of [this.#own, "body", otherHand(this.#own)] as const) {
			this.#pay("repairs", repair(progress, slot, this.game.priceRate));
		}
	}

	/** The next potion somebody buys, by what they want on the belt, or null when it is full. */
	#nextPotion(): PotionKind | null {
		let { progress } = this.game;
		let { belt } = progress;
		if (beltRoom(progress, "potion") === 0) return null;
		if (belt.potions < HEALS_FIRST) return "potion";
		let { mana = 0, stamina = 0 } = this.person.belt ?? {};
		if (belt.mana < mana) return "mana";
		return belt.stamina < stamina ? "stamina" : "potion";
	}

	/** Buys potions until the belt is full. */
	#fillBelt(): void {
		let { progress } = this.game;
		for (let next = this.#nextPotion(); next !== null; next = this.#nextPotion()) {
			if (!this.#pay("potions", buyItem(progress, next))) break;
		}
	}

	/** Changes the belt for a full one for nothing, for a trial that starts at the door of the dungeon. */
	stock(): void {
		let { belt } = this.game.progress;
		Object.assign(belt, { potions: 0, mana: 0, stamina: 0, selected: "potion" });
		for (let next = this.#nextPotion(); next !== null; next = this.#nextPotion())
			addItem(belt, next);
	}

	/** Has the smith make the next material of whatever is furthest behind, once the coins allow it. */
	#restock(): void {
		let { progress } = this.game;
		let isLong = Object.values(this.#plan).includes("long-sword");
		let kinds = isLong ? (["armor", "sword", "shield"] as const) : (["armor", "shield"] as const);
		for (let kind of kinds) {
			let hand = kind === "shield" ? otherHand(this.#own) : this.#own;
			let worn = progress.gear[kind === "armor" ? "body" : hand];
			if (kind === "shield" && worn?.type !== "shield") continue;
			let materials = Object.keys(GEAR_PRICES[kind]) as (keyof typeof GEAR_PRICES.sword)[];
			let material = isDurable(worn!) ? (worn.material as (typeof materials)[number]) : "iron";
			let better = materials.slice(materials.indexOf(material) + 1);
			let next = better.find((one) => {
				return kind !== "armor" || this.person.isLight !== true || !isHeavy(one);
			});
			if (next === undefined || progress.coins < gearPrice(progress, kind, next, hand) * SAVINGS) {
				continue;
			}
			this.#pay("gear", buyGear(progress, kind, next, hand));
		}
	}

	/** Sells the parts, fills the belt, and buys the larger bag once it can. */
	#dealWithShop(): void {
		let { progress } = this.game;
		if (this.person.isMundane !== true) this.#readFound();
		this.#sellAll("shop");
		this.#fillBelt();
		this.#study();
		let price = itemPrice("stone", progress);
		if (progress.belt.stones === 0 && progress.coins > price * 4) {
			this.#pay("potions", buyItem(progress, "stone"));
		}
		let bag = nextBag(progress);
		if (bag !== null && progress.coins > 6000) this.#pay("bags", buyBag(progress, bag));
	}

	/** Reads the grimoires of the bag while a button is free, the most advanced first. */
	#readFound(): void {
		let { game } = this;
		if (this.#learnPlanned()) return;
		let rankOf = (spell: SpellId) => SPELL_RANKS.indexOf(SPELLBOOK[spell].rank);
		let books = game.progress.bag.items.filter((item) => item.type === "grimoire");
		for (let { id } of books.sort((a, b) => rankOf(b.spell) - rankOf(a.spell))) {
			if (game.read(id) && game.learn() === "full") this.#upgrade();
			game.closeReading();
		}
	}

	/**
	 * Gives up the least trained basic spell for the one being read, when it is the first of its rank and of
	 * the branch their god gives.
	 */
	#upgrade(): void {
		let { magic, god } = this.game.progress;
		let spell = this.game.reading?.spell;
		let gift = god === null ? undefined : GIFTS[god].spells[0];
		if (this.person.upgrades !== true || spell === undefined || gift === undefined) return;
		let { element, rank } = SPELLBOOK[spell];
		let slots = magic.slots.flatMap((known, slot) =>
			known === null ? [] : [{ slot, level: known.level, rank: SPELLBOOK[known.spell].rank }],
		);
		if (element !== SPELLBOOK[gift].element || slots.some((one) => one.rank === rank)) return;
		let basics = slots.filter((one) => one.rank === "basic").sort((a, b) => a.level - b.level);
		if (basics.length > 0) this.game.forget(basics[0]!.slot);
	}

	/** Buys a grimoire for a free button, and reads it at once. */
	#study(): void {
		let { game } = this;
		let { progress, seed } = game;
		if (this.person.isThrifty === true || this.person.isMundane === true) return;
		for (let { item, price } of stockToday(seed, progress, "shop")) {
			if (item.type !== "grimoire" || progress.coins < price * SAVINGS) continue;
			if (!progress.magic.slots.includes(null) || roomIn(progress, "bag") === 0) continue;
			if (!this.#pay("books", buyOffer(seed, progress, "shop", item.id))) continue;
			if (game.read(item.id)) game.learn();
			game.closeReading();
		}
	}

	/** How many of something in the bag nobody is waiting for: the artisan wants bones, and somebody may have asked for parts. */
	#spare(id: string): number {
		let { bag, requests } = this.game.progress;
		let asked = requests.taken.reduce(
			(sum, { goal }) =>
				sum + (goal.kind === "bring" && id === `part-${goal.part}` ? goal.count : 0),
			0,
		);
		let kept = (id === "part-bone" ? BONES : 0) + asked;
		if (kept === 0) return Infinity;
		let held = bag.items.find((item) => item.id === id);
		return (held?.type === "part" ? held.count : 0) - kept;
	}

	/** Sells everything in the bag a building buys, but for the parts somebody asks for. */
	#sellAll(building: TradeId): void {
		let { progress } = this.game;
		for (let { id } of progress.bag.items) {
			let count = this.#spare(id);
			let sold = sellItem(progress, building, id, count);
			this.#pay("items", sold);
			if (sold.status === "success" && id.startsWith("grimoire")) this.#soldBooks += sold.data;
		}
	}
}

/** What the first weapon of each kind is made of. */
function materialOf(kind: WeaponKind) {
	if (kind === "bow" || kind === "staff") return "wood";
	return kind === "cestus" ? "leather" : "iron";
}
