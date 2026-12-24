/**
 * The character's magic during a trip: the mana, the cooldowns, the chant and the spells in the room. It
 * reads the three buttons and the aim each step, and changes the foes only through the engine's callback.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GodId, Vector } from "../types";

import type { Cast, SpellWorld } from "./field";
import type { KnownSpell, MagicProgress, MagicStats } from "./progress";
import type { SpellId } from "./spells";

import { aimAt } from "./aim";
import {
	CASTING,
	ECHO_DELAY,
	FIRE_SPREAD,
	MANA,
	SPELL_BUFFER,
	SPELL_EARNS,
	SPELL_NUMBERS,
} from "./balance";
import { SpellField } from "./field";
import { knownSpell, practice } from "./progress";
import { releaseSpell } from "./release";
import { effectsAt, SPELLBOOK, statsAt } from "./spells";

/** What the player and the character are doing in a step. */
export interface MagicInput {
	/** Whether each spell's button is held, in the order of the slots. */
	spells: ReadonlyArray<boolean>;
	/** Where the right stick points or has just pointed, or null to leave the aim to the front. */
	stick: Vector | null;
	/** Where the character looks: the direction held, or the one of their facing while they stand. */
	front: Vector;
	/**
	 * Whether nothing else keeps the character busy. One that becomes false during a chant cancels it,
	 * which is how a hit, a roll, a swing or a raised shield does.
	 */
	free: boolean;
}

/** A spell being recited. */
export interface Chant {
	slot: number;
	spell: SpellId;
	time: number;
	length: number;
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
}

/** The magic of one character. */
export class Magic {
	/** The points of mana left. */
	mana: number;
	/** The spell being recited, or null. */
	chant: Chant | null = null;
	/** Where the last spell went, which the character faces when it leaves. */
	direction: Vector = { x: 0, y: 1 };
	/** What the spells already cast are doing. */
	readonly field: SpellField;
	/** The spells known; the same object the playthrough saves. */
	readonly progress: MagicProgress;
	#stats: MagicStats;
	#cooldowns = new Map<SpellId, { left: number; length: number }>();
	/** Time left slow after a spell left. */
	#casting = 0;
	/** Time left before mana starts to return. */
	#breath = 0;
	#held: ReadonlyArray<boolean> = [];
	/** A spell about to repeat by itself, as it was when it was cast. */
	#echo: { known: KnownSpell; time: number } | null = null;
	/** A press waiting for the character to be free. */
	#waiting: { slot: number; time: number } | null = null;

	/** Starts with all the mana and nothing in the room. */
	constructor(progress: MagicProgress, stats: MagicStats) {
		this.progress = progress;
		this.#stats = stats;
		this.mana = stats.mana;
		this.field = new SpellField({ reached: (world, cast) => this.#reached(world, cast) });
	}

	/** The speed the character moves at while chanting or casting, or null when magic leaves it alone. */
	get speed(): number | null {
		if (this.chant !== null) return CASTING.chantSpeed;
		return this.#casting > 0 ? CASTING.speed : null;
	}

	/** What a slot holds and whether it can be cast, or null for a free one. */
	status(slot: number): SlotStatus | null {
		let known = this.progress.slots[slot] ?? null;
		if (known === null) return null;
		let { mana } = statsAt(known.spell, known.level);
		let cooldown = this.#cooldowns.get(known.spell);
		return {
			known,
			mana,
			cooling: cooldown === undefined ? 0 : cooldown.left / cooldown.length,
			affordable: this.mana >= mana,
		};
	}

	/** Fills the mana and ends every cooldown, as a night's sleep does. */
	rest(stats: MagicStats): void {
		this.#stats = stats;
		this.mana = stats.mana;
		this.#cooldowns.clear();
		this.leave();
	}

	/** Leaves behind the chant and the spells of a room; mana and cooldowns stay as they are. */
	leave(): void {
		this.chant = null;
		this.#waiting = null;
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
		this.#recover(seconds);
		if (this.#echo !== null && (this.#echo.time -= seconds) <= 0) {
			let { known } = this.#echo;
			this.#echo = null;
			world.emit({ kind: "echo", spell: known.spell, x: world.hero.x, y: world.hero.y });
			this.#release(world, known, input);
		}
		let pressed = input.spells.findIndex((held, slot) => held && this.#held[slot] !== true);
		this.#held = [...input.spells];
		if (this.chant !== null) this.#recite(world, input, seconds);
		else {
			if (pressed !== -1) this.#waiting = { slot: pressed, time: SPELL_BUFFER };
			this.#begin(world, input, seconds);
		}
		this.field.step(world, seconds);
		if (god === "kagutsuchi") spreadFire(world);
	}

	/** Counts down what fades with time, and recovers mana after a pause without casting. */
	#recover(seconds: number): void {
		for (let cooldown of this.#cooldowns.values()) {
			cooldown.left = Math.max(0, cooldown.left - seconds);
		}
		this.#casting = Math.max(0, this.#casting - seconds);
		this.#breath = Math.max(0, this.#breath - seconds);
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

	/** Starts the spell of the last press as soon as the character can, or says why it cannot be cast. */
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
		let length = SPELL_NUMBERS[spell].chant * this.#stats.chant;
		if (length === 0) {
			this.#cast(world, status.known, input);
			return;
		}
		if (input.spells[slot] !== true) return;
		this.chant = { slot, spell, time: 0, length };
		world.emit({ kind: "chanting", spell, x: world.hero.x, y: world.hero.y });
	}

	/** Goes on with a chant while its button is held and nothing interrupts it; the mana is spent at its end. */
	#recite(world: SpellWorld, input: MagicInput, seconds: number): void {
		let chant = this.chant!;
		let known = this.progress.slots[chant.slot] ?? null;
		if (!input.free || input.spells[chant.slot] !== true || known?.spell !== chant.spell) {
			this.chant = null;
			let { x, y } = world.hero;
			let share = chant.time / chant.length;
			world.emit({ kind: "cancelled", spell: chant.spell, x, y, share });
			return;
		}
		chant.time += seconds;
		if (chant.time < chant.length) return;
		this.chant = null;
		this.#cast(world, known, input);
	}

	/** Pays for a spell and lets it out, and once more in a moment when it echoes. */
	#cast(world: SpellWorld, known: KnownSpell, input: MagicInput): void {
		let { hero } = world;
		let { level, spell } = known;
		let { cooldown, mana } = statsAt(spell, level);
		this.mana = Math.max(0, this.mana - mana);
		this.#cooldowns.set(spell, { left: cooldown, length: cooldown });
		this.#casting = CASTING.time;
		this.#breath = MANA.delay;
		world.emit({ kind: "cast", spell, x: hero.x, y: hero.y });
		if (this.#stats.echo > 0 && world.random() < this.#stats.echo) {
			this.#echo = { known: { ...known }, time: ECHO_DELAY };
		}
		this.#release(world, known, input);
	}

	/** Lets a spell out where the character aims. */
	#release(world: SpellWorld, { level, spell }: KnownSpell, { front, stick }: MagicInput): void {
		let { hero, room } = world;
		let { range } = SPELL_NUMBERS[spell];
		let target = aimAt({ room, from: hero, foes: room.foes }, { front, range, stick });
		this.direction = target.direction;
		let cast: Cast = {
			spell,
			power: statsAt(spell, level).power * this.#stats.power,
			effects: effectsAt(spell, level),
			reached: new Set(),
		};
		releaseSpell({ field: this.field, world, cast, target }, (amount) => this.restore(amount));
	}

	/** Trains the spell once for each cast that reaches a foe, and earns magic for each foe. */
	#reached(world: SpellWorld, { reached, spell }: Cast): void {
		world.learn(SPELL_EARNS[SPELLBOOK[spell].rank]);
		let known = knownSpell(this.progress, spell);
		if (reached.size > 1 || known === null || !practice(known)) return;
		let { level } = known;
		let gained = SPELLBOOK[spell].improvements.find((one) => one.level === level);
		let { x, y } = world.hero;
		let event = { kind: "improved", spell, x, y, level } as const;
		world.emit(gained === undefined ? event : { ...event, effect: gained.effect });
	}
}

/**
 * Kagutsuchi's blessing: fire passes from a burning foe to those near it, whatever lit it. Each time it
 * passes it burns for less, so it always goes out.
 */
export function spreadFire({ room }: Pick<SpellWorld, "room">): void {
	let burning = room.foes.filter((foe) => foe.burning > 0);
	for (let source of burning) {
		let time = source.burning * FIRE_SPREAD.share;
		if (time < FIRE_SPREAD.least) continue;
		for (let foe of room.foes) {
			if (foe.burning > 0) continue;
			if (Math.hypot(foe.x - source.x, foe.y - source.y) > FIRE_SPREAD.reach) continue;
			foe.burning = time;
		}
	}
}
