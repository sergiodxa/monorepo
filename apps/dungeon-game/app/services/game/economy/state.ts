/**
 * What the economy saves and how it answers. `EconomyProgress` is one field of a playthrough, with its
 * schema and its default beside it, and every deal takes the playthrough and answers with the next one,
 * leaving the one it was given as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";
import * as s from "remix/data-schema";

import { EFFECTS, FOCUS_KINDS, SPECIES, WEAPON_KINDS } from "../types";

/** The homes, from the room the Guild lends to the best. */
export const HOME_STAGES = ["room", "cottage", "house", "large-house", "mansion"] as const;

/** One of the homes. */
export type HomeStage = (typeof HOME_STAGES)[number];

/** The artisans: the smith makes weapons, the armorer armor and shields, and the jeweler accessories. */
export const ARTISANS = ["smith", "armorer", "jeweler"] as const;

/** One of the artisans. */
export type ArtisanId = (typeof ARTISANS)[number];

/** What a blessing of the statue at home helps with. */
export const BLESSINGS = ["vigor", "focus", "edge", "ward", "insight"] as const;

/** One of the blessings. */
export type BlessingId = (typeof BLESSINGS)[number];

/** The adventurers who bring news, each from floors of their own. */
export const ADVENTURERS = ["adventurer-1", "adventurer-2", "adventurer-3"] as const;

/** One of those adventurers. */
export type AdventurerId = (typeof ADVENTURERS)[number];

/** Whose turn it is among them, by its number. The turn of somebody away goes to the next one who is there. */
export function inTurn(turn: number, away: ReadonlyArray<AdventurerId> = []): AdventurerId {
	let there = ADVENTURERS.map((_, step) => ADVENTURERS[(turn + step) % ADVENTURERS.length]!);
	return there.find((id) => !away.includes(id)) ?? there[0]!;
}

const FOE = s.enum_(SPECIES);

const ADVENTURER = s.enum_(ADVENTURERS);

const MATERIAL = s.enum_(["wood", "leather", "iron", "steel", "orichalcum"] as const);

/** What an artisan is asked to make. */
const PIECE = s.variant("type", {
	weapon: s.object({ type: s.literal("weapon"), weapon: s.enum_(WEAPON_KINDS) }),
	shield: s.object({ type: s.literal("shield") }),
	focus: s.object({ type: s.literal("focus"), focus: s.enum_(FOCUS_KINDS) }),
	armor: s.object({
		type: s.literal("armor"),
		slot: s.enum_(["head", "body", "feet"] as const),
	}),
	accessory: s.object({
		type: s.literal("accessory"),
		shape: s.enum_(["ring", "amulet"] as const),
	}),
});

const REQUEST = s.object({
	piece: PIECE,
	material: s.nullable(MATERIAL),
	level: s.number(),
	properties: s.number(),
	chosen: s.array(s.enum_(EFFECTS)),
});

const ARTISAN = s.object({
	received: s.number(),
	order: s.nullable(s.object({ id: s.string(), request: REQUEST, ready: s.number() })),
});

const PURPOSE = s.variant("kind", {
	equipment: s.object({ kind: s.literal("equipment"), item: s.string() }),
	home: s.object({ kind: s.literal("home") }),
});

const LOAN = s.object({
	purpose: PURPOSE,
	owed: s.number(),
	installment: s.number(),
	next: s.number(),
	late: s.number(),
	missed: s.number(),
});

/** What can stir on a floor. */
export const STIRRING_KINDS = ["outbreak", "rare", "wanderer", "king"] as const;

const STIRRING = s.object({
	id: s.string(),
	kind: s.enum_(STIRRING_KINDS),
	floor: s.number(),
	species: FOE,
	since: s.number(),
	isKnown: s.boolean(),
	isPosted: s.boolean(),
});

const LETTER = s.object({
	id: s.string(),
	from: ADVENTURER,
	day: s.number(),
	about: s.enum_(STIRRING_KINDS),
	floor: s.number(),
	species: FOE,
	isRead: s.boolean(),
});

const SCARCITY = s.object({
	species: FOE,
	/** The last day it keeps away. */
	until: s.number(),
	isKnown: s.boolean(),
});

const WILD = s.object({
	/** How many of each kind fell lately. */
	hunted: s.array(s.object({ species: FOE, count: s.number() })),
	scarce: s.array(SCARCITY),
	/** The day the food of a kind that keeps away last filled a floor; 0 before it ever has. */
	forced: s.number(),
});

/** What the economy saves. A save from before it gets {@link newEconomy} whole. */
export const ECONOMY = s.object({
	savings: s.number(),
	loans: s.array(LOAN),
	guildDebt: s.number(),
	home: s.enum_(HOME_STAGES),
	isRested: s.boolean(),
	blessing: s.nullable(s.enum_(BLESSINGS)),
	artisans: s.object({ smith: ARTISAN, armorer: ARTISAN, jeweler: ARTISAN }),
	stirrings: s.array(STIRRING),
	letters: s.array(LETTER),
	/** The day the last king that took a floor fell; 0 before any has. */
	freed: s.defaulted(s.number(), () => 0),
	/** What the character hunted a lot, and who keeps away because of it. */
	wild: s.defaulted(WILD, newWild),
});

/** The money, the home and the news of a playthrough. */
export type EconomyProgress = s.InferOutput<typeof ECONOMY>;

/** A kind of foe that keeps away for some days, after too many of it fell. */
export type Scarcity = s.InferOutput<typeof SCARCITY>;

/** What an artisan is asked for; `material` is null for an accessory, and `properties` includes the chosen. */
export type CommissionRequest = s.InferOutput<typeof REQUEST>;

/**
 * A loan. `owed` is all that is left to pay, `late` the part of it whose day passed, `missed` the payments
 * missed in a row, and `next` the day of the next one.
 */
export type Loan = s.InferOutput<typeof LOAN>;

/** What a loan paid for: a piece of equipment, by its id, or the home. */
export type LoanPurpose = Loan["purpose"];

/** Something happening on a floor: an outbreak of a species, a rare one of it, a wanderer on its day, or a king that took it. */
export type Stirring = s.InferOutput<typeof STIRRING>;

/** A warning sent to the character's home. */
export type Letter = s.InferOutput<typeof LETTER>;

/** The wild life of a dungeon where nobody has hunted yet. */
function newWild(): s.InferOutput<typeof WILD> {
	return { hunted: [], scarce: [], forced: 0 };
}

/** The economy of a new playthrough, and of one saved before there was any. */
export function newEconomy(): EconomyProgress {
	return {
		savings: 0,
		loans: [],
		guildDebt: 0,
		home: "room",
		isRested: false,
		blessing: null,
		artisans: {
			smith: { received: 0, order: null },
			armorer: { received: 0, order: null },
			jeweler: { received: 0, order: null },
		},
		stirrings: [],
		letters: [],
		freed: 0,
		wild: newWild(),
	};
}

/** The part of a playthrough the economy reads and changes; a whole playthrough is one. */
export interface Account {
	readonly coins: number;
	readonly reputation: number;
	readonly day: number;
	readonly deepest: number;
	readonly economy: EconomyProgress;
}

/** Why something could not be done. The ones `TradeReason` has too mean the same. */
export type EconomyReason =
	| "no-coins"
	| "nothing"
	| "busy"
	| "owned"
	| "unfinished"
	| "limit"
	| "behind"
	| "parts"
	| "skill"
	| "level"
	| "material"
	| "unvisited"
	| "mythic";

/** A deal that did not happen, with what stood in the way. */
export class EconomyError extends Error {
	/** What stood in the way. */
	readonly reason: EconomyReason;

	/** @param reason - What stood in the way. */
	constructor(reason: EconomyReason) {
		super(`The deal could not be done: ${reason}`);
		this.name = "EconomyError";
		this.reason = reason;
	}
}

/** A deal done: the playthrough after it, and the coins that changed hands. */
export interface Deal<A extends Account> {
	account: A;
	coins: number;
}

/** A deal, or why there was none. */
export type Outcome<A extends Account, More = unknown> = Result<Deal<A> & More, EconomyError>;

/** Answers that a deal could not be done. */
export function refuse(reason: EconomyReason): Result<never, EconomyError> {
	return failure(new EconomyError(reason));
}

/** Answers a deal done for some coins. */
export function settle<A extends Account>(account: A, coins: number): Outcome<A> {
	return success({ account, coins });
}

/** The playthrough with something of its economy changed. */
export function withEconomy<A extends Account>(account: A, change: Partial<EconomyProgress>): A {
	return { ...account, economy: { ...account.economy, ...change } };
}

/** A bank by where it is: the town, a floor city or a safe zone. All of them keep the same savings. */
export type BankId = "town" | "city" | "zone";

/** The coins the character can pay with here: those carried and those in the bank, which honors its drafts. */
export function fundsOf({ coins, economy }: Account): number {
	return coins + economy.savings;
}

/** Pays a price with the coins carried and then with the savings, or answers null when both fall short. */
export function spend<A extends Account>(account: A, price: number): A | null {
	if (fundsOf(account) < price) return null;
	let carried = Math.min(account.coins, price);
	let savings = account.economy.savings - (price - carried);
	return { ...withEconomy(account, { savings }), coins: account.coins - carried };
}

/** Keeps what a deal answered in the playthrough being played, leaving the rest of it alone. */
export function keep(
	progress: { coins: number; reputation: number; economy: EconomyProgress },
	{ coins, economy, reputation }: Account,
): void {
	Object.assign(progress, { coins, reputation, economy });
}
