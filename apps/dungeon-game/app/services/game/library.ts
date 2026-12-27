/**
 * The bookcase at home: the grimoires kept in it, one of each spell, and every spell the character ever
 * got, with where the first one came from. Every way of getting one is noted through {@link noteSpell}.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import * as s from "remix/data-schema";

import type { Store } from "./inventory";
import type { SpellElement, SpellId } from "./magic/spells";
import type { GodId, GrimoireItem, Item, Progress } from "./types";

import { LIBRARY } from "./balance";
import { GIFTS } from "./gifts";
import { putItem, roomIn, takeItem } from "./inventory";
import { giveFirstSpells, knownSpell, SAVED_SPELL } from "./magic/progress";
import { SPELLBOOK, SPELLS } from "./magic/spells";

/** How the character got a spell: a chest of a floor, the shop, their god or a cheat code. */
export type Origin =
	| { kind: "chest"; floor: number }
	| { kind: "shop" }
	| { kind: "god" }
	| { kind: "code" };

/** A spell the character got, with where the first one came from; null when nobody wrote it down. */
export interface GotSpell {
	spell: SpellId;
	from: Origin | null;
}

/** What a playthrough keeps of its library. */
export interface Library {
	/** The grimoires in the bookcase, one of each spell at most. */
	books: GrimoireItem[];
	/** The spells got at some time, each of them once, in the order they came. */
	got: GotSpell[];
}

/** A grimoire as a save keeps it, wherever it is. */
export const SAVED_GRIMOIRE = s.object({
	type: s.literal("grimoire"),
	id: s.string(),
	spell: SAVED_SPELL,
});

/** Validates the saved library. */
export const LIBRARY_SCHEMA = s.object({
	books: s.array(SAVED_GRIMOIRE),
	got: s.array(
		s.object({
			spell: SAVED_SPELL,
			from: s.nullable(
				s.variant("kind", {
					chest: s.object({ kind: s.literal("chest"), floor: s.number() }),
					shop: s.object({ kind: s.literal("shop") }),
					god: s.object({ kind: s.literal("god") }),
					code: s.object({ kind: s.literal("code") }),
				}),
			),
		}),
	),
});

/** The empty bookcase of a new playthrough. */
export function newLibrary(): Library {
	return { books: [], got: [] };
}

/** What tells which spells an older playthrough got. */
type Remembered = Pick<Progress, "bag" | "bags" | "chest" | "god" | "magic" | "rivals">;

/** The spells of the grimoires among some items. */
function spellsIn(items: ReadonlyArray<Item>): SpellId[] {
	return items.flatMap((item) => (item.type === "grimoire" ? [item.spell] : []));
}

/**
 * The library of a playthrough saved before there was one: empty, with every spell the save still tells
 * about as got. Only the gift of the god says where it came from.
 */
export function libraryFrom(progress: Remembered): Library {
	let { bag, bags, chest, god, magic, rivals } = progress;
	let library = newLibrary();
	if (god !== null && magic.gifted) {
		for (let spell of GIFTS[god].spells) noteSpell(library, spell, { kind: "god" });
	}
	let holders = [bag, chest, ...bags, ...rivals.waiting.map(({ holds }) => holds)];
	for (let spell of [
		...magic.chests.found,
		...magic.slots.flatMap((slot) => (slot === null ? [] : [slot.spell])),
		...holders.flatMap(({ items }) => spellsIn(items)),
	]) {
		noteSpell(library, spell, null);
	}
	return library;
}

/** Writes down that the character got a spell. Only the first time counts. */
export function noteSpell({ got }: Library, spell: SpellId, from: Origin | null): void {
	if (got.every((one) => one.spell !== spell)) got.push({ spell, from });
}

/** Gives the first spells of a god, once in a playthrough, and answers the ones given now. */
export function learnFromGod({ library, magic }: Progress, god: GodId | null): SpellId[] {
	let given = giveFirstSpells(magic, god);
	for (let spell of given) noteSpell(library, spell, { kind: "god" });
	return given;
}

/** Why a grimoire stays where it is: it is gone, the library has one of its spell, or the bag is full. */
export type LibraryReason = "missing" | "twice" | "full";

/** Something that could not be done at the bookcase. */
export class LibraryError extends Error {
	/** What stood in the way. */
	readonly reason: LibraryReason;

	/** @param reason - What stood in the way. */
	constructor(reason: LibraryReason) {
		super(`The grimoire stays where it is: ${reason}`);
		this.name = "LibraryError";
		this.reason = reason;
	}
}

/** The grimoire of a spell in the bookcase, or null. */
export function shelvedBook({ books }: Library, spell: SpellId): GrimoireItem | null {
	return books.find((book) => book.spell === spell) ?? null;
}

/** Where the character has a grimoire of a spell out of the bookcase, the bag first. */
export function carriedBook(
	progress: Pick<Progress, Store>,
	spell: SpellId,
): { id: string; store: Store } | null {
	for (let store of ["bag", "chest"] as const) {
		let book = progress[store].items.find(
			(item) => item.type === "grimoire" && item.spell === spell,
		);
		if (book !== undefined) return { id: book.id, store };
	}
	return null;
}

/** Puts the grimoire of a spell in the bookcase, from the bag or else from the chest. */
export function shelve(progress: Progress, spell: SpellId): Result<GrimoireItem, LibraryError> {
	let carried = carriedBook(progress, spell);
	if (carried === null) return failure(new LibraryError("missing"));
	if (shelvedBook(progress.library, spell) !== null) return failure(new LibraryError("twice"));
	let book = takeItem(progress, carried.store, carried.id);
	if (book?.type !== "grimoire") return failure(new LibraryError("missing"));
	progress.library.books.push(book);
	return success(book);
}

/** Puts every grimoire of the bag and the chest in the bookcase, and counts the ones that went and stayed. */
export function shelveAll(progress: Progress): { stored: number; stayed: number } {
	let spells = [...spellsIn(progress.bag.items), ...spellsIn(progress.chest.items)];
	let stored = spells.filter((spell) => !isFailure(shelve(progress, spell))).length;
	return { stored, stayed: spells.length - stored };
}

/** Takes a grimoire out of the bookcase for good, as reading it does. */
export function spendBook({ library }: Progress, spell: SpellId): void {
	library.books = library.books.filter((book) => book.spell !== spell);
}

/** Takes a grimoire back to the bag. With no room in it, the grimoire stays. */
export function takeBook(progress: Progress, spell: SpellId): Result<GrimoireItem, LibraryError> {
	let book = shelvedBook(progress.library, spell);
	if (book === null) return failure(new LibraryError("missing"));
	if (roomIn(progress, "bag") === 0) return failure(new LibraryError("full"));
	spendBook(progress, spell);
	putItem(progress, "bag", book);
	return success(book);
}

/** What the collection says of a spell. */
export interface LibraryPlace {
	spell: SpellId;
	/** Whether its grimoire is in the bookcase, was got and is not there, or never came. */
	state: "here" | "away" | "never";
	/** Where there is a grimoire of it to put in the bookcase, or a second one. */
	carried: Store | null;
	from: Origin | null;
	isKnown: boolean;
}

/** The place of a spell in the collection. */
export function placeOf(progress: Progress, spell: SpellId): LibraryPlace {
	let { library, magic } = progress;
	let got = library.got.find((one) => one.spell === spell);
	let carried = carriedBook(progress, spell)?.store ?? null;
	let isKnown = knownSpell(magic, spell) !== null;
	let from = got?.from ?? null;
	if (shelvedBook(library, spell) !== null) return { spell, state: "here", carried, from, isKnown };
	let isNew = got === undefined && carried === null && !isKnown;
	return { spell, state: isNew ? "never" : "away", carried, from, isKnown };
}

/** Whether every spell of a branch was got at some time. */
export function isBranchComplete({ got }: Library, element: SpellElement): boolean {
	return SPELLS.filter((spell) => SPELLBOOK[spell].element === element).every((spell) =>
		got.some((one) => one.spell === spell),
	);
}

/** How full the bookcase looks, from 0 for an empty one up to the last step of {@link LIBRARY}. */
export function fullnessOf({ books }: Library): number {
	return LIBRARY.steps.filter((least) => books.length >= least).length;
}
