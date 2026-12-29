/**
 * The character's magic during a trip: the mana, the cooldowns, the chant and the spells in the room. A
 * spell leaves when its button is let go, so holding it aims. It reads the three buttons and the aim
 * each step, and changes the foes only through the engine's callback.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Weave } from "../gods";
import type { GodId, Vector } from "../types";

import { calledBy } from "../allies/kinds/index";
import { Orders } from "../allies/orders";
import { HECATE } from "../balance";
import { damageOfSpell } from "../damage";
import { isSoaked } from "../weapons/effects";

import type { PointerInput, Pointing } from "./aim";
import type { Landing } from "./craft";
import type { Cast, SpellWorld } from "./field";
import type { KnownSpell, MagicProgress, MagicStats } from "./progress";
import type { SpellId } from "./spells";

import { aimAt, Pointer } from "./aim";
import { CASTING, ECHO_DELAY, FIRE_SPREAD, MANA, SPELL_BUFFER, SPELL_EARNS } from "./balance";
import { SpellField } from "./field";
import { mightOf, ownOf, wieldedDamage } from "./objects";
import { knownSpell, practice } from "./progress";
import { landingsOf, releaseSpell, sustainSpell } from "./release";
import { effectsAt, SPELLBOOK, statsAt } from "./spells";

/** What the player and the character are doing in a step. */
export interface MagicInput extends PointerInput {
	/** Whether each spell's button is held, in the order of the slots. */
	spells: ReadonlyArray<boolean>;
	/** Where the character looks: the direction held, or the one of their facing while they stand. */
	front: Vector;
	/**
	 * Whether nothing else keeps the character busy. One that becomes false before a spell leaves cancels
	 * it for free, which is how a hit, a roll, a swing or a raised shield does.
	 */
	free: boolean;
}

/** A spell being recited. Once its time is whole it waits for its button to be let go. */
export interface Chant {
	slot: number;
	spell: SpellId;
	time: number;
	length: number;
}

/** Where the spell in hand would go now, for the page to draw. */
export interface AimedSpell extends Landing {
	spell: SpellId;
	/** Whether the player chose the way, which turns the character; until then it follows their front. */
	isChosen: boolean;
}

/** A spell from the press of its button until it leaves. */
interface SpellInHand {
	slot: number;
	spell: SpellId;
	pointer: Pointer;
	/** Whether the button is still down; without it, the spell leaves as soon as its chant ends. */
	isHeld: boolean;
}

/** A spell as it leaves: what favors it, and how full the bar of mana was as it was cast. */
interface Released {
	known: KnownSpell;
	weave: Weave | null;
	/** What multiplies its power for the spells before it. */
	might: number;
	brim: number;
}

/** A spell that goes on for as long as its button is held. */
interface GoingSpell {
	slot: number;
	known: KnownSpell;
	cast: Cast;
	pointer: Pointer;
	/** The mana each second of it costs. */
	price: number;
	time: number;
}

/** What the page shows of a slot. */
export interface SlotStatus {
	known: KnownSpell;
	/** The mana it costs now. */
	mana: number;
	/** What is left of its cooldown, from 1 down to 0, when it can be cast. */
	cooling: number;
	/** Whether there is mana for it. */
	affordable: boolean;
	/** Whether Hecate would make it stronger, for being another one than the last. */
	isWoven: boolean;
}

/** Who pays for the spells, which may ask less than their mana, and lend what is missing. */
export interface Purse {
	/** The mana a spell costs now, of all it would. */
	priceOf(spell: SpellId, mana: number): number;
	/** What multiplies the power of the next spell. */
	readonly might: number;
	/** The mana it could pay for from somewhere else. */
	readonly lends: number;
	/** Pays for some of it. */
	take(mana: number): void;
}

/** The one that asks for all of the mana and lends none. */
const PLAIN_PURSE: Purse = { priceOf: (_spell, mana) => mana, might: 1, lends: 0, take: () => {} };

/** The magic of one character. */
export class Magic {
	/** The points of mana left. */
	mana: number;
	/** The spell being recited, or null. */
	chant: Chant | null = null;
	/** Where the spell in hand would go, while the player aims it. */
	aimed: AimedSpell | null = null;
	/** Where the last spell went, which the character faces when it leaves. */
	direction: Vector = { x: 0, y: 1 };
	/** What the spells already cast are doing. */
	readonly field: SpellField;
	/** The orders to the allies, which the same buttons give while there is somebody to send. */
	readonly orders = new Orders();
	/** The spells known; the same object the playthrough saves. */
	readonly progress: MagicProgress;
	/** Who pays for the spells. */
	purse = PLAIN_PURSE;
	/** Seconds the page still shows that Hecate helped a spell. */
	woven = 0;
	#stats: MagicStats;
	/** The spell cast last, which stays from room to room. */
	#last: SpellId | null = null;
	#cooldowns = new Map<SpellId, { left: number; length: number }>();
	/** The spell whose button went down, until it leaves or is cancelled. */
	#inHand: SpellInHand | null = null;
	/** The spell that goes on now, while its button is held. */
	#going: GoingSpell | null = null;
	/** Time left slow after a spell left. */
	#casting = 0;
	/** Time left before mana starts to return. */
	#breath = 0;
	#held: ReadonlyArray<boolean> = [];
	/** A spell about to repeat by itself, as it was when it was cast. */
	#echo: { release: Released; pointing: Pointing; time: number } | null = null;
	/** The share of its chant that a spell begun in this step has already said. */
	#lead = 0;
	/** A press waiting for the character to be free. */
	#waiting: { slot: number; time: number } | null = null;

	/** Starts with all the mana and nothing in the room. */
	constructor(progress: MagicProgress, stats: MagicStats) {
		this.progress = progress;
		this.#stats = stats;
		this.mana = stats.mana;
		this.field = new SpellField({
			reached: (world, cast) => this.#reached(world, cast),
			restored: (mana) => this.restore(mana),
		});
	}

	/**
	 * The speed the character moves at while aiming, chanting or casting, or null when magic leaves it
	 * alone. It is zero while what moves them aims instead.
	 */
	get speed(): number | null {
		if (this.#going !== null) return this.#going.pointer.isStill ? 0 : CASTING.chantSpeed;
		if (this.#inHand?.isHeld === true && this.#inHand.pointer.isStill) return 0;
		if (this.chant !== null) return CASTING.chantSpeed;
		return this.#casting > 0 || this.aimed !== null ? CASTING.speed : null;
	}

	/** What a slot holds and whether it can be cast, or null for a free one. */
	status(slot: number): SlotStatus | null {
		let known = this.progress.slots[slot] ?? null;
		if (known === null) return null;
		let weave = this.#weaveOf(known.spell);
		let mana = this.#priceOf(known, weave);
		let cooldown = this.#cooldowns.get(known.spell);
		return {
			known,
			mana,
			cooling: cooldown === undefined ? 0 : cooldown.left / cooldown.length,
			affordable: this.mana + this.purse.lends >= mana,
			isWoven: weave !== null,
		};
	}

	/** The mana a spell costs now, or all it would without anybody's favor. */
	#priceOf({ level, spell }: KnownSpell, weave: Weave | null): number {
		return this.purse.priceOf(spell, statsAt(spell, level).mana * (weave?.mana ?? 1));
	}

	/** Spends mana, and has the purse pay for what is missing. */
	#pay(mana: number): void {
		let missing = mana - this.mana;
		this.mana = Math.max(0, this.mana - mana);
		if (missing > 0 && this.purse.lends > 0) this.purse.take(missing);
	}

	/** The slot of the spell that goes on while its button is held, or null. */
	get going(): number | null {
		return this.#going?.slot ?? null;
	}

	/** Whether the spell of a slot could be taken in hand this very moment. */
	canBegin(slot: number): boolean {
		let status = this.status(slot);
		if (status === null || this.#inHand !== null || this.#casting > 0) return false;
		return status.affordable && status.cooling === 0;
	}

	/** Gives the spell that begins in the next step a share of its chant already said. */
	lead(share: number): void {
		this.#lead = share;
	}

	/** What Hecate adds to a spell now: something to any but the last one, once there is a last one. */
	#weaveOf(spell: SpellId): Weave | null {
		return this.#last === null || this.#last === spell ? null : (this.#stats.weave ?? null);
	}

	/** How many spells were cast, which gives each its number. */
	#casts = 0;

	/** Fills the mana and ends every cooldown, as a night's sleep does. */
	rest(stats: MagicStats): void {
		this.#stats = stats;
		this.mana = stats.mana;
		this.leave();
		this.#cooldowns.clear();
	}

	/** Puts away the spell in hand for free, as when a menu opens over the game. */
	drop(): void {
		this.#letGo();
		this.#inHand = null;
		this.chant = null;
		this.aimed = null;
		this.#waiting = null;
		this.orders.drop();
	}

	/** Leaves behind the chant and the spells of a room; mana and cooldowns stay as they are. */
	leave(): void {
		this.drop();
		this.#echo = null;
		this.#casting = 0;
		this.field.clear();
	}

	/** Advances everything by a step. The god decides whether fire spreads. */
	step(
		world: SpellWorld,
		input: MagicInput,
		{ god, seconds, stats }: { god: GodId | null; stats: MagicStats; seconds: number },
	): void {
		this.#stats = stats;
		for (let spell of this.#owed.splice(0)) this.#train(world, spell);
		this.#recover(world, seconds);
		if (this.#echo !== null && (this.#echo.time -= seconds) <= 0) {
			let { pointing, release } = this.#echo;
			this.#echo = null;
			world.emit({ kind: "echo", spell: release.known.spell, x: world.hero.x, y: world.hero.y });
			this.#release(world, release, pointing);
		}
		let pressed = input.spells.findIndex((held, slot) => held && this.#held[slot] !== true);
		this.#held = [...input.spells];
		if (pressed !== -1) this.#waiting = { slot: pressed, time: SPELL_BUFFER };
		if (this.#going !== null) this.#goOn(world, input, this.#going, seconds);
		if (this.#inHand === null) this.#begin(world, input, seconds);
		else if (this.#waiting !== null && (this.#waiting.time -= seconds) <= 0) this.#waiting = null;
		if (this.#inHand !== null) this.#hold(world, input, this.#inHand, seconds);
		this.#lead = 0;
		this.field.step(world, seconds);
		if (god === "kagutsuchi") spreadFire(world);
	}

	/**
	 * Counts down what fades with time, and recovers mana after a pause without casting. A spell that hides
	 * the character rests from the moment they are seen again.
	 */
	#recover({ hero }: SpellWorld, seconds: number): void {
		for (let [spell, cooldown] of this.#cooldowns) {
			if (hero.veil?.spell === spell) continue;
			cooldown.left = Math.max(0, cooldown.left - seconds);
		}
		this.#casting = Math.max(0, this.#casting - seconds);
		this.#breath = Math.max(0, this.#breath - seconds);
		this.woven = Math.max(0, this.woven - seconds);
		let resting = this.#breath === 0 && this.chant === null;
		this.restore(resting ? this.#stats.recovery * seconds : 0);
	}

	/** Fits the mana to a full bar that has just changed size. */
	fit(stats: MagicStats): void {
		this.#stats = stats;
		this.mana = Math.min(stats.mana, this.mana);
	}

	/** Gives mana back up to the full bar, as some equipment does with each hit. */
	restore(mana: number): void {
		this.mana = Math.min(this.#stats.mana, this.mana + mana);
	}

	/** Takes the spell of the last press in hand as soon as the character can, or says why it cannot be cast. */
	#begin(world: SpellWorld, input: MagicInput, seconds: number): void {
		let waiting = this.#waiting;
		if (waiting === null) return;
		let { slot } = waiting;
		let status = this.status(slot);
		if (status === null) {
			this.#waiting = null;
			return;
		}
		let { spell } = status.known;
		let cooldown = this.#cooldowns.get(spell)?.left ?? 0;
		waiting.time -= seconds;
		if (cooldown > Math.max(0, waiting.time)) {
			this.#waiting = null;
			world.emit({ kind: "cooling", spell, x: world.hero.x, y: world.hero.y });
			return;
		}
		if (!input.free || this.#casting > 0 || cooldown > 0) {
			if (waiting.time <= 0) this.#waiting = null;
			return;
		}
		this.#waiting = null;
		if (!status.affordable) {
			world.emit({ kind: "no-mana", spell, x: world.hero.x, y: world.hero.y });
			return;
		}
		let ally = calledBy(spell);
		if (ally !== null && !world.canCall(ally)) {
			world.emit({ kind: "no-fallen", spell, x: world.hero.x, y: world.hero.y });
			return;
		}
		let pointer = new Pointer();
		pointer.step(input, 0);
		if (SPELLBOOK[spell].held !== undefined) {
			let weave = this.#weaveOf(spell)?.mana ?? 1;
			let price = statsAt(spell, status.known.level).mana * weave;
			this.#setGoing(world, { slot, known: status.known, pointer, price }, input);
			return;
		}
		this.#inHand = { slot, spell, pointer, isHeld: true };
		let length = SPELLBOOK[spell].numbers.chant * this.#stats.chant;
		if (length === 0) return;
		this.chant = { slot, spell, time: length * this.#lead, length };
		world.emit({ kind: "chanting", spell, x: world.hero.x, y: world.hero.y });
	}

	/**
	 * Goes on with the spell in hand: aims it while its button is held, and lets it out once the button
	 * is up and its chant is over, which is when the mana is spent.
	 */
	#hold(world: SpellWorld, input: MagicInput, inHand: SpellInHand, seconds: number): void {
		let { chant } = this;
		let { pointer, slot, spell } = inHand;
		let known = this.progress.slots[slot] ?? null;
		let isUp = input.spells[slot] !== true;
		let isDropped = inHand.isHeld && isUp && (pointer.isDropped || input.cancel === true);
		if (!input.free || isDropped || known?.spell !== spell) {
			this.#inHand = null;
			this.chant = null;
			this.aimed = null;
			if (chant === null) return;
			let { x, y } = world.hero;
			world.emit({ kind: "cancelled", spell, x, y, share: chant.time / chant.length });
			return;
		}
		inHand.isHeld &&= !isUp;
		if (inHand.isHeld) pointer.step(input, seconds);
		if (chant !== null) chant.time = Math.min(chant.length, chant.time + seconds);
		let isReady = chant === null || chant.time >= chant.length;
		let pointing = pointer.pointing(input.front);
		if (inHand.isHeld || !isReady) {
			this.aimed = pointer.isAiming ? this.#aim(world, known, pointing) : null;
			return;
		}
		this.#inHand = null;
		this.chant = null;
		this.aimed = null;
		this.#cast(world, known, pointing);
	}

	/** Lets out a spell that goes on with its button, which leaves with the press itself. */
	#setGoing(
		world: SpellWorld,
		going: Pick<GoingSpell, "known" | "pointer" | "price" | "slot">,
		{ front }: MagicInput,
	): void {
		let cast = this.#cast(world, going.known, going.pointer.pointing(front));
		this.#going = { ...going, cast, time: 0 };
	}

	/**
	 * Goes on with a spell for as long as its button is held and there is mana for it, toward where the player
	 * points now. Anything else the character starts ends it in the same step, the press of another spell too.
	 */
	#goOn(world: SpellWorld, input: MagicInput, going: GoingSpell, seconds: number): void {
		let { cast, known, pointer, price, slot } = going;
		let isKept = input.free && input.spells[slot] === true && this.progress.slots[slot] === known;
		if (!isKept || this.#waiting !== null || this.mana + this.purse.lends <= 0) {
			this.#letGo();
			return;
		}
		going.time += seconds;
		let { held, numbers } = SPELLBOOK[known.spell];
		if (going.time > held!.least) this.#pay(price * seconds);
		this.#breath = MANA.delay;
		pointer.step(input, seconds);
		let { hero, room } = world;
		let pointing = { ...pointer.pointing(input.front), range: numbers.range };
		let target = aimAt({ room, from: hero, foes: room.foes }, pointing);
		this.direction = target.direction;
		sustainSpell({ field: this.field, world, cast, target }, seconds);
	}

	/** Ends the spell that goes on with its button, which can be cast again after the share of its cooldown it used. */
	#letGo(): void {
		if (this.#going === null) return;
		let { known, time } = this.#going;
		let { full, least } = SPELLBOOK[known.spell].held!;
		let used = Math.min(1, Math.max(least, time) / full);
		let length = statsAt(known.spell, known.level).cooldown * used;
		this.#cooldowns.set(known.spell, { left: length, length });
		this.#going = null;
	}

	/** Where a spell would land if it left now. */
	#aim({ hero, room }: SpellWorld, { level, spell }: KnownSpell, pointing: Pointing): AimedSpell {
		let { range } = SPELLBOOK[spell].numbers;
		let target = aimAt({ room, from: hero, foes: room.foes }, { ...pointing, range });
		let landing = landingsOf({ room, hero, target, spell, effects: effectsAt(spell, level) });
		return { spell, isChosen: pointing.by !== "front", ...landing };
	}

	/** Pays for a spell and lets it out, and once more in a moment when it echoes. */
	#cast(world: SpellWorld, known: KnownSpell, pointing: Pointing): Cast {
		let { hero } = world;
		let { level, spell } = known;
		let { cooldown } = statsAt(spell, level);
		let { held } = SPELLBOOK[spell];
		let weave = this.#weaveOf(spell);
		let release = {
			known,
			weave,
			might: this.purse.might,
			brim: Math.min(1, this.mana / this.#stats.mana),
		};
		this.#casts++;
		this.#pay(this.#priceOf(known, weave) * (held?.least ?? 1));
		this.#last = spell;
		if (weave !== null) this.woven = HECATE.shows;
		if (held === undefined) this.#cooldowns.set(spell, { left: cooldown, length: cooldown });
		this.#casting = CASTING.time;
		this.#breath = MANA.delay;
		let isWoven = weave !== null;
		world.emit({ kind: "cast", spell, x: hero.x, y: hero.y, ...(isWoven ? { isWoven } : {}) });
		if (this.#stats.echo > 0 && calledBy(spell) === null && world.random() < this.#stats.echo) {
			this.#echo = { release: { ...release, known: { ...known } }, pointing, time: ECHO_DELAY };
		}
		return this.#release(world, release, pointing);
	}

	/** Lets a spell out where the character aims. */
	#release(
		world: SpellWorld,
		{ brim, known: { level, spell }, might, weave }: Released,
		pointing: Pointing,
	): Cast {
		let { hero, room } = world;
		let { range } = SPELLBOOK[spell].numbers;
		let target = aimAt({ room, from: hero, foes: room.foes }, { ...pointing, range });
		this.direction = target.direction;
		let dark = damageOfSpell(spell) === "darkness" ? this.#stats.darkness : 1;
		let { lasts, power, waits } = ownOf(this.#stats, spell);
		let damage = wieldedDamage(this.#stats, spell);
		let cast: Cast = {
			spell,
			power:
				statsAt(spell, level).power *
				mightOf(this.#stats, spell) *
				dark *
				power *
				might *
				(weave?.power ?? 1),
			effects: effectsAt(spell, level),
			reached: new Set(),
			given: new Set(),
			number: this.#casts,
			brim,
			...(damage === null ? {} : { damage }),
			...(weave === null ? {} : { isWoven: true }),
			...(lasts === 1 ? {} : { lasts }),
			...(waits === 0 ? {} : { waits }),
		};
		releaseSpell({ field: this.field, world, cast, target }, (amount) => this.restore(amount));
		return cast;
	}

	/** Trains the spell once for each cast that reaches a foe, and earns magic for each foe. */
	#reached(world: SpellWorld, { reached, spell }: Cast): void {
		world.learn(SPELL_EARNS[SPELLBOOK[spell].rank]);
		if (reached.size <= 1) this.#train(world, spell);
	}

	/** The spells whose allies reached a foe since the last step. */
	#owed: SpellId[] = [];

	/** Counts a foe an ally has just reached for the spell that called it, in the next step. */
	practise(spell: SpellId): void {
		this.#owed.push(spell);
	}

	/** Counts one use of a spell, and tells when that takes it up a level. */
	#train(world: SpellWorld, spell: SpellId): void {
		let known = knownSpell(this.progress, spell);
		if (known === null || !practice(known)) return;
		let { level } = known;
		let gained = SPELLBOOK[spell].improvements.find((one) => one.level === level);
		let { x, y } = world.hero;
		let event = { kind: "improved", spell, x, y, level } as const;
		world.emit(gained === undefined ? event : { ...event, effect: gained.effect });
	}
}

/**
 * Kagutsuchi's blessing: fire passes from a burning foe to the dry ones near it, whatever lit it. Each time it
 * passes it burns for less, so it always goes out.
 */
export function spreadFire({ room }: Pick<SpellWorld, "room">): void {
	let burning = room.foes.filter((foe) => foe.burning > 0);
	for (let source of burning) {
		let time = source.burning * FIRE_SPREAD.share;
		if (time < FIRE_SPREAD.least) continue;
		for (let foe of room.foes) {
			if (foe.burning > 0 || isSoaked(foe)) continue;
			if (Math.hypot(foe.x - source.x, foe.y - source.y) > FIRE_SPREAD.reach) continue;
			foe.burning = time;
		}
	}
}
