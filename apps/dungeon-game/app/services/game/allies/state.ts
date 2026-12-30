/**
 * What an ally is, and what the rest of the game asks about one: how strong it is now, whether it can be
 * hit and whom a foe goes for. Its strength is always read from the character's magic as it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bond, Mate } from "../companions/mate";
import type { Game } from "../engine";
import type { GuildmateId } from "../guildmates/cast";
import type { SpellEffect } from "../magic/spells";
import type { Traveler } from "../requests/tales";
import type { Facing, Foe, FoeSpecies, Hero, PersonId, Vector } from "../types";

import { floorOfCompanions, mightOfCompanions } from "../companions/strength";
import { isBoss } from "../foes/bosses";
import { mightAt } from "../foes/depth";
import { weaveOf } from "../gods";
import { alliesOf, mightOf } from "../magic/objects";
import { effectsAt, lastLevelOf, SPELLBOOK, statsAt } from "../magic/spells";
import { isVeiled } from "../veil";

import type { AllyData } from "./ally";
import type { AllyKind } from "./kinds/index";

import { ALLY_EFFECTS, BOSS_HEEDS, GROWS, KEEPS_AT, LASTS } from "./balance";
import { numbersOf } from "./forms";
import { ALLIES } from "./kinds/index";

/** What an ally is doing, for how long, and where a strike goes. */
export type AllyAction =
	| { kind: "rise"; time: number }
	| { kind: "free"; time: number }
	| { kind: "windup"; time: number; aim: Vector; isAgain?: boolean }
	| { kind: "strike"; time: number; aim: Vector; isAgain?: boolean; struck: Set<Foe> }
	| { kind: "rest"; time: number }
	| { kind: "stagger"; time: number; push: Vector }
	/** An ally that looks after the character, beside them. */
	| { kind: "tend"; time: number }
	/** A companion rolling out of the way, when nothing reaches them. */
	| { kind: "roll"; time: number; way: Vector }
	/** A companion who cannot go on, for as long as they hold out. */
	| { kind: "kneel"; time: number }
	/** Somebody being taken to a floor, down with a foe close by. */
	| { kind: "crouch"; time: number };

/** Where the character sent an ally: at a foe until it falls, or to a spot for a while. */
export interface AllyOrder {
	foe: Foe | null;
	spot: Vector;
	/** Seconds it has been with nobody to fight, there or without getting closer to the spot. */
	idle: number;
}

/** A place that glows where an ally of fire has just walked. */
export interface Ember extends Vector {
	/** Seconds since it was left. */
	time: number;
}

/** Whoever fights beside the character, called or hired. Their place is where their feet are. */
interface Beside extends Vector {
	/** The species it was, for a foe that rose again, and null for any other. */
	species: FoeSpecies | null;
	/** How many attacks it has made. */
	turn: number;
	/** The level of its spell, which goes up with it. */
	level: number;
	/** What is left of its life, from 1 to 0. */
	life: number;
	/** Seconds left before it is gone; infinite for one that stays until it falls. */
	left: number;
	/** What it came by itself as, for one that no spell called. */
	helps?: AllyKind;
	/** Whether it is the cub of an animal a spell called. */
	isCub?: boolean;
	/** Whether it still has a shield that stops the next blow whole. */
	isShielded?: boolean;
	/** Whether the favor of Hecate was in the spell that called it. */
	isWoven: boolean;
	facing: Facing;
	action: AllyAction;
	/** Pixels walked, for its steps. */
	walked: number;
	/** Seconds left out of harm after a hit, since the last hit, and until it can stun again. */
	safe: number;
	sinceHit: number;
	stuns: number;
	/** Seconds until it can stand in the way of another blow meant for the character. */
	covers: number;
	/** Seconds it has gone after the character without getting closer. */
	stuck: number;
	/** The foe it fights. */
	target: Foe | null;
	/** Where the character sent it, or null while it chooses by itself. */
	order: AllyOrder | null;
	/** Seconds since the last order, for its answer to show. */
	sinceSent: number;
	/** The foes it has already hit, each of which practised its spell once. */
	readonly met: WeakSet<Foe>;
	/** The foes of this room its hits have given the effects of the character's gear to, by id. */
	readonly given: Set<number>;
	/** The embers it has left in this room, from the oldest, or the last rune it wrote on its floor. */
	/** The mana its hits have given the character since it was called. */
	fed: number;
	embers: Ember[];
	/** The foes it has gone for since its last signal, each once. */
	leapt: Foe[];
}

/** Somebody a spell called to fight beside the character. */
export interface Ally extends Beside {
	kind: AllyKind;
	mate: null;
	/** What it fights as, and the one it fights as now, which for a double follows the weapon the character holds. */
	readonly forms: readonly AllyData[];
	form: AllyData;
	/** Whether it has already looked after the character since it was called. */
	hasRescued: boolean;
}

/** What a companion fights as: the numbers of an ally, with no spell behind them. */
export interface CompanionForm extends Omit<AllyData, "spell"> {
	spell?: undefined;
}

/** What somebody hired fights as, with the move that opens a foe. */
export interface FighterForm extends CompanionForm {
	/** The seconds of the longer signal of their signature move, and the pixels it reaches all around, if it does. */
	signature: { windup: number; around: number | null };
	/** The hits they land in a row before a whole rest, and the seconds between two of them. */
	chain?: { hits: number; rest: number };
}

/** Somebody hired at the Guild, who fights beside the character for a trip. */
export interface Companion extends Beside {
	kind: "companion";
	mate: Mate;
	form: FighterForm;
}

/** Whoever can be walked somewhere: a neighbor on the way to a floor, or an adventurer hurt below on the way home. */
export type Walker = Traveler | GuildmateId;

/** What somebody who walks beside the character without fighting has. */
export interface EscortedBond extends Bond {
	who: Walker;
	/** Seconds left before they go, once they are where they wanted; null on the way there. */
	parting: number | null;
	/** Whether they already said something of the dark on this trip. */
	isDarkTold: boolean;
}

/** Somebody being taken somewhere, who follows and never fights. */
export interface Escorted extends Beside {
	kind: "escorted";
	mate: EscortedBond;
	form: CompanionForm;
}

/** Whoever goes with the character, and what foes can go for besides them. */
export type Teammate = Ally | Companion | Escorted;

/** Something one of them shot, on its way: a dart of the mage or an arrow. */
export interface Dart extends Vector {
	owner: Teammate;
	velocity: Vector;
	/** The distance it can still fly. */
	left: number;
	target: Foe | null;
	/** The foes it has gone through, and how many more it can. */
	readonly passed: Set<Foe>;
	through: number;
	/** Whether it is the signature move of a companion, which leaves whoever it reaches open. */
	isOpener?: boolean;
}

/** Whoever a foe can go for; another foe, only for a confused one. */
export type Quarry = Hero | Teammate | Foe;

/** Somebody at a point with nothing done yet, whoever they are. */
export function standAt({ x, y }: Vector): Omit<Beside, "species"> {
	return {
		turn: 0,
		left: Infinity,
		x,
		y,
		level: 1,
		life: 1,
		isWoven: false,
		facing: "down",
		action: { kind: "free", time: 0 },
		walked: 0,
		safe: 0,
		sinceHit: Infinity,
		stuns: 0,
		covers: 0,
		stuck: 0,
		target: null,
		order: null,
		sinceSent: Infinity,
		met: new WeakSet(),
		given: new Set(),
		embers: [],
		leapt: [],
		fed: 0,
	};
}

/** An ally as it is called: still rising, whole, with nobody to fight yet. */
export function createAlly(
	kind: AllyKind,
	at: Vector,
	{
		hasRescued = false,
		isWoven = false,
		level = 1,
		life = 1,
		species = null,
	}: Partial<Pick<Ally, "hasRescued" | "isWoven" | "level" | "life" | "species">> = {},
): Ally {
	let forms = numbersOf(kind, species);
	return {
		...standAt(at),
		kind,
		mate: null,
		species,
		forms,
		form: forms[0]!,
		level,
		life,
		isWoven,
		hasRescued,
		action: { kind: "rise", time: 0 },
	};
}

/** Who an event is about: the ally by its kind, or the companion by who they are. */
export function eventOf(ally: Teammate): { ally: AllyKind } | { who: PersonId } {
	return ally.mate === null ? { ally: ally.kind } : { who: ally.mate.who };
}

/** Whether an ally has an effect of its spell already; nobody else has any. */
export function hasEffect(
	{ kind, level }: Pick<Teammate, "kind" | "level">,
	effect: SpellEffect,
): boolean {
	return (
		kind !== "companion" && kind !== "escorted" && effectsAt(ALLIES[kind].spell, level).has(effect)
	);
}

/** The power of an ally's hit now, by its spell, the character's magic and what they hold. */
export function powerOfAlly(game: Game, ally: Teammate): number {
	if (ally.mate !== null) return mightOfCompanions(game.progress);
	let { magicStats, progress } = game;
	let { isWoven, kind, level } = ally;
	let woven = isWoven ? (weaveOf(progress)?.power ?? 1) : 1;
	return (
		statsAt(ALLIES[kind].spell, level).power *
		mightOf(magicStats, ALLIES[kind].spell) ** GROWS *
		alliesOf(magicStats, ALLIES[kind].spell).power *
		auraPower(game, ally) *
		woven
	);
}

/** The allies whose aura reaches another one of their branch; none reaches a companion. */
export function auraOn({ allies }: Pick<Game, "allies">, ally: Teammate): Teammate[] {
	if (ally.mate !== null) return [];
	let { element } = SPELLBOOK[ALLIES[ally.kind].spell];
	return allies.filter((one) => {
		let { aura, spell } = one.form;
		if (spell === undefined || aura === undefined || one === ally || one.action.kind === "rise")
			return false;
		let far = Math.hypot(one.x - ally.x, one.y - ally.y);
		return SPELLBOOK[spell].element === element && far <= aura.radius;
	});
}

/** What the auras around an ally multiply its hits by. */
function auraPower(game: Pick<Game, "allies">, ally: Ally): number {
	return auraOn(game, ally).reduce((all, { form }) => all * (form.aura?.power ?? 1), 1);
}

/** What the character's magic, or their weapon, and the practice of a spell multiply the life of its ally by; 1 untrained. */
function trainedLife(power: number, level: number): number {
	let { magic, practice } = LASTS;
	let doubled = Math.log2(Math.max(1, power));
	let practised = Math.log1p((level - 1) / practice.pace);
	return (1 + magic.share * doubled ** magic.bend) * (1 + practice.gain * practised);
}

/** The power of the hits that would end an ally a spell called with all of its life. */
function wholeOfCalled(
	magicStats: Game["magicStats"],
	ally: Pick<Teammate, "kind" | "level">,
	{ life, spell }: { life: AllyData["life"]; spell: AllyData["spell"] },
): number {
	let share = Math.min(1, (ally.level - 1) / (lastLevelOf(spell) - 1));
	let grown = life.from + (life.to - life.from) * share;
	let endures = hasEffect(ally, "endure") ? ALLY_EFFECTS.endure : 1;
	return (
		grown *
		endures *
		trainedLife(mightOf(magicStats, spell), ally.level) *
		alliesOf(magicStats, spell).life
	);
}

/**
 * The power of the hits that would end somebody with all of their life. Whoever is being taken to a floor
 * stands the same few blows on any.
 */
export function wholeOfAlly(
	{ floor, magicStats, progress }: Pick<Game, "floor" | "magicStats" | "progress">,
	ally: Pick<Teammate, "form" | "kind" | "level">,
): number {
	let { life, spell } = ally.form;
	if (spell !== undefined) return wholeOfCalled(magicStats, ally, { life, spell });
	return (
		life.from * mightAt(ally.kind === "escorted" ? Math.max(1, floor) : floorOfCompanions(progress))
	);
}

/** Whether an ally is out of sight: one that stalks is, except from its signal until just after its blow. */
export function isInHiding({ action, form }: Pick<Teammate, "action" | "form">): boolean {
	let { stalks } = form;
	if (stalks === undefined || action.kind === "rise") return false;
	return action.kind === "free" || (action.kind === "rest" && action.time > stalks.veils);
}

/** Whether foes know about an ally, and can notice it or go for it. */
export function isNoticed({ form }: Pick<Teammate, "form">): boolean {
	return form.stalks === undefined;
}

/** Whether an ally is out of reach, under the floor on its way to a foe. */
export function isAway({ action, form }: Pick<Teammate, "action" | "form">): boolean {
	return form.dives !== undefined && action.kind === "strike";
}

/** Whether an ally is up in the air, out of reach: one that flies, until it comes down to strike. */
export function isAloft({ action, form }: Pick<Teammate, "action" | "form">): boolean {
	return form.flies === true && (action.kind === "free" || action.kind === "windup");
}

/** Whether somebody is out of the fight for now: an ally still rising, or a companion on their knees. */
export function isOut({ action }: Pick<Teammate, "action">): boolean {
	return action.kind === "rise" || action.kind === "kneel";
}

/** Whether an attack can land on an ally: it stands in sight and within reach, and the last one was a moment ago. */
export function isOpenToHits(ally: Teammate): boolean {
	if (isOut(ally) || ally.action.kind === "roll" || ally.safe > 0) return false;
	return !isInHiding(ally) && !isAway(ally) && !isAloft(ally);
}

/** How far a foe counts somebody: their distance, shorter for whoever draws it. */
function countedFar(foe: Foe, one: Quarry, isAlly: boolean): number {
	let distance = Math.hypot(one.x - foe.x, one.y - foe.y);
	if (!isAlly) return distance;
	let { draws } = (one as Teammate).form;
	return distance * (isBoss(foe.species) ? 1 + (draws - 1) * BOSS_HEEDS : draws);
}

/**
 * Whom a foe goes for from now on: the nearest, with the ones who draw it counted as nearer. A character
 * nobody sees counts as further than any of their allies.
 */
export function chooseQuarry({ allies, hero }: Game, foe: Foe, now: Quarry): Quarry {
	let best: Quarry = hero;
	let near = countedFar(foe, hero, false) * (now === hero ? KEEPS_AT : 1);
	let least = isVeiled(hero) ? Infinity : near;
	for (let ally of allies) {
		if (isOut(ally) || !isNoticed(ally)) continue;
		let far = countedFar(foe, ally, true) * (now === ally ? KEEPS_AT : 1);
		if (far >= least) continue;
		[best, least] = [ally, far];
	}
	return best;
}

/** Whom a foe is after: another foe while it is confused, the ally it chose while they stand, or the character. */
export function quarryOf({ allies, hero }: Pick<Game, "allies" | "hero">, foe: Foe): Quarry {
	let rival = foe.mind?.confused?.at ?? null;
	if (rival !== null) return rival;
	let chosen = foe.mind?.quarry ?? null;
	return chosen !== null && allies.includes(chosen) ? chosen : hero;
}

/** Whether somebody a foe goes for is an ally. */
export function isAlly(one: Quarry): one is Teammate {
	return "met" in one;
}
