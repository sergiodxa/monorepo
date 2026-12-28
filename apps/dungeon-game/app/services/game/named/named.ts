/**
 * Runs what the pieces with a name do. The fight asks here at each of its moments, and what is in use answers
 * from the data of each piece, so a new one is an entry of that table and nothing else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { GrowthEffects } from "../growth/effects";
import type { Harm } from "../growth/types";
import type { SpellId } from "../magic/spells";
import type { Equipment, Foe, Gear, Hand, Vector, WeaponItem } from "../types";
import type { HitEffects } from "../weapons/effects";

import { PUSH } from "../balance";
import { mend } from "../casting";
import { directionTo } from "../combat";
import { isBoss } from "../foes/bosses";
import { isLone } from "../foes/guardian";
import { mindOf } from "../foes/mind";
import { fullLifeOf, isAwake, isBeaten, isLost, isStronger } from "../foes/state";
import { isSteady, steadyAfter } from "../foes/traits";
import { joinEffects } from "../gear";
import { weaveOf } from "../gods";
import { isDurable, isForSpells } from "../items";
import { knownSpell } from "../magic/progress";
import { SPELLBOOK, statsAt } from "../magic/spells";
import { breathe, explode } from "../strikes";
import { hasRolled, isBehind } from "../trophies";
import { SLOTS } from "../types";
import { verdictOf } from "../weaknesses";
import { push as shove, slow, stun } from "../weapons/effects";

import type { Answer, Around, Condition, Moment, NamedEdge, NamedPower, Scope } from "./powers";

import { NAMED } from "./powers";

/** A piece with a name in use, with what it does. */
interface InUse {
	piece: Equipment;
	power: NamedPower;
}

/** The pieces with a name in use, from the right hand to the ring or the amulet. */
function inUse(gear: Gear): InUse[] {
	let used: InUse[] = [];
	for (let slot of SLOTS) {
		let piece = gear[slot];
		if (piece !== null && piece.unique !== null) used.push({ piece, power: NAMED[piece.unique] });
	}
	return used;
}

/** What the piece itself does, or nothing for one without a name. */
export function powerOfPiece(piece: Equipment | null | undefined): NamedPower {
	return piece?.unique === null || piece?.unique === undefined ? {} : NAMED[piece.unique];
}

/** The effects of the character with what the pieces in use change of them. */
export function withNamed<E extends GrowthEffects>(effects: E, gear: Gear): E {
	let used = inUse(gear);
	if (used.length === 0) return effects;
	let changed = { ...effects };
	for (let { power } of used) {
		for (let [name, amount] of Object.entries(power.effects ?? {}) as [
			keyof GrowthEffects,
			number,
		][]) {
			let before: number = changed[name];
			Object.assign(changed, { [name]: name === "echo" ? before + amount : before * amount });
		}
	}
	return changed;
}

/** A hit about to land, as the pieces look at it. */
export interface NamedStrike {
	/** What it is made with. */
	harm: Harm;
	/** The weapon it lands with, when one does. */
	weapon?: WeaponItem | null;
	spell?: SpellId;
	damage: DamageType | undefined;
	direction: Vector;
	isCharged?: boolean;
	isFinisher?: boolean;
	isOther?: boolean;
	/** Whether it is part of the first swing or shot since the last spell. */
	isCarved?: boolean;
	/** The foes the same swing has reached, with this one. */
	reached?: number;
}

/** Everything the pieces in use give one hit. */
export interface NamedHit {
	power: number;
	bite: number;
	effects: HitEffects;
	ignoresShield: boolean;
	blasts: NonNullable<NamedEdge["blast"]>[];
	/** The share that leaps to the closest foe. */
	leaps: number;
	/** Seconds the foe loses sight of the character. */
	blind: number;
	/** What falls on everyone around the foe. */
	rain: NonNullable<NamedEdge["rain"]> | null;
	stamina: number;
	mana: number;
}

/** What a hit is worth without any piece. */
function plainHit(): NamedHit {
	return {
		power: 1,
		bite: 0,
		effects: {},
		ignoresShield: false,
		blasts: [],
		leaps: 0,
		blind: 0,
		rain: null,
		stamina: 0,
		mana: 0,
	};
}

/** What a piece goes with when its data does not say. */
function scopeOf(piece: Equipment): Scope {
	if (isForSpells(piece)) return "spells";
	return piece.type === "weapon" ? "own" : "all";
}

/** Whether something was made with what a piece goes with. */
function isWith(
	{ harm, weapon }: Pick<NamedStrike, "harm" | "weapon">,
	piece: Equipment,
	scope = scopeOf(piece),
): boolean {
	let isWeapon = harm === "melee" || harm === "bow";
	switch (scope) {
		case "own":
			return isWeapon && weapon?.id === piece.id;
		case "weapons":
			return isWeapon;
		case "spells":
			return harm === "spell";
		case "allies":
			return harm === "ally";
		case "all":
			return isWeapon || harm === "spell";
	}
}

/** Whether something is true of a hit now. */
function meets(game: Game, foe: Foe, strike: NamedStrike, condition: Condition): boolean {
	let { hero } = game;
	switch (condition) {
		case "charged":
			return strike.isCharged === true;
		case "finisher":
			return strike.isFinisher === true;
		case "alternates":
			return strike.isOther === true;
		case "behind":
			return isBehind(foe, strike.direction);
		case "rolled":
			return hasRolled(game);
		case "evaded":
			return hero.evaded !== null && hero.evaded <= EVADED;
		case "hurt":
			return hero.wounds > 0;
		case "unhurt":
			return hero.wounds === 0;
		case "unaware":
			return !isAwake(foe);
		case "open":
			return foe.action.kind === "stagger";
		case "attacking":
			return foe.action.kind === "windup" || foe.action.kind === "charge";
		case "burning":
			return foe.burning > 0;
		case "stronger":
			return isStronger(foe);
		case "untouched":
			return !STRUCK.has(foe);
		case "weak":
			return verdictOf(foe, strike.damage, game.floor) === "weak";
		case "fooled":
			return !isAwake(foe) || isLost(foe);
		case "joined":
			return STRUCK.get(foe) === (strike.harm === "spell" ? "weapon" : "spell");
		case "carved":
			return strike.isCarved === true;
		case "failing":
			return foe.life <= fullLifeOf(foe) * FAILING;
		case "basic":
			return strike.spell !== undefined && SPELLBOOK[strike.spell].rank === "basic";
	}
}

/** What the pieces in use add to a hit about to land on a foe. */
export function namedHit(game: Game, foe: Foe, strike: NamedStrike): NamedHit {
	let sum = plainHit();
	let { hits } = game.hero.combo;
	for (let { piece, power } of inUse(game.progress.gear)) {
		for (let edge of power.edges ?? []) {
			if (!isWith(strike, piece, edge.scope)) continue;
			if (edge.damage !== undefined && !edge.damage.some((one) => one === strike.damage)) continue;
			if (edge.every !== undefined && (hits === 0 || hits % edge.every !== 0)) continue;
			if (edge.when?.some((one) => !meets(game, foe, strike, one)) === true) continue;
			let distance = Math.hypot(foe.x - game.hero.x, foe.y - game.hero.y);
			addEdge(sum, edge, { hits, others: (strike.reached ?? 1) - 1, distance });
		}
	}
	return sum;
}

/** What multiplies a hit that grows with a count, or one for a piece that does not count it. */
function grownBy(growth: { each: number; most: number } | undefined, count: number): number {
	return growth === undefined ? 1 : 1 + growth.each * Math.min(growth.most, count);
}

/** Adds what a piece gives to a hit to what the others do. */
function addEdge(
	sum: NamedHit,
	edge: NamedEdge,
	{ distance, hits, others }: { distance: number; hits: number; others: number },
): void {
	let { bite = 0, blast, blind = 0, leaps = 0, mana = 0, power = 1, stamina = 0 } = edge;
	sum.power *= power * grownBy(edge.rising, hits) * grownBy(edge.gathering, others);
	if (edge.distant !== undefined) {
		sum.power *= grownBy(edge.distant, Math.floor(distance / edge.distant.every));
	}
	sum.rain = edge.rain ?? sum.rain;
	sum.bite += bite;
	sum.leaps += leaps;
	sum.blind = Math.max(sum.blind, blind);
	sum.mana += mana;
	sum.stamina += stamina;
	sum.ignoresShield ||= edge.ignoresShield === true;
	if (edge.effects !== undefined) sum.effects = joinEffects(sum.effects, edge.effects);
	if (blast !== undefined) sum.blasts.push(blast);
}

/** Seconds after rolling through an attack during which a hit still answers it. */
const EVADED = 1.5;

/** The share of its life at which a foe is failing. */
const FAILING = 0.5;

/** The foes a hit has already got to, with what the last one was made with. */
const STRUCK = new WeakMap<Foe, "other" | "spell" | "weapon">();

/** Notes that a hit got past the shield of a foe, so the next one is no longer the first. */
export function noteHit(foe: Foe, harm: Harm): void {
	let isWeapon = harm === "melee" || harm === "bow";
	let other = harm === "spell" ? ("spell" as const) : ("other" as const);
	STRUCK.set(foe, isWeapon ? "weapon" : other);
}

/** Has a foe lose sight of the character for some seconds. */
function blindFoe(foe: Foe, seconds: number): void {
	let mind = mindOf(foe);
	mind.lost = Math.max(mind.lost, seconds);
}

/** Whether a foe is too great to be blinded, frozen or pushed by a piece. */
function isGreat({ rival, species }: Foe): boolean {
	return isBoss(species) || isLone(species) || rival !== undefined;
}

/**
 * Does what a hit that got through has left to do: what it gives back, and who else it reaches. What reaches
 * others takes no power from the pieces again.
 * @returns the foe a share of the hit leaps to, or null.
 */
export function followHit(
	game: Game,
	foe: Foe,
	{ blasts, blind, leaps, mana, rain, stamina }: NamedHit,
	{ about = {}, damage, power }: NamedBlow,
): Foe | null {
	breathe(game, stamina);
	game.magic.restore(mana);
	if (blind > 0 && !isGreat(foe)) blindFoe(foe, blind);
	if (rain !== null) wet(game, foe, rain);
	for (let blast of blasts) {
		let share = { damage: blast.damage ?? damage, power: power * blast.share };
		explode(game, foe, share, about);
	}
	return leaps > 0 ? closestTo(game, foe) : null;
}

/** Slows a foe and everyone around it. */
function wet({ room }: Game, from: Foe, { radius, slow: seconds }: NonNullable<NamedEdge["rain"]>) {
	for (let foe of room.foes) {
		if (isBeaten(foe) || Math.hypot(foe.x - from.x, foe.y - from.y) > radius) continue;
		slow(foe, seconds);
	}
}

/** A hit that got through, as what follows from it needs it. */
interface NamedBlow {
	damage: DamageType | undefined;
	power: number;
	/** The numbers of the cast or the swing it came from. */
	about?: { cast?: number | undefined; swing?: number | undefined };
}

/** How far a spell leaps from the foe it hit, in pixels. */
const LEAP = 80;

/** The closest foe to one that a leap can reach, or null. */
function closestTo({ room }: Game, from: Foe): Foe | null {
	let distanceTo = (foe: Vector) => Math.hypot(foe.x - from.x, foe.y - from.y);
	let near = room.foes.filter((foe) => {
		return foe !== from && !isBeaten(foe) && foe.mind?.hidden !== true && distanceTo(foe) <= LEAP;
	});
	return near.sort((one, other) => distanceTo(one) - distanceTo(other))[0] ?? null;
}

/** Reaches the foes around a point with what a piece does to them. */
function reachAround(
	game: Game,
	at: Vector,
	{ isForAll = false, isForAwake = false, radius, ...does }: Around,
): void {
	let { blind = 0, push = 0, stun: seconds = 0 } = does;
	for (let foe of game.room.foes) {
		if (isBeaten(foe) || Math.hypot(foe.x - at.x, foe.y - at.y) > radius) continue;
		if (isForAwake && !isAwake(foe)) continue;
		if (isForAll) {
			stun(foe, seconds);
			continue;
		}
		if (isGreat(foe)) continue;
		if (blind > 0) blindFoe(foe, blind);
		if (isSteady(foe) || !isAwake(foe) || push + seconds === 0) continue;
		if (push > 0) shove(foe, directionTo(at, foe), push * PUSH);
		if (seconds > 0) stun(foe, seconds);
		steadyAfter(foe, Math.max(seconds, push > 0 ? SHOVED : 0));
	}
}

/** Seconds a push leaves a foe out of what it was doing. */
const SHOVED = 0.2;

/** What a moment was like, for the pieces that ask about it. */
interface Happening {
	/** Where it happened; around the character when missing. */
	at?: Vector;
	/** The foe it happened to. */
	foe?: Foe;
	/** What a kill was made with. An ally or what ailed the foe count as the spell behind them. */
	harm?: Harm;
	weapon?: WeaponItem | null | undefined;
	/** The power of the hit that did it. */
	power?: number;
}

/** Tells the pieces in use that something happened, and does what they answer. */
export function happen(game: Game, moment: Moment, about: Happening = {}): void {
	for (let { piece, power } of inUse(game.progress.gear)) {
		let answer = power.on?.[moment];
		if (answer === undefined) continue;
		if (moment === "kill") {
			let { harm = "returned", weapon = null } = about;
			let isBySpell = harm === "fire" || harm === "ally";
			if (!isWith({ harm: isBySpell ? "spell" : harm, weapon }, piece)) continue;
		}
		give(game, answer, about);
	}
}

/** Does what a piece answers to a moment. */
function give(game: Game, answer: Answer, { at, foe, power = 0 }: Happening): void {
	let { hero } = game;
	let {
		around,
		burst,
		feeds = 0,
		heals = false,
		mana = 0,
		mends = 0,
		safe = 0,
		stamina = 0,
	} = answer;
	breathe(game, stamina);
	game.magic.restore(mana);
	hero.safe = Math.max(hero.safe, safe);
	if (heals && mend(game, 1) > 0) game.emit("drank", hero);
	for (let ally of game.allies) {
		if (ally.mate === null) ally.life = Math.min(1, ally.life + feeds);
	}
	if (mends > 0) mendGear(game.progress.gear, mends);
	if (around !== undefined) reachAround(game, at ?? hero, around);
	if (burst !== undefined && foe !== undefined && power > 0) {
		explode(game, foe, { damage: burst.damage, power: power * burst.share });
	}
}

/** Gives back some condition to every piece in use that wears down. */
function mendGear(gear: Gear, condition: number): void {
	for (let slot of SLOTS) {
		let piece = gear[slot];
		if (piece === null || !isDurable(piece)) continue;
		piece.condition = Math.min(1, piece.condition + condition);
	}
}

/** Whether a hit the armor stops leaves the character on their feet. */
export function isFirmFooted({ progress }: Game): boolean {
	return inUse(progress.gear).some(({ power }) => power.isSteady === true);
}

/** Has a piece stop a wound, when there is one ready for it, and answers whether it did. */
export function isGuarded({ hero, progress }: Game): boolean {
	let guard = inUse(progress.gear).find(({ power }) => power.guards !== undefined);
	if (guard === undefined || (hero.unguarded ?? 0) > 0) return false;
	hero.unguarded = guard.power.guards!;
	return true;
}

/** What ails the character from a hit or a place, with the seconds the pieces in use leave of it. */
export function eased({ progress }: Game, effects: HitEffects): HitEffects {
	let share = inUse(progress.gear).reduce((left, { power }) => left * (power.ailing ?? 1), 1);
	if (share === 1) return effects;
	let { burn = 0, poison = 0, slow = 0 } = effects;
	return { ...effects, burn: burn * share, poison: poison * share, slow: slow * share };
}

/** Freezes a foe that has just seen the character, with a piece whose sight does it. */
export function stareAt(game: Game, foe: Foe): void {
	let seconds = Math.max(0, ...inUse(game.progress.gear).map(({ power }) => power.stares ?? 0));
	if (seconds > 0 && !isGreat(foe)) stun(foe, seconds);
}

/** Counts a spell cast, which marks the weapon for its next hit, and gives its mana back when it is the one that costs none. */
export function countCast(
	game: Game,
	{ isWoven = false, spell }: { isWoven?: boolean | undefined; spell: SpellId },
): void {
	let { hero, magic, progress } = game;
	hero.carved = true;
	let every = inUse(progress.gear).find(({ power }) => power.freeCast !== undefined)?.power
		.freeCast;
	if (every === undefined) return;
	hero.casts = (hero.casts ?? 0) + 1;
	let known = knownSpell(progress.magic, spell);
	if (known === null || hero.casts % every !== 0) return;
	let saved = isWoven ? (weaveOf(progress)?.mana ?? 1) : 1;
	magic.restore(statsAt(spell, known.level).mana * saved);
}

/** Notes the swing a hit came from, and answers whether it follows one from the other hand. */
export function alternates({ hero }: Game, hand: Hand, swing: number | undefined): boolean {
	if (swing === undefined) return false;
	let before = hero.strikes;
	if (before?.swing === swing) return before.isOther;
	let isOther = before !== undefined && hero.combo.hits > 1 && before.hand !== hand;
	hero.strikes = { hand, swing, isOther };
	return isOther;
}

/** Whether a hit of a weapon is part of the first swing or shot since the last spell, whoever it reaches. */
export function isCarved({ hero }: Game, swing: number | undefined): boolean {
	if (hero.carved === true) {
		hero.carved = swing ?? false;
		return true;
	}
	return swing !== undefined && hero.carved === swing;
}
