/**
 * Where grimoires come from: the ones the shop has each day and the one a chest may hold. The branches
 * of magic take turns in the shop, and chests are kinder to the followers of a god of magic.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { MagicProgress } from "./magic/progress";
import type { SpellId, SpellRank } from "./magic/spells";
import type { GodId, GrimoireItem, Progress } from "./types";

import { GRIMOIRES } from "./balance";
import { GIFTS, isOfMagic } from "./gifts";
import { knownSpell } from "./magic/progress";
import { SPELL_ELEMENTS, SPELL_RANKS, SPELLBOOK, SPELLS } from "./magic/spells";

/** What decides which books there are for a character. */
type Reader = Pick<Progress, "bag" | "chest" | "deepest" | "jobs" | "magic">;

/** The spells of a rank the character neither knows nor has a book about. */
function newTo({ bag, chest, magic }: Reader, rank: SpellRank): SpellId[] {
	let owned = [...bag.items, ...chest.items].flatMap((item) =>
		item.type === "grimoire" ? [item.spell] : [],
	);
	return SPELLS.filter(
		(spell) =>
			SPELLBOOK[spell].rank === rank && !owned.includes(spell) && knownSpell(magic, spell) === null,
	);
}

/** The ranks a depth has opened, from the simplest. */
function ranksAt(depth: number): SpellRank[] {
	return SPELL_RANKS.filter((rank) => depth >= GRIMOIRES.from[rank]);
}

/**
 * The spell of a rank for a day: that of the branch whose turn it is, or the next one with something new
 * to teach. Every branch has its turn before any of them has a second one, in an order of each round.
 */
function spellOn(seed: number, day: number, rank: SpellRank, spells: ReadonlyArray<SpellId>) {
	let count = SPELL_ELEMENTS.length;
	let round = createRandom(seed).derive(`branches-${rank}-${Math.floor(day / count)}`);
	let branches = round.shuffle(SPELL_ELEMENTS);
	for (let index = 0; index < count; index++) {
		let branch = branches[(day + index) % count]!;
		let spell = spells.find((one) => SPELLBOOK[one].element === branch);
		if (spell !== undefined) return spell;
	}
	return null;
}

/** The grimoires the shop has on a day: one of each rank the depth reached has opened. */
export function grimoiresOn(seed: number, reader: Reader, day: number): GrimoireItem[] {
	return ranksAt(reader.jobs.depth ?? reader.deepest).flatMap((rank) => {
		let spell = spellOn(seed, day, rank, newTo(reader, rank));
		return spell === null
			? []
			: [{ type: "grimoire" as const, id: `grimoire-${day}-${rank}`, spell }];
	});
}

/** What decides the grimoire of a chest. */
type Opener = Reader & Pick<Progress, "god" | "made">;

/** The rank a chest's book is of, from a number of luck; the simplest where the floor opens no other. */
function rankFor(luck: number, floor: number): SpellRank {
	let { advanced, superior } = GRIMOIRES.shares;
	if (floor >= GRIMOIRES.from.superior && luck < superior) return "superior";
	return floor >= GRIMOIRES.from.advanced && luck < superior + advanced ? "advanced" : "basic";
}

/** The deepest rank a floor opens of which no chest has given a book yet, or null. */
function openedAt(floor: number, found: ReadonlyArray<SpellId>): SpellRank | null {
	let isNew = (rank: SpellRank) =>
		GRIMOIRES.from[rank] > 0 && !found.some((spell) => SPELLBOOK[spell].rank === rank);
	return ranksAt(floor).filter(isNew).at(-1) ?? null;
}

/**
 * The spells of the branches of a god that no chest has given yet, of the first of some ranks that has any.
 * Each comes this way once, so selling them is never worth more than learning them.
 */
function ownSpells(reader: Opener, god: GodId, ranks: ReadonlyArray<SpellRank>): SpellId[] {
	let branches = GIFTS[god].spells.map((spell) => SPELLBOOK[spell].element);
	let { found } = reader.magic.chests;
	let ofRank = (one: SpellRank) =>
		newTo(reader, one).filter(
			(spell) => branches.includes(SPELLBOOK[spell].element) && !found.includes(spell),
		);
	return ranks.map(ofRank).find((spells) => spells.length > 0) ?? [];
}

/** The chance that a chest has a book for a follower of magic, certain after enough chests without one. */
function followerChance(floor: number, { chests }: MagicProgress): number {
	let { chest, most, opened } = GRIMOIRES.follower;
	if (chests.dry >= most) return 1;
	return openedAt(floor, chests.found) === null ? chest : opened;
}

/** The spells a chest of a follower of magic can teach, once it has a book; of a rank just opened, only those. */
function spellsFor(random: SeededRandom, reader: Opener, god: GodId, floor: number): SpellId[] {
	let luck = random.next();
	let opened = openedAt(floor, reader.magic.chests.found);
	let rank = opened ?? rankFor(luck, floor);
	let ranks = opened === null ? [rank, ...ranksAt(floor)] : [opened];
	let own = random.bool(GRIMOIRES.follower.own) ? ownSpells(reader, god, ranks) : [];
	return own.length > 0 ? own : newTo(reader, rank);
}

/**
 * The grimoire a chest just opened also holds, if any, from luck of its own, so the rest of it is the
 * same. Its floor decides the ranks it can have, and every branch is as likely; the followers of a god of
 * magic find more of them, and more of the magic of their god.
 */
export function grimoireIn(seed: number, progress: Opener, floor: number): GrimoireItem | null {
	let { god, made, magic } = progress;
	let random = createRandom(seed).derive(`grimoire-chest-${made}`);
	let follows = isOfMagic(god) ? god : null;
	if (!random.bool(follows === null ? GRIMOIRES.chest : followerChance(floor, magic))) return null;
	let spells =
		follows === null
			? newTo(progress, rankFor(random.next(), floor))
			: spellsFor(random, progress, follows, floor);
	if (spells.length === 0) return null;
	return { type: "grimoire", id: `grimoire-chest-${made}`, spell: random.pick(spells) };
}

/** Remembers what a chest gave, for the luck of the next ones. */
export function noteChest({ chests }: MagicProgress, book: GrimoireItem | null): void {
	chests.dry = book === null ? chests.dry + 1 : 0;
	if (book !== null && !chests.found.includes(book.spell)) chests.found.push(book.spell);
}
