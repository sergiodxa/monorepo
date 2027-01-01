/**
 * What the powers in use remember of the character from one step to the next: the blow a kill made free, the one
 * a block made stronger, how far they have just run. None of it outlives the page, so a save knows nothing of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MagicDamageType } from "../damage";
import type { Game } from "../engine";
import type { SpellId } from "../magic/spells";
import type { Foe, Gear, Hand, Hero, Vector } from "../types";

import { UNIQUE } from "../balance";
import { usableIn } from "../gear";
import { SPELLBOOK } from "../magic/spells";

import type { Flown } from "./retorts";

import { inUse, powerOfPiece, powerWith } from "./using";

/** What the powers in use remember. */
export interface Feats {
	/** Seconds left for a heavy blow that costs nothing. */
	eased: number;
	/** Seconds left for the blow that answers a well-timed block, and the swing it is part of once it began. */
	countering: { left: number; swing?: number } | null;
	/** Seconds left of basic spells that cost nothing. */
	flowing: number;
	/** Pixels of the run that goes on, or of the one the swing in progress came out of. */
	ran: number;
	/** The share of a wound that has already closed. */
	closed: number;
	/** What each piece that closes wounds has counted, by its id, and how many of them each foe gave it. */
	counted: Map<string, number>;
	given: WeakMap<Foe, number>;
	/** The blows the shield has stopped since it went up. */
	stopped: number;
	/** The foe the last arrow reached and the shot it was part of; null once two of them made a pair. */
	arrow: { foe: number; shot: number } | null;
	/** The hits of the allies, for what one in every few of them does. */
	beats: number;
	/** Whether the last roll was the one that cost nothing. */
	isRollFree: boolean;
	/** The last swing that left something on the floor, which it does once however many foes it reaches. */
	placed: number | null;
	/** Seconds left of what the character earned by holding their ground. */
	warded: number;
	/** Seconds until each answer that needs a rest is ready again, by who gives it. */
	rests: Map<string, number>;
	/** The foes that fell without coins since the last that left some. */
	unpaid: number;
	/** The foes that fell since the last that got up again. */
	unraised: number;
	/** The last spells, each different from the ones before it. */
	woven: SpellId[];
	/** Seconds until the next peck of the ravens, and how many there were. */
	ravens: { next: number; pecks: number };
	/** The hits that took an element since the heads of light last rose, each by its power. */
	taken: number[];
	/** The heads of light while they are out: the seconds since they rose, the hit each one answers and where it struck. */
	heads: { time: number; powers: ReadonlyArray<number>; struck: (Vector | null)[] } | null;
	/** The copies of a shield that turn around the character, and the seconds they have left. */
	copies: { left: number; time: number } | null;
	/** The last element the character blocked, for the shield that holds it. */
	element: MagicDamageType | null;
	/** Seconds left to strike with the shield after a block. */
	bash: number;
	/** The force of the blows a shield keeps, in blows of a common foe. */
	stored: number;
	/** Seconds the ring of fire has been up. */
	ringed: number;
	/** The shield while it is out of the arm. */
	flown: Flown | null;
}

/** What the powers remember of the character, which begins empty. */
export function featsOf(hero: Hero): Feats {
	hero.feats ??= {
		eased: 0,
		countering: null,
		flowing: 0,
		ran: 0,
		closed: 0,
		counted: new Map(),
		given: new WeakMap(),
		stopped: 0,
		arrow: null,
		beats: 0,
		isRollFree: false,
		placed: null,
		warded: 0,
		rests: new Map(),
		unpaid: 0,
		unraised: 0,
		woven: [],
		ravens: { next: 0, pecks: 0 },
		taken: [],
		heads: null,
		copies: null,
		element: null,
		bash: 0,
		stored: 0,
		ringed: 0,
		flown: null,
	};
	return hero.feats;
}

/** Whether a shield in use makes copies of itself, which go away with it. */
function makesCopies(gear: Gear): boolean {
	return inUse(gear).some(({ power }) => power.on?.parry?.copies !== undefined);
}

/** Runs out what lasts some seconds. */
export function stepFeats({ hero, progress }: Game, seconds: number): void {
	let feats = featsOf(hero);
	let stands = powerWith(progress.gear, "stands") ?? Infinity;
	feats.warded = Math.max(0, feats.warded - seconds);
	if ((hero.firm ?? 0) >= stands) feats.warded = powerWith(progress.gear, "keeps") ?? seconds;
	if (feats.copies !== null) {
		feats.copies.time -= seconds;
		if (feats.copies.time <= 0 || !makesCopies(progress.gear)) feats.copies = null;
	}
	feats.eased = Math.max(0, feats.eased - seconds);
	feats.flowing = Math.max(0, feats.flowing - seconds);
	for (let [name, left] of feats.rests) feats.rests.set(name, Math.max(0, left - seconds));
	if (feats.countering !== null && (feats.countering.left -= seconds) <= 0) feats.countering = null;
}

/**
 * Answers whether a heavy blow of a hand costs nothing, which spends it: the next one has to be earned with
 * another foe.
 */
export function isBlowFree({ hero, progress }: Game, hand: Hand): boolean {
	let feats = featsOf(hero);
	if (feats.eased <= 0) return false;
	let piece = usableIn(progress.gear, hand) ?? usableIn(progress.gear, "right");
	if (powerOfPiece(piece).on?.kill?.eases === undefined) return false;
	feats.eased = 0;
	return true;
}

/** Notes how far the character has run in a row; standing or walking begins it again. */
export function noteRun({ hero, running }: Game, pixels: number): void {
	let feats = featsOf(hero);
	if (running) feats.ran += pixels;
	else if (hero.action.kind === "free") feats.ran = 0;
}

/** Answers whether a roll costs nothing, for being the second of two in a row, and remembers it. */
export function isRollFree({ hero, progress }: Game): boolean {
	let feats = featsOf(hero);
	let within = powerWith(progress.gear, "doubleRoll");
	let isSecond = within !== null && hero.rolled !== undefined && hero.rolled <= within;
	feats.isRollFree = isSecond && !feats.isRollFree;
	return feats.isRollFree;
}

/** Has the potion just drunk stay on the belt, once on each floor of a trip, and answers whether it did. */
export function isPotionKept(game: Game): boolean {
	let { floor, progress, trip } = game;
	if (powerWith(progress.gear, "keepsPotion") !== true || game.place !== "floor") return false;
	if (trip.wished.includes(floor)) return false;
	game.trip = { ...trip, wished: [...trip.wished, floor] };
	return true;
}

/** Whether a weapon's hit is part of the first swing after a well-timed block, whoever it reaches. */
export function isCounter({ hero }: Game, swing: number | undefined): boolean {
	let { countering } = featsOf(hero);
	if (countering === null) return false;
	if (countering.swing !== undefined) return countering.swing === swing;
	if (swing === undefined) countering.left = 0;
	else countering.swing = swing;
	return true;
}

/** Notes an arrow that reaches a foe, and answers whether it is the second one in a row on it. */
export function isSecondArrow({ hero }: Game, foe: number): boolean {
	let feats = featsOf(hero);
	let shot = hero.shots ?? 0;
	let { arrow } = feats;
	if (arrow !== null && arrow.foe === foe && arrow.shot === shot) return false;
	let isSecond = arrow?.foe === foe;
	feats.arrow = isSecond ? null : { foe, shot };
	return isSecond;
}

/** Whether a spell is one of the great ones, which take a chant. */
export function isGreatSpell(spell: SpellId): boolean {
	return SPELLBOOK[spell].numbers.chant > 0;
}

/**
 * Closes a part of a wound with every few foes a piece brings down, or blocks it makes in time, while the character
 * has one. Each foe counts as many times as the piece says.
 * @returns whether a part closed, and whether it was the last one of the wound.
 */
export function closeWound(
	{ hero }: Game,
	{ each = Infinity, every, share }: { each?: number; every: number; share: number },
	{ foe, piece }: { foe: Foe | undefined; piece: string },
): "none" | "part" | "whole" {
	if (hero.wounds === 0) return "none";
	let feats = featsOf(hero);
	if (each !== Infinity) {
		let given = foe === undefined ? each : (feats.given.get(foe) ?? 0);
		if (foe === undefined || given >= each) return "none";
		feats.given.set(foe, given + 1);
	}
	let counted = (feats.counted.get(piece) ?? 0) + 1;
	feats.counted.set(piece, counted % every);
	if (counted < every) return "none";
	feats.closed += share;
	if (feats.closed < 0.99) return "part";
	feats.closed = 0;
	hero.wounds--;
	return "whole";
}

/** Gives back what the blows the shield stopped are worth, once it is lowered. One broken through gives nothing. */
export function repay(game: Game): void {
	let { hero, progress } = game;
	let feats = featsOf(hero);
	if (feats.stopped === 0 || hero.guard !== null) return;
	let paid = powerWith(progress.gear, "repays");
	let blows = Math.min(paid?.most ?? 0, feats.stopped);
	feats.stopped = 0;
	if (paid === null || hero.action.kind === "stagger" || hero.action.kind === "fallen") return;
	hero.stamina = Math.min(game.effects.stamina, hero.stamina + paid.each * blows);
	game.emit("repaid", hero);
}

/** How many times faster the character drinks behind a raised shield, or null when they have to lower it. */
export function pouring({ progress }: Game): number | null {
	return powerWith(progress.gear, "pours");
}

/** The seconds a blow has to answer a well-timed block. */
export const COUNTER_TIME = UNIQUE.arthur.time;
