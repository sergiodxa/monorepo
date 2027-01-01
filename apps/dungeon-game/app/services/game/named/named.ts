/**
 * Runs what the pieces with a name do. The fight asks here at each of its moments, and what is in use answers
 * from the data of each piece, so a new one is an entry of that table and nothing else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "../allies/state";
import type { DamageType, MagicDamageType } from "../damage";
import type { Game } from "../engine";
import type { GrowthEffects } from "../growth/effects";
import type { Harm } from "../growth/types";
import type { SpellId } from "../magic/spells";
import type { Equipment, Foe, Gear, Hand, Vector, WeaponItem } from "../types";
import type { HitEffects } from "../weapons/effects";

import { callHelper } from "../allies/company";
import { canRise } from "../allies/forms";
import { PUSH, UNIQUE } from "../balance";
import { mend } from "../casting";
import { directionTo, FACINGS } from "../combat";
import { isAnimal } from "../favors";
import { TILE } from "../floor";
import { isBoss } from "../foes/bosses";
import { isLone } from "../foes/guardian";
import { mindOf } from "../foes/mind";
import { fullLifeOf, isAwake, isBeaten, isLost, isStronger } from "../foes/state";
import { isSteady, steadyAfter } from "../foes/traits";
import { joinEffects, usableIn } from "../gear";
import { isDurable, isForSpells } from "../items";
import { groundOf } from "../kings/placing";
import { isEnchanted } from "../magic/boons";
import { SPELLBOOK } from "../magic/spells";
import { isBlocked } from "../movement";
import { breathe, explode } from "../strikes";
import { hasRolled, isBehind } from "../trophies";
import { SLOTS } from "../types";
import { verdictOf } from "../weaknesses";
import { isSoaked, push as shove, slow, stun } from "../weapons/effects";
import { powerWith as mightWith } from "../weapons/hands";
import { SAFE_GROUND } from "../world/groups";
import { isLitRoom } from "../world/lit";

import type {
	Answer,
	Around,
	Condition,
	FallenAs,
	Moment,
	NamedEdge,
	Resistance,
	Scope,
} from "./powers";
import type { Leaves } from "./workings";

import { closeWound, COUNTER_TIME, featsOf, isSecondArrow } from "./feats";
import { petrifyAhead } from "./mythic-shields";
import { noteCast } from "./purse";
import { mark } from "./ravens";
import { withstood } from "./resists";
import { fling } from "./thrown";
import { inUse, powerWith } from "./using";
import { bind, leaveWorking } from "./workings";

/** The effects of the character with what the pieces in use change of them, some only while they have no wound. */
export function withNamed<E extends GrowthEffects>(
	effects: E,
	gear: Gear,
	{ near = 0, wounds = 0 } = {},
): E {
	let used = inUse(gear);
	if (used.length === 0) return effects;
	let changed = { ...effects };
	for (let { power } of used) {
		let unhurt = wounds === 0 ? Object.entries(power.unhurt ?? {}) : [];
		for (let [name, amount] of [...Object.entries(power.effects ?? {}), ...unhurt] as [
			keyof GrowthEffects,
			number,
		][]) {
			let before: number = changed[name];
			Object.assign(changed, { [name]: name === "echo" ? before + amount : before * amount });
		}
		let harder = 1 + (power.hurting ?? 0) * wounds;
		changed.power *= harder;
		changed.spellPower *= harder;
		changed.speed *= grownBy(power.swift, near);
		let quicker = grownBy(power.frenzy, near);
		changed.swing *= quicker;
		changed.draw *= quicker;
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
	isHeavy?: boolean;
	isFinisher?: boolean;
	isOther?: boolean;
	/** Whether it is part of the first swing or shot since the last spell. */
	isCarved?: boolean;
	/** Whether it is part of the first swing after a well-timed block. */
	isCounter?: boolean;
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
	/** What it does to everyone around the foe. */
	arounds: Around[];
	/** What it leaves on the floor. */
	leaves: Leaves[];
	/** Seconds the foe turns to gold, and those it dances. */
	gilds: number;
	dances: number;
	/** Seconds it freezes, those it is marked and those it cannot leave its place. */
	freezes: number;
	marks: number;
	binds: number;
	/** What a foe thrown against another one does to it. */
	flings: NonNullable<NamedEdge["flings"]> | null;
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
		arounds: [],
		leaves: [],
		gilds: 0,
		dances: 0,
		freezes: 0,
		marks: 0,
		binds: 0,
		flings: null,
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
		case "ailing":
			return foe.poisoned > 0 || foe.burning > 0 || foe.slowed > 0;
		case "soaked":
			return isSoaked(foe);
		case "dark":
			return !isLitRoom(game.room);
		case "countering":
			return strike.isCounter === true;
		case "second":
			return isSecondArrow(game, foe.id);
		case "heavy":
			return strike.isHeavy === true;
		case "enchanted":
			return isEnchanted(hero);
		case "strong":
			return [strike.isHeavy, strike.isCharged, strike.isFinisher].includes(true);
		case "paired":
			return (strike.reached ?? 1) >= 2;
		case "slowed":
			return foe.slowed > 0;
		case "owing":
			return (mindOf(foe).cooldowns.get(OWES) ?? 0) > 0;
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
			if (edge.beat !== undefined && ++featsOf(game.hero).beats % edge.beat !== 0) continue;
			if (edge.insists !== undefined && !isInsistent(foe, edge.insists)) continue;
			if (edge.rests !== undefined && !isRested(game, `${piece.id}/hit`, edge.rests)) continue;
			let distance = Math.hypot(foe.x - game.hero.x, foe.y - game.hero.y);
			addEdge(sum, edge, { hits, others: (strike.reached ?? 1) - 1, distance });
			sum.power *= grownBy(edge.crowd, edge.crowd === undefined ? 0 : crowdOf(game, edge.crowd));
			if (edge.rushing === undefined) continue;
			let { ran } = featsOf(game.hero);
			sum.power *= grownBy(edge.rushing, Math.floor(ran / edge.rushing.every));
		}
	}
	return sum;
}

/** The hits each foe has taken in the way a piece asks for. */
const INSISTED = new WeakMap<Foe, number>();

/** Counts one of those hits on a foe, and answers whether it is one of every few. */
function isInsistent(foe: Foe, every: number): boolean {
	let count = (INSISTED.get(foe) ?? 0) + 1;
	INSISTED.set(foe, count % every);
	return count === every;
}

/** Whether something that needs a rest is ready, which begins its next one. */
function isRested({ hero }: Game, name: string, seconds: number): boolean {
	let { rests } = featsOf(hero);
	if ((rests.get(name) ?? 0) > 0) return false;
	rests.set(name, seconds);
	return true;
}

/** The foes awake around the character. */
function crowdOf({ hero, room }: Game, { radius }: { radius: number }): number {
	let near = room.foes.filter(
		(foe) => !isBeaten(foe) && isAwake(foe) && Math.hypot(foe.x - hero.x, foe.y - hero.y) <= radius,
	);
	return near.length;
}

/** The name a foe remembers what it owes by, among what it has to wait for. */
const OWES = "owes";

/** Notes who has just wounded the character, for a piece that makes them pay for it. */
export function noteWound({ progress, room }: Game, by: number | undefined): void {
	let seconds = powerWith(progress.gear, "avenges");
	let foe = room.foes.find(({ id }) => id === by);
	if (seconds !== null && foe !== undefined) mindOf(foe).cooldowns.set(OWES, seconds);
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
	sum.flings = edge.flings ?? sum.flings;
	sum.gilds = Math.max(sum.gilds, edge.gilds ?? 0);
	sum.dances = Math.max(sum.dances, edge.dances ?? 0);
	sum.freezes = Math.max(sum.freezes, edge.freezes ?? 0);
	sum.marks = Math.max(sum.marks, edge.marks ?? 0);
	sum.binds = Math.max(sum.binds, edge.binds ?? 0);
	if (edge.around !== undefined) sum.arounds.push(edge.around);
	if (edge.leaves !== undefined) sum.leaves.push(edge.leaves);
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
	hit: NamedHit,
	{ about = {}, damage, direction, power }: NamedBlow,
): Foe | null {
	let { arounds, blasts, blind, dances, flings, gilds, leaps, mana, rain, stamina } = hit;
	breathe(game, stamina);
	game.magic.restore(mana);
	if (blind > 0 && !isGreat(foe)) blindFoe(foe, blind);
	if (rain !== null) wet(game, foe, rain);
	for (let around of arounds) reachAround(game, foe, around);
	if (hit.leaves.length > 0) leaveBehind(game, foe, hit.leaves, { about, direction, power });
	if (flings !== null) fling(game, foe, { ...flings, damage, power: power * flings.share });
	if (gilds > 0) hold(game, foe, "gilded", gilds);
	if (dances > 0) hold(game, foe, "dancing", dances);
	if (hit.freezes > 0) hold(game, foe, "frozen", hit.freezes);
	if (hit.marks > 0) mark(foe, hit.marks);
	if (hit.binds > 0) bind(game, foe, hit.binds);
	for (let blast of blasts) {
		let share = { damage: blast.damage ?? damage, power: power * blast.share };
		explode(game, foe, share, about);
	}
	return leaps > 0 ? closestTo(game, foe) : null;
}

/** Leaves on the floor what a hit leaves there, once for each swing. */
function leaveBehind(
	game: Game,
	foe: Foe,
	leaves: ReadonlyArray<Leaves>,
	{ about = {}, direction, power }: Omit<NamedBlow, "damage">,
): void {
	let feats = featsOf(game.hero);
	if (about.swing !== undefined && feats.placed === about.swing) return;
	feats.placed = about.swing ?? null;
	let { hero } = game;
	let toFoe = direction ?? directionTo(hero, foe);
	for (let left of leaves) {
		let from =
			left.isAhead === true ? { at: hero, way: FACINGS[hero.facing] } : { at: foe, way: toFoe };
		leaveWorking(game, left, { ...from, power });
	}
}

/** Has a common foe stand in gold, dance or freeze for some seconds. */
function hold(game: Game, foe: Foe, how: "dancing" | "frozen" | "gilded", seconds: number): void {
	if (isBeaten(foe) || isGreat(foe) || isSteady(foe)) return;
	stun(foe, seconds);
	steadyAfter(foe, seconds);
	mindOf(foe)[how] = seconds;
	game.emit(how, foe);
}

/** The coins a foe that falls in gold leaves; one that came out of the fight leaves none. */
export function payGold(game: Game, foe: Foe): void {
	if (mindOf(foe).gilded > 0) leaveCoins(game, foe, UNIQUE.midas.coins);
}

/** Leaves the coins of a foe, more the deeper it falls; one that came out of the fight has none. */
function leaveCoins(game: Game, foe: Foe, { each, from }: { each: number; from: number }): void {
	if (foe.isSpawned === true || foe.isHorde === true) return;
	let coins = Math.round(from + each * game.floor);
	game.progress.coins += coins;
	game.emit("coins", foe, { coins });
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
	/** The way it came. */
	direction?: Vector;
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
	/** The power of the hit that did it, or of what the character let go. */
	power?: number;
	/** The way it went. */
	way?: Vector;
	/** How the foe fell. */
	fallen?: Readonly<Record<FallenAs, boolean>>;
	/** The ally that was called. */
	ally?: Ally;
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
		if (answer.when !== undefined && about.fallen?.[answer.when] !== true) continue;
		let { hits } = game.hero.combo;
		if (answer.hits !== undefined && (hits === 0 || hits % answer.hits !== 0)) continue;
		if (answer.rests !== undefined && !isRested(game, piece.id, answer.rests)) continue;
		give(game, answer, { ...about, piece: piece.id });
	}
}

/** Does what a piece answers to a moment. */
function give(
	game: Game,
	answer: Answer,
	{ ally: called, at, foe, piece, power = 0, way }: Happening & { piece: string },
): void {
	let { hero } = game;
	let {
		around,
		burst,
		calls,
		closes,
		coins,
		copies,
		counters = false,
		cubs,
		eases = 0,
		escapes = 0,
		feeds = 0,
		heals = false,
		isBehind = false,
		leaves,
		mana = 0,
		mends = 0,
		petrifies,
		raises,
		safe = 0,
		shows,
		stamina = 0,
		veils = false,
	} = answer;
	if (veils) game.emit("veiled", hero);
	if (shows !== undefined) game.emit(shows, hero);
	breathe(game, stamina);
	game.magic.restore(mana);
	hero.safe = Math.max(hero.safe, safe);
	if (heals && mend(game, 1) > 0) game.emit("drank", hero);
	let closed = closes === undefined ? "none" : closeWound(game, closes, { foe, piece });
	if (closed !== "none") game.emit(closed === "whole" ? "drank" : "soothed", hero);
	let feats = featsOf(hero);
	feats.eased = Math.max(feats.eased, eases);
	if (counters) feats.countering = { left: COUNTER_TIME };
	for (let ally of game.allies) {
		if (ally.mate === null) ally.life = Math.min(1, ally.life + feeds);
	}
	if (mends > 0) mendGear(game.progress.gear, mends);
	let where = at ?? foe ?? hero;
	if (around !== undefined) reachAround(game, where, around);
	if (leaves !== undefined) {
		let own = power > 0 ? power : mightWith(game, "right", 1);
		leaveWorking(game, leaves, { at: where, power: own, way: way ?? FACINGS[hero.facing] });
	}
	if (petrifies !== undefined) petrifyAhead(game, petrifies);
	if (copies !== undefined) feats.copies = { left: copies.count, time: copies.lasts };
	if (calls !== undefined) callHelper(game, calls, isBehind ? { x: hero.x, y: hero.y } : undefined);
	if (cubs !== undefined && called !== undefined && isAnimal(called)) {
		callHelper(game, { ...cubs, kind: called.kind, isCub: true });
	}
	if (raises !== undefined && foe !== undefined) raise(game, foe, raises);
	if (escapes > 0) escape(game, escapes);
	if (coins !== undefined && foe !== undefined && ++feats.unpaid % coins.every === 0) {
		leaveCoins(game, foe, coins);
	}
	if (burst !== undefined && foe !== undefined && power > 0) {
		explode(game, foe, { damage: burst.damage, power: power * burst.share });
	}
}

/** Has a foe that fell get up as an ally, one of every few of those that can. */
function raise(
	game: Game,
	{ species, x, y }: Foe,
	{ every, ...how }: NonNullable<Answer["raises"]>,
): void {
	if (!canRise(species) || ++featsOf(game.hero).unraised % every !== 0) return;
	callHelper(game, { ...how, kind: "raised", species }, { x, y });
}

/** Takes the character to the free place of the room farthest from the foes and from where they stood. */
function escape(game: Game, seconds: number): void {
	let { hero, room } = game;
	let awake = room.foes.filter((foe) => !isBeaten(foe));
	let farOf = (at: Vector) => {
		let near = awake.map((foe) => Math.hypot(foe.x - at.x, foe.y - at.y));
		return Math.min(FAR, ...near) + Math.hypot(hero.x - at.x, hero.y - at.y);
	};
	let spots = groundOf(room).flatMap((row, y) =>
		Array.from(row).flatMap((tile, x) => {
			let spot = { x: (x + 0.5) * TILE, y: (y + 0.75) * TILE };
			return SAFE_GROUND.includes(tile) && !isBlocked(game, spot) ? [spot] : [];
		}),
	);
	let [best] = spots.sort((one, other) => farOf(other) - farOf(one));
	hero.safe = Math.max(hero.safe, seconds);
	if (best === undefined) return;
	let from = { x: hero.x, y: hero.y };
	Object.assign(hero, best);
	game.emit("escaped", hero, { to: from });
}

/** The distance to the closest foe past which any place is as good as another, in pixels. */
const FAR = 90;

/** Slows whoever is near the character, with a set whose cold does it. */
export function chillAround({ hero, progress, room }: Game): void {
	let cold = powerWith(progress.gear, "chills");
	if (cold === null) return;
	for (let foe of room.foes) {
		if (isBeaten(foe) || !isAwake(foe)) continue;
		if (Math.hypot(foe.x - hero.x, foe.y - hero.y) <= cold.radius) slow(foe, cold.slow);
	}
}

/** Gives back some condition to every piece in use that wears down; a broken one needs a smith. */
function mendGear(gear: Gear, condition: number): void {
	for (let slot of SLOTS) {
		let piece = usableIn(gear, slot);
		if (piece === null || !isDurable(piece)) continue;
		piece.condition = Math.min(1, piece.condition + condition);
	}
}

/** Whether a hit the armor stops leaves the character on their feet. */
export function isFirmFooted({ progress }: Game): boolean {
	return inUse(progress.gear).some(({ power }) => power.isSteady === true);
}

/** Has a piece stop a wound, when there is one ready for it, and answers whether it did. */
export function isGuarded(game: Game): boolean {
	let { hero, progress } = game;
	let guard = guardReady(game);
	if (guard === null) return false;
	hero.unguarded = guard;
	if (powerWith(progress.gear, "stands") !== null) game.emit("guarding", hero);
	happen(game, "guarded");
	return true;
}

/** The seconds a piece will need to stop another wound once it stops the next one, or null while none is ready. */
export function guardReady({ hero, progress }: Game): number | null {
	let isWaiting = powerWith(progress.gear, "stands") !== null && featsOf(hero).warded <= 0;
	if ((hero.unguarded ?? 0) > 0 || isWaiting) return null;
	return powerWith(progress.gear, "guards");
}

/** Tells that a piece resisted a blow the character has blocked, and gives what it gives for it. */
export function resisted(game: Game, { element, gives }: Resistance): void {
	game.emit("withstood", game.hero, { damage: element });
	if (gives?.mana !== undefined) game.magic.restore(gives.mana);
	if (gives?.mends !== undefined) mendGear(game.progress.gear, gives.mends);
}

/**
 * What ails the character from a hit or a place, with the seconds the pieces in use leave of it. Cold and water tell
 * their `element`, since others slow and drag too.
 */
export function eased(
	game: Game,
	brought: HitEffects,
	element: MagicDamageType | null = null,
): HitEffects {
	let effects = withstood(game, brought, element);
	let share = inUse(game.progress.gear).reduce((left, { power }) => left * (power.ailing ?? 1), 1);
	if (share === 1) return effects;
	let { burn = 0, poison = 0, slow = 0 } = effects;
	return { ...effects, burn: burn * share, poison: poison * share, slow: slow * share };
}

/** Freezes a foe that has just seen the character, with a piece whose sight does it. */
export function stareAt(game: Game, foe: Foe): void {
	let seconds = Math.max(0, ...inUse(game.progress.gear).map(({ power }) => power.stares ?? 0));
	if (seconds > 0 && !isGreat(foe)) stun(foe, seconds);
}

/** Counts a spell cast, which marks the weapon for its next hit and may make the ones after it free. */
export function countCast(game: Game, { spell }: { spell: SpellId }): void {
	game.hero.carved = true;
	noteCast(game, spell);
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

export { powerOfPiece } from "./using";
