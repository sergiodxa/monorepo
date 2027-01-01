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

import type { Dart, Teammate } from "./allies/state";
import type { Errand, Gift, Goal, Welcome } from "./beginning";
import type { Cheat, Refusal } from "./cheats/cheats";
import type { Hit } from "./combat";
import type { Helping } from "./companions/kneeling";
import type { Voices } from "./companions/voice";
import type { Warnings } from "./companions/warnings";
import type { BankId } from "./economy/state";
import type { Fresh } from "./finds";
import type { GemError } from "./gems";
import type { Glow } from "./glow";
import type { Field } from "./growing";
import type { GrowthEffects, Moment } from "./growth/effects";
import type { Track } from "./growth/missions";
import type { Gate, Prayer } from "./growth/prayer";
import type { Trip } from "./growth/types";
import type { VisitId } from "./homes";
import type { ItemError } from "./inventory";
import type { Deed } from "./jobs";
import type { LastBlow } from "./last-blow";
import type { SpellEvent, SpellWorld } from "./magic/field";
import type { MagicStats } from "./magic/progress";
import type { SpellId } from "./magic/spells";
import type { Herd } from "./mounts/herd";
import type { Thrown } from "./named/thrown";
import type { Working } from "./named/workings";
import type { Loot } from "./pack";
import type { Attribute } from "./progress";
import type { Usable } from "./reach";
import type { RivalNews } from "./rivals/state";
import type { Answer } from "./strikes";
import type { Landed } from "./strikes";
import type { Spoken } from "./talk";
import type { SavedTrip } from "./trip/save";
import type {
	Arrow,
	BuildingId,
	Controls,
	EffectId,
	Equipment,
	Fixture,
	Foe,
	FoeSpecies,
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

import { cure } from "./ailing";
import { stepAllies } from "./allies/allies";
import { dismissForgotten } from "./allies/company";
import { allyToSend } from "./allies/orders";
import { robBags } from "./bags";
import { CAMP, DAY, EXPERIENCE, FIXED_STEP, PRICES_BELOW } from "./balance";
import { errandOf, giveGift, goalOf, register } from "./beginning";
import {
	answer,
	clockOf,
	conditionsOf,
	openCounter,
	servicesOf,
	stepPlace,
	trapFoe,
	useService,
} from "./below";
import { nextItem, spendItem } from "./belt";
import { stepBestiary } from "./bestiary/notes";
import { createSpellWorld, magicOf, stepMagic } from "./casting";
import { stepCheats, useCheat } from "./cheats/cheats";
import { escortedOf } from "./companions/escorts";
import { helpUp } from "./companions/kneeling";
import { noVoices, stepVoices } from "./companions/voice";
import { noWarnings } from "./companions/warnings";
import { helped, passMorning, payForRescue } from "./days";
import { rest } from "./economy/home";
import { isTricked } from "./favors";
import { greatIn, pickUp, stepFresh, wearFresh } from "./finds";
import { isAwake, stepArrows, stepFoe } from "./foes";
import { isBoss } from "./foes/bosses";
import { stepBursts } from "./foes/marks";
import { stepThrows } from "./foes/throws";
import { weigh } from "./gear";
import { improve } from "./gems";
import { isOfMagic } from "./gifts";
import { stepGlow } from "./glow";
import { favored } from "./gods";
import { fieldOn, nearHero, prizeOn, rollThrough, stepMission, tracksOn } from "./growing";
import { CALM, effectsOf } from "./growth/effects";
import { learned, worthOf } from "./growth/layers";
import { answerPrayer, beginPrayer } from "./growth/prayer";
import { newTrip } from "./growth/witness";
import { guildmatesHere } from "./guildmates/gathering";
import { endWalk } from "./guildmates/others/meeting";
import { stepHero } from "./hero";
import { bedsideOf, createHomeOf } from "./homes";
import { discardItem } from "./inventory";
import { isBroken, mendTo } from "./items";
import { noteDeed, turnBoard } from "./jobs";
import { learnFromGod, shelvedBook, spendBook } from "./library";
import { stepLuck } from "./luck";
import { Aim } from "./magic/aim";
import { Magic } from "./magic/magic";
import { forgetSpell, knownSpell, learnSpell } from "./magic/progress";
import { TRAITS as MOUNT_TRAITS } from "./mounts/balance";
import { createHerd, stepHerd } from "./mounts/herd";
import { stepMeeting } from "./mounts/meeting";
import { riddenBy, stepMount, switchMount } from "./mounts/riding";
import { stepFeats } from "./named/feats";
import { stepHeads } from "./named/heads";
import { chillAround, withNamed } from "./named/named";
import { purseOf } from "./named/purse";
import { stepRavens } from "./named/ravens";
import { stepRetorts } from "./named/retorts";
import { stepThrown } from "./named/thrown";
import { powerWith } from "./named/using";
import { stepWorkings } from "./named/workings";
import { newsOfFall, rememberFall } from "./neighborhood/falls";
import { placeIn, placeState } from "./neighborhood/places";
import { readNotices } from "./notices";
import { collect, leaveItem, recoverBag, unlock } from "./pack";
import { stepPeople } from "./people";
import { applyExperience, hasExperience, noAttributes, powerFrom } from "./progress";
import { fixtureNear, hasGuard, isService, listenerNear } from "./reach";
import { moveReputation } from "./reputation";
import { settleRequests } from "./requests/asking";
import { arriveWithEscort, waitAgain } from "./requests/escorts";
import { createHero, newProgress, NO_CONTROLS } from "./start";
import {
	ailHero,
	alert,
	answerBlow,
	prick,
	returnHit,
	stepSign,
	strikeFoe,
	strikeHero,
	suffer,
} from "./strikes";
import { endFarTalk, goOnTalking, speakTo } from "./talk";
import { passTime } from "./time";
import { takeAlms } from "./trade";
import { stepVeil } from "./veil";
import { isInterior, Ways } from "./ways";
import { AILMENTS } from "./weapons/effects";
import { skillOf, strongestOf } from "./weapons/hands";
import { isPeaceful } from "./world/conditions";
import { settleWorld } from "./world/memory";
import { stepPractice, watchYard } from "./yard";

export { newProgress, NO_CONTROLS };

/** How long the screen takes to move to the next room; the fight waits meanwhile. */
export const TRAVEL_TIME = 0.32;

/** What keeps a playthrough from being saved: a foe awake, or the character in the middle of something. */
export type Unsavable = "fight" | "busy";

/** What a player can turn on to have it easier. It changes nothing else, and nothing is lost by it. */
export interface Aids {
	/** Foes hold their attacks a moment longer before they strike. */
	warnings: boolean;
	/** A rest by the fire heals every wound. */
	fires: boolean;
}

/** How a playthrough opens. */
export interface GameOptions {
	/** Where the character is: rested by their bed, or by the door of the church. */
	from?: "bed" | "church";
	/** The trip in progress when it was saved, which goes on. One that is not possible is over, and they wake at home. */
	trip?: SavedTrip | null;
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
	/** The bank while the character is at its counter; the game waits until {@link closeVisit}. */
	visiting: VisitId | null = null;
	/** Whether the character sits at the barber's, choosing how their hair is cut. */
	isGrooming = false;
	/** What the character practices with in the yard of their home, or null anywhere else. */
	practice: Practice | null = null;
	/** The floor of the dungeon the character is on, or 0 outside it. */
	floor = 0;
	rooms: Room[];
	hero: Hero;
	arrows: Arrow[] = [];
	/** Who fights beside the character: the companions hired, and whoever their spells called, one of each kind at most. */
	allies: Teammate[] = [];
	/** What the powers of the pieces in use left in the room, and the foes they have just thrown. */
	workings: Working[] = [];
	thrown: Thrown[] = [];
	/** What the allies threw. */
	darts: Dart[] = [];
	/** The last foe beaten in this trip that a spell can raise, or null before there is one. */
	lastBeaten: FoeSpecies | null = null;
	/** The room where the character or a spell ally has struck a foe since they came in, which is when the companions join. */
	struckIn: Room | null = null;
	/** The foe the character struck last, with a weapon or a spell. */
	lastStruck: Foe | null = null;
	/** Whom the character is helping up right now. */
	helping: Helping | null = null;
	/** Seconds the allies have fought since the character's own last blow or spell reached a foe. */
	leftAlone = 0;
	/** The same seconds, since the last hit of the character or of an ally their spells called. */
	quiet = 0;
	/** The part of the quiet seconds the character has not spent preparing the next blow, arrow or spell. */
	unready = 0;
	progress: Progress;
	/** The ids of the lucky pieces worn since the character came to this floor, the only ones that count. */
	lucky: ReadonlyArray<string> = [];
	/** The value of the crystals in the bag, at risk until the character is out. */
	carried = 0;
	/** How many crystals those are, which is what fills the pouch of the bag. */
	shards = 0;
	/** The aids the player has on, which are theirs and never of the playthrough. */
	aids: Aids = { warnings: false, fires: false };
	/** Whether the player is reading the memorial of the church, which holds the game still. */
	isRemembering = false;
	/** Whether the player is reading the notice board of the Guild; the game waits until {@link closeBoard}. */
	isAtBoard = false;
	/** Whether the player is reading the board in the street; the game waits until {@link closeNotices}. */
	isAtNotices = false;
	/** What the companions say on this trip. */
	voices: Voices = noVoices();
	/** What the companions know of the character's armor, weapons and potions, to warn of them. */
	warnings: Warnings = noWarnings();
	/** Who or what wounded the character last on this page, or null before any wound. */
	lastBlow: LastBlow | null = null;
	/** The rival the last fall left below, or null when nobody stayed; the rescue tells it. */
	nemesis: RivalNews | null = null;
	/** Where the right stick points, and for a moment after it is let go. */
	readonly aim = new Aim();
	/** Whether the character is running, which foes hear from further away. */
	running = false;
	/** How many swings the character has made, which gives each its number. */
	swings = 0;
	/** Everyone who is around: in the streets, the church, the Guild, or a place below without foes. */
	people: Person[] = [];
	/** The animals at the ranch. */
	readonly herd: Herd;
	/** What someone is saying to the character, or null when nobody is. */
	speech: Speech | null = null;
	/** The move between two rooms, while it lasts. */
	travel: { from: number; side: Side; time: number } | null = null;
	/** The number of the room the character is in. */
	current = 0;
	/** What the character stands on and leaves there, for lack of room or because they just dropped it. */
	refused: Vector | null = null;
	/** The piece just taken from the floor, which can be worn at once until the character moves. */
	fresh: Fresh | null = null;
	/** The character's magic: its mana, its cooldowns and what the spells in the room are doing. */
	readonly magic: Magic;
	/** Whether the chest at home is open; the game waits until {@link closeChest}. */
	storing = false;
	/** Whether the bookcase at home is open; the game waits until {@link closeLibrary}. */
	browsing = false;
	/** Whether the showcase of the Collection at home is open; the game waits until {@link closeCollection}. */
	admiring = false;
	/** The grimoire being read, from the bag or the bookcase; the game waits until its spell is learned or it is closed. */
	reading: { id: string; spell: SpellId; isShelved?: boolean } | null = null;
	/** The step of a prayer the player is reading; the game waits until {@link answerPrayer}. */
	prayer: Prayer | null = null;
	/** Where the Guild has just stopped the character; the game waits until {@link closeGate}. */
	gate: Gate | null = null;
	/** What the god has just given; the game waits until {@link closeGift}. */
	gift: Gift | null = null;
	/** What the Guild has just given a new character; the game waits until {@link closeWelcome}. */
	welcome: Welcome | null = null;
	/** The glow that gathers small loot, on a trip of a character it has joined; null anywhere else. */
	glow: Glow | null = null;
	/** Whether the glow has just joined the character, and the player has yet to read about it. */
	isMeeting = false;
	/** Whether the smith is telling what the gems are for; the game waits until {@link closeTeaching}. */
	isTaught = false;
	/** What the growth remembers of this trip. */
	trip: Trip = newTrip();
	/** What the character stopped for in the world below; the game waits for {@link answerEncounter}. */
	encounter: Encounter | null = null;
	#events: GameEvent[] = [];
	/** What the spells see of the room and touch in it. */
	readonly #spells: SpellWorld;
	#spellEvents: SpellEvent[] = [];
	#held: Controls = NO_CONTROLS;
	/** Decides where the people of the town walk. */
	#strolls: SeededRandom;
	/** How many times each person has spoken, which picks their next line. */
	#spoken: Spoken = new Map();
	/** The finds left below that the way out already waited for. */
	readonly #reminded = new WeakSet<Fixture>();
	/** Every move between places. */
	readonly #ways: Ways;

	/** Opens a playthrough, at home unless it is told otherwise. A new character waits inside the Guild to choose a god. */
	constructor(
		seed: number,
		progress: Progress = newProgress(),
		{ from = "bed", trip = null }: GameOptions = {},
	) {
		progress.jobs.depth ??= progress.deepest;
		let promised = progress.requests.taken.filter(({ spot }) => spot !== null);
		progress.world = settleWorld(
			progress.world,
			progress.deepest,
			promised.map(({ floor }) => floor),
		);
		if (isOfMagic(progress.god)) learnFromGod(progress, progress.god);
		settleRequests(seed, progress);
		this.seed = seed;
		this.#strolls = createRandom(`${seed}/people`);
		this.herd = createHerd(seed);
		this.#ways = new Ways(this, this.#strolls);
		this.rooms = createHomeOf(progress.economy.home);
		this.progress = progress;
		this.magic = new Magic(progress.magic, magicOf(progress, this.#fitnessIn(CALM)));
		this.magic.purse = purseOf(this);
		let echoes = createRandom(`${seed}/echoes`);
		this.#spells = createSpellWorld(this, {
			note: (event) => this.#spellEvents.push(event),
			random: () => echoes.next(),
		});
		let { room, ...bedside } = bedsideOf(this.rooms);
		this.current = room;
		this.hero = createHero(bedside, progress, this.#fitnessIn(CALM));
		if (this.isChoosing) this.#ways.goInside("guild");
		else if (from === "church") this.#ways.goInside("church");
		else if (trip !== null) this.#ways.resume(trip);
		if (this.place !== "floor") waitAgain(progress);
		if (escortedOf(this) === null) endWalk(progress);
	}

	/** Whether a new character has yet to choose a god, and with them how to fight; nothing moves until then. */
	get isChoosing(): boolean {
		return this.errand === "god";
	}

	/** Why the playthrough cannot be saved at this moment, or null when it can: nobody saves in mid-blow. */
	get unsavable(): Unsavable | null {
		if (this.place !== "floor") return null;
		if (!this.isCalm) return "fight";
		return this.hero.action.kind === "free" && this.encounter === null ? null : "busy";
	}

	/** Every room where something of the character's may still lie: this one's place and the floors of the trip. */
	get roomsWalked(): Room[] {
		return [...new Set([...this.rooms, ...this.#ways.rooms])];
	}

	/** The trip in progress as a save keeps it, or null outside the dungeon. */
	describeTrip(): SavedTrip | null {
		return this.place === "floor" ? this.#ways.describe() : null;
	}

	/** What the attributes, the armor, a foe's slowness, a potion, a cheat and the place change right now. */
	get effects(): GrowthEffects {
		let fitness = this.#fitness;
		let { cost, recovery, speed } = conditionsOf(this);
		let { slowed: slowness, tireless = 0 } = this.hero;
		let slowed = slowness > 0 ? AILMENTS.slow : 1;
		let effort = tireless > 0 || this.progress.cheats.stamina ? 0 : 1;
		return {
			...fitness,
			speed: fitness.speed * slowed * speed,
			cost: fitness.cost * cost * effort,
			recovery: fitness.recovery * recovery,
		};
	}

	/** What the place where the character stands does to them; its `sight` counts their skills too. */
	get conditions(): Conditions {
		let conditions = conditionsOf(this);
		let mount = riddenBy(this.hero);
		let light = mount === null ? 1 : MOUNT_TRAITS[mount.kind].light;
		return { ...conditions, sight: conditions.sight * this.#fitness.light * light };
	}

	/** Whether a menu the character opened holds the game still. */
	get isPaused(): boolean {
		let { gate, gift, prayer, reading, storing, trading, visiting, welcome } = this;
		return (
			this.isChoosing ||
			storing ||
			this.browsing ||
			this.admiring ||
			this.isRemembering ||
			this.isAtBoard ||
			this.isAtNotices ||
			this.isTaught ||
			this.isGrooming ||
			[gate, gift, prayer, reading, trading, visiting, welcome].some((open) => open !== null)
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

	/** What the character's god wants stolen in this room, or null. */
	get prize(): Vector | null {
		let prize = prizeOn(this.rooms);
		return prize?.room === this.current ? prize : null;
	}

	/** The ground the character's god wants defended in this room, or null. */
	get field(): Field | null {
		let field = fieldOn(this.rooms);
		return field?.room === this.current ? field : null;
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
		let power = skillOf(strongestOf(gear, worth), worth) * skilled;
		let whole = withNamed(weigh({ ...effects, power }, gear), gear, moment);
		return this.floor === 0 ? whole : helped(whole, this.progress, this.#ways.elapsed);
	}

	/**
	 * Whether the weapons, the shield and the belt stay away here: everywhere but in the dungeon and the
	 * yard. The one place that says so, for whoever draws the character or offers its buttons.
	 */
	get weaponsAway(): boolean {
		return this.place !== "floor" && this.practice === null;
	}

	/** Whether running costs nothing here: wherever nobody fights, above ground or below. */
	get runsFreely(): boolean {
		let { world } = this.room;
		return this.weaponsAway || (world !== undefined && isPeaceful(world));
	}

	/** Which bank attends here: the fees and the interest of a loan change with it. */
	get bank(): BankId {
		if (this.place !== "floor") return "town";
		return this.room.world?.kind === "city" ? "city" : "zone";
	}

	/** Leaves the pouch without crystals, once somebody bought them. Those the Guild buys count for a job. */
	emptyPouch(): void {
		if (this.bank === "city" && this.carried > 0) {
			this.note({ kind: "crystals", count: this.carried });
		}
		this.carried = 0;
		this.shards = 0;
	}

	/** What anything sold or mended costs here for each coin it costs in the town: more below ground. */
	get priceRate(): number {
		return this.place === "floor" ? PRICES_BELOW : 1;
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
		let stats = magicOf(this.progress, this.#fitness);
		let quicker = powerWith(this.progress.gear, "fooling");
		if (quicker === null || !this.room.foes.some((foe) => isTricked(this, foe))) return stats;
		return { ...stats, recovery: stats.recovery * quicker };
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

	/** Opens a grimoire of the bookcase, answering whether there was one; it stays there until its spell is learned. */
	readShelved(spell: SpellId): boolean {
		let book = shelvedBook(this.progress.library, spell);
		if (book === null) return false;
		this.reading = { id: book.id, spell, isShelved: true };
		return true;
	}

	/**
	 * Learns the spell of the grimoire being read, which spends it and closes it. One already known, or
	 * without a free slot for it, keeps the book open; null when none is being read.
	 */
	learn(): ReturnType<typeof learnSpell> | null {
		if (this.reading === null) return null;
		let { id, isShelved = false, spell } = this.reading;
		let answer = learnSpell(this.progress.magic, spell);
		if (answer !== "learned") return answer;
		if (isShelved) spendBook(this.progress, spell);
		else discardItem(this.progress, id, 1);
		this.reading = null;
		return answer;
	}

	/** Forgets the spell of a slot, with its progress, and learns the grimoire's in its place. */
	forget(slot: number): ReturnType<typeof learnSpell> | null {
		if (this.reading === null) return null;
		if (knownSpell(this.progress.magic, this.reading.spell) !== null) return "known";
		let forgotten = forgetSpell(this.progress.magic, slot);
		if (forgotten !== null) dismissForgotten(this, forgotten);
		return this.learn();
	}

	/** Closes the grimoire unread, which keeps it, and lets the game go on. */
	closeReading(): void {
		this.reading = null;
	}

	/** Advances one step of {@link FIXED_STEP} with the buttons the player holds. */
	step(controls: Controls): void {
		let presses = {
			right: controls.right && !this.#held.right,
			left: controls.left && !this.#held.left,
			dodge: controls.dodge && !this.#held.dodge,
			item: controls.item && !this.#held.item,
			spell:
				controls.spells?.findIndex(
					(held, slot) => held && !this.#held.spells?.[slot] && allyToSend(this, slot) === null,
				) ?? -1,
		};
		let swaps = controls.swap === true && this.#held.swap !== true;
		this.#held = controls;
		if (this.isPaused) return;
		if (this.encounter !== null) {
			let isTalk = this.encounter.kind === "scene";
			if (presses.dodge) this.answerEncounter(isTalk ? "accept" : "close");
			return;
		}
		if (swaps && !wearFresh(this)) this.#swap();
		stepLuck(this);
		this.#passTime();
		stepCheats(this);
		if (this.travel !== null) {
			this.travel.time += FIXED_STEP;
			if (this.travel.time >= TRAVEL_TIME) this.travel = null;
			return;
		}
		watchYard(this);
		stepMount(this, FIXED_STEP);
		stepMeeting(this, FIXED_STEP);
		if (helpUp(this, controls)) presses.dodge = false;
		let isPlaying = this.room.animal?.isPlaying === true;
		if (presses.dodge && !isPlaying && (this.#talk() || this.#use())) return;
		if (presses.dodge && switchMount(this, controls)) presses.dodge = false;
		if (this.weaponsAway) {
			this.#walkUnarmed(controls, presses.dodge);
			if (!this.#walkOut(controls.move)) this.#ways.leaveRoom();
			return;
		}
		if (this.practice !== null) {
			stepPractice(this, { controls, presses }, { spells: this.#spells, strolls: this.#strolls });
			endFarTalk(this);
			this.#walkOut(controls.move);
			return;
		}
		this.#ways.tire();
		ailHero(this);
		this.aim.step(controls.aim, FIXED_STEP);
		stepHero(this, controls, presses, FIXED_STEP);
		rollThrough(this);
		stepMagic(this, this.#spells, controls);
		stepVeil(this, FIXED_STEP);
		stepFeats(this, FIXED_STEP);
		chillAround(this);
		stepRavens(this, FIXED_STEP);
		stepHeads(this, FIXED_STEP);
		stepRetorts(this, FIXED_STEP);
		if (this.hero.action.kind !== "fallen") {
			stepAllies(this, FIXED_STEP);
			for (let foe of this.room.foes) stepSign(this, foe);
			for (let foe of this.room.foes) stepFoe(this, foe, FIXED_STEP);
			for (let foe of this.room.foes) suffer(this, foe);
			stepBestiary(this);
			stepArrows(this, FIXED_STEP);
			stepBursts(this, FIXED_STEP);
			stepThrows(this, FIXED_STEP);
			stepWorkings(this, FIXED_STEP);
			stepThrown(this, FIXED_STEP);
			stepPlace(this);
			stepVoices(this, FIXED_STEP);
			stepMission(this);
			arriveWithEscort(this);
			stepPeople(this, this.#strolls, FIXED_STEP);
			endFarTalk(this);
		}
		if (this.hero.action.kind === "fallen") return;
		collect(this);
		stepGlow(this);
		stepFresh(this, controls.move);
		if (!this.#walkOut(controls.move)) this.#ways.leaveRoom();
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

	/** Answers a foe that struck from up close with what the armor and the shield have. */
	answerBlow(foe: Foe, direction: Vector, answer?: Answer): number | null {
		return answerBlow(this, foe, direction, answer);
	}

	/** Has the porcupine the character rides answer a foe that struck from up close. */
	prick(foe: Foe, direction: Vector): void {
		prick(this, foe, direction);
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
			this.#ways.descend(floor, "trip");
			return;
		}
		this.#ways.goToTown("dungeon");
		this.emit("travelled", this.hero);
	}

	/** Takes the character out to the dungeon's entrance, with the bag, and spends the return stone. */
	recall(): void {
		let { belt } = this.progress;
		spendItem(belt, "stone");
		this.hero.action = { kind: "free" };
		this.#ways.goToTown("dungeon");
		this.emit("recalled", this.hero);
	}

	/** Whether the character can go in through a building's door. */
	opens(building: BuildingId): boolean {
		let place = placeIn(building);
		if (place !== null) return placeState(this.progress, place) === "open";
		return building === "home" || isInterior(building);
	}

	/**
	 * Answers the step of the prayer: a yes accepts what it asks, and any answer moves on from what it only
	 * tells. Of the skills to choose, a yes keeps the one at `pick`. A new level rests the character.
	 */
	answerPrayer(isYes: boolean, pick = 0): void {
		if (this.prayer === null) return;
		let { progress, seed } = this;
		let before = this.prayer;
		let after = answerPrayer(before, isYes, { believer: progress, pick, seed });
		let { attributes, growth, prayer, reputation } = after;
		this.prayer = prayer;
		Object.assign(progress, { attributes, growth });
		let { mission } = growth;
		if (before.step === "offer" && mission.state === "taken") {
			this.#ways.forgetFloors(mission.floor);
		}
		moveReputation(progress, reputation);
		if (prayer?.step === "risen") this.hero.stamina = this.effects.stamina;
	}

	/** Opens or closes the passages of the floors of the trip, as the playthrough has them now. */
	fitPassages(): void {
		this.#ways.fitPassages();
	}

	/** Uses a cheat, which marks the playthrough for good, answering why not when it cannot be used. */
	cheat(cheat: Cheat): Refusal | null {
		return useCheat(this, cheat);
	}

	/** Leaves the closed way down, and lets the game go on. */
	closeGate(): void {
		this.gate = null;
	}

	/** What a new character has to do before anything else, or null once they are registered. */
	get errand(): Errand | null {
		return errandOf(this.progress);
	}

	/** What the player is pointed at next, or null down in the dungeon and once they know their way. */
	get goal(): Goal | null {
		return this.place === "floor" ? null : goalOf(this.progress);
	}

	/** Ends the scene of the god's gift, and lets the game go on. */
	closeGift(): void {
		this.gift = null;
	}

	/** Leaves the clerk who registered the character, and lets the game go on. */
	closeWelcome(): void {
		this.welcome = null;
	}

	/** Notes that the player has read about the glow that joined the character. */
	closeMeeting(): void {
		this.isMeeting = false;
	}

	/** Ends what the smith had to tell about the gems, and goes on to the trade. */
	closeTeaching(): void {
		this.isTaught = false;
		this.trading = "smith";
	}

	/** Closes the chest at home, and lets the game go on. */
	closeChest(): void {
		this.storing = false;
	}

	/** Steps away from the bookcase, and lets the game go on. */
	closeLibrary(): void {
		this.browsing = false;
	}

	/** Steps away from the showcase, and lets the game go on. */
	closeCollection(): void {
		this.admiring = false;
	}

	/** Leaves the counter of the bank, and lets the game go on. */
	closeVisit(): void {
		this.visiting = null;
	}

	/** Gets up from the chair of the barber, and lets the game go on. */
	closeBarber(): void {
		this.isGrooming = false;
	}

	/** Ends the trade at the counter, and lets the game go on. */
	closeTrade(): void {
		this.trading = null;
	}

	/** Takes a god for the whole playthrough, with their gift. One chosen before stays. */
	chooseGod(god: GodId): void {
		if (this.progress.god !== null) return;
		this.progress.god = god;
		this.gift = giveGift(this.progress, god);
		this.emit("chosen", this.hero);
	}

	/**
	 * Begins at the entrance of the dungeon, for a character in a hurry: with a god and their gift, and with all
	 * the Guild gives, whose counter knows them when they come up.
	 */
	setOut(god: GodId): void {
		if (this.progress.god !== null) return;
		this.chooseGod(god);
		if (this.gift !== null) this.gift.isSent = false;
		this.welcome = { ...register(this.progress, this.seed), isBelow: true };
		this.emit("registered", this.hero);
		[this.building, this.keeper] = [null, null];
		this.#ways.descend(1);
	}

	/** Steps back from the memorial, and lets the game go on. */
	closeMemorial(): void {
		this.isRemembering = false;
	}

	/** Leaves the notice board of the Guild. */
	closeBoard(): void {
		this.isAtBoard = false;
	}

	/** Steps away from the board in the street. */
	closeNotices(): void {
		this.isAtNotices = false;
	}

	/** Takes what the church's far altar has for the character, or only looks at it. */
	#beholdAltar(at: Vector): void {
		let potions = takeAlms(this.progress);
		if (potions > 0) this.emit("alms", at, { potions });
		else this.emit("beheld", at);
	}

	/** Chooses the next item the belt carries, in silence when it carries no other. */
	#swap(): void {
		let { belt } = this.progress;
		let next = nextItem(belt);
		if (next === belt.selected) return;
		belt.selected = next;
		this.emit("swapped", this.hero);
	}

	/** Wakes the character in the church after a fall, unless it was their only life: bag and experience are lost. */
	rescue(): void {
		if (this.progress.world.hardcore) return;
		this.progress.pending = noAttributes();
		let news = newsOfFall(this);
		let bill = payForRescue(this);
		this.#sleep();
		rememberFall(this.seed, this.progress, news);
		this.#ways.wake();
		let { nemesis } = this;
		this.nemesis = null;
		this.emit("rescued", this.hero, { bill, ...(nemesis === null ? {} : { rival: nemesis }) });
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
	 * until they take it back or the trip ends. Outside the dungeon it is thrown away.
	 */
	dropItem(id: string, count = Infinity): Result<Item, ItemError> {
		let dropped = discardItem(this.progress, id, count);
		if (dropped.status === "success" && this.place === "floor") {
			let left = leaveItem(this, dropped.data, this.hero);
			left.isLeft = true;
			this.refused = left;
		}
		return dropped;
	}

	/**
	 * Spends gems on a piece worn or in the bag, which waits for no foe to be awake. The pick is one of the
	 * properties `improvementOf` offers, or null when only the floor of the piece changes.
	 */
	improve(id: string, pick: EffectId | null): Result<Equipment, GemError> {
		return improve(this.seed, this.progress, id, { isCalm: this.isCalm, pick });
	}

	/** Uses what is nearby, answering whether there was anything. */
	#use(): boolean {
		let usable = this.nearby();
		if (usable === null) return false;
		if (isService(usable)) useService(this, usable);
		else this.#apply(usable);
		return true;
	}

	/** Takes the way the character has just walked into, answering whether there was one. */
	#walkOut(move: Vector): boolean {
		let way = this.#ways.steppedOn(move);
		if (way === null) return false;
		this.#apply(way);
		return true;
	}

	/** Where the character gets up from their own bed, in the room they sleep in. */
	get #bedside(): Vector {
		let { x, y } = bedsideOf(this.rooms);
		return { x, y };
	}

	/** Does what a fixture is for. */
	#apply(fixture: Fixture): void {
		switch (fixture.kind) {
			case "bed":
				this.#sleep();
				this.progress.economy = rest(this.progress.economy);
				this.hero = createHero(this.#bedside, this.progress, this.effects);
				this.emit("slept", fixture);
				break;
			case "statue":
				this.pray(fixture);
				break;
			case "stairs-down":
				this.#ways.descend(this.floor + 1);
				break;
			case "stairs-up":
				if (this.floor > 1) {
					this.#ways.enter(this.floor - 1, "end");
					break;
				}
				if (this.#remindsOfFinds(fixture)) break;
				this.#ways.goToTown("dungeon");
				this.emit("travelled", this.hero);
				break;
			case "loot":
				pickUp(this, fixture);
				break;
			case "dungeon":
				this.#ways.descend(1);
				break;
			case "door":
				this.#ways.open(fixture);
				break;
			case "counter":
				openCounter(this);
				this.emit("counter", fixture);
				break;
			case "high-altar":
				this.#beholdAltar(fixture);
				break;
			case "memorial":
				this.isRemembering = true;
				break;
			case "notice-board":
				this.isAtBoard = true;
				this.emit("notice-board", fixture);
				break;
			case "street-board":
				this.isAtNotices = true;
				readNotices(this.seed, this.progress);
				this.emit("street-board", fixture);
				break;
			case "passage":
				this.#ways.cross();
				break;
			case "lair-stairs":
				this.#ways.takeLairStairs();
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
			case "bookcase":
				this.browsing = true;
				break;
			case "showcase":
				this.admiring = true;
				break;
		}
		this.#ways.settle();
	}

	/** The great finds still on the floors of this trip, which are lost when it ends. */
	get greatFinds(): Loot[] {
		return greatIn(this.#ways.rooms);
	}

	/**
	 * Holds the way out of the dungeon once for the great finds still on its floors, which are lost with the
	 * trip. Answers whether there was any the player had not been reminded of.
	 */
	#remindsOfFinds(way: Vector): boolean {
		let left = this.greatFinds.filter((one) => !this.#reminded.has(one));
		if (left.length === 0) return false;
		for (let one of left) this.#reminded.add(one);
		this.emit("left-behind", way, { item: left[0]!.item, count: left.length });
		return true;
	}

	/** Goes on with the talk or ends it, or starts one with whoever is near. Answers whether there was anyone. */
	#talk(): boolean {
		if (this.speech !== null) {
			goOnTalking(this);
			return true;
		}
		let person = this.listener();
		if (person === null) return false;
		speakTo(this, person, this.#spoken);
		return true;
	}

	/** A step where the weapons stay away: the character only walks, runs and rolls. */
	#walkUnarmed({ move, run }: Controls, dodge: boolean): void {
		let presses = { right: false, left: false, dodge, item: false };
		stepHero(this, { ...NO_CONTROLS, move, run }, presses, FIXED_STEP);
		stepPeople(this, this.#strolls, FIXED_STEP);
		if (this.place === "town") stepHerd(this, FIXED_STEP);
		endFarTalk(this);
	}

	/**
	 * Applies the pending experience, the only place where it counts, and hears what the god has to say.
	 * Every prayer tells one of `prayed`, `unmoved` and `heard`.
	 */
	pray(statue: Vector): void {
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

	/** Rests by a camp's fire, which burns out: one rest for each trip. A broken piece needs a smith all the same. */
	#rest(fire: Fixture): void {
		let { hero } = this;
		let { body, feet, head, left, right } = this.progress.gear;
		let held = [right, left].filter((piece) => piece?.type !== "weapon");
		let treated = this.aids.fires ? hero.wounds : CAMP.wounds + this.effects.camp;
		hero.wounds = Math.max(0, hero.wounds - treated);
		for (let piece of [head, body, feet, ...held]) {
			if (piece !== null && !isBroken(piece)) mendTo(piece, piece.condition + CAMP.mended);
		}
		hero.stamina = this.effects.stamina;
		this.magic.restore(Infinity);
		for (let ally of this.allies) if (ally.mate !== null && ally.life > 0) ally.life = 1;
		fire.kind = "embers";
		this.emit("rested", hero);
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

	/**
	 * Sleeps at the inn of a city until the next morning, and gets up healed, along with their company. The
	 * trip goes on, and every other floor of it is as on the way down from home: with its foes and its chests back.
	 */
	lodge(inn: Vector): void {
		this.#ways.forgetFloors();
		this.#sleep();
		cure(this.hero);
		this.hero.wounds = 0;
		this.hero.stamina = this.effects.stamina;
		for (let ally of this.allies) if (ally.mate !== null && ally.life > 0) ally.life = 1;
		this.people = guildmatesHere(this);
		this.emit("slept", inn);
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
