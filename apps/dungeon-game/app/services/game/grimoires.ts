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
import { GOD_BRANCHES, isOfMagic } from "./gifts";
import { knownSpell } from "./magic/progress";
import { SPELL_ELEMENTS, SPELL_RANKS, SPELLBOOK, SPELLS } from "./magic/spells";

/** What decides which books there are for a character. */
type Reader = Pick<Progress, "bag" | "chest" | "deepest" | "jobs" | "library" | "magic">;

/** The spells of a rank the character neither knows nor has a book about, in the bag, in the chest or in the bookcase. */
function newTo(reader: Reader, rank: SpellRank): SpellId[] {
	return SPELLS.filter((spell) => SPELLBOOK[spell].rank === rank && teachesNew(reader, spell));
}

/** Whether the book of a spell would teach the character something no other of their books does. */
export function teachesNew(
	{ bag, chest, library, magic }: Pick<Reader, "bag" | "chest" | "library" | "magic">,
	spell: SpellId,
): boolean {
	let books = [...bag.items, ...chest.items, ...library.books];
	let isOwned = books.some((item) => item.type === "grimoire" && item.spell === spell);
	return !isOwned && knownSpell(magic, spell) === null;
}

/** The ranks a depth has opened, from the simplest. */
function ranksAt(depth: number): SpellRank[] {
	return SPELL_RANKS.filter((rank) => depth >= GRIMOIRES.from[rank]);
}

/** The ranks a depth has opened that still have something to teach the character, from the simplest. */
function ranksFor(reader: Reader, depth: number): SpellRank[] {
	return ranksAt(depth).filter((rank) => newTo(reader, rank).length > 0);
}

/**
 * The spell of a rank for a day: that of the branch whose turn it is, or the next one with something new
 * to teach. Every branch with a spell of the rank has its turn before any has a second one, in an order of
 * each round.
 */
function spellOn(seed: number, day: number, rank: SpellRank, spells: ReadonlyArray<SpellId>) {
	let taught = SPELL_ELEMENTS.filter((element) =>
		SPELLS.some((spell) => SPELLBOOK[spell].element === element && SPELLBOOK[spell].rank === rank),
	);
	let count = taught.length;
	let round = createRandom(seed).derive(`branches-${rank}-${Math.floor(day / count)}`);
	let branches = round.shuffle(taught);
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

/** The rank a chest's book is of, from a number of luck: the one it falls on, or the best of those below it. */
function rankFor(luck: number, ranks: ReadonlyArray<SpellRank>): SpellRank | null {
	let share = 0;
	let fallen = [...SPELL_RANKS].reverse().find((rank) => luck < (share += GRIMOIRES.shares[rank]));
	let most = SPELL_RANKS.indexOf(fallen ?? "basic");
	return ranks.filter((rank) => SPELL_RANKS.indexOf(rank) <= most).at(-1) ?? ranks[0] ?? null;
}

/** The deepest rank a floor opens with something to teach of which no chest has given a book yet, or null. */
function openedAt(reader: Reader, floor: number): SpellRank | null {
	let { found } = reader.magic.chests;
	let isNew = (rank: SpellRank) =>
		GRIMOIRES.from[rank] > 0 && !found.some((spell) => SPELLBOOK[spell].rank === rank);
	return ranksFor(reader, floor).filter(isNew).at(-1) ?? null;
}

/**
 * The spells of the branch of a god that no chest has given yet, of the first of some ranks that has any.
 * Each comes this way once, so selling them is never worth more than learning them.
 */
function ownSpells(reader: Opener, god: GodId, ranks: ReadonlyArray<SpellRank>): SpellId[] {
	let { found } = reader.magic.chests;
	let ofRank = (one: SpellRank) =>
		newTo(reader, one).filter(
			(spell) => SPELLBOOK[spell].element === GOD_BRANCHES[god] && !found.includes(spell),
		);
	return ranks.map(ofRank).find((spells) => spells.length > 0) ?? [];
}

/** The chance that a chest has a book for a follower of magic, certain after enough chests without one. */
function followerChance(reader: Reader, floor: number): number {
	let { chest, most, opened } = GRIMOIRES.follower;
	if (reader.magic.chests.dry >= most) return 1;
	return openedAt(reader, floor) === null ? chest : opened;
}

/**
 * The spells a chest can teach, once it has a book: half of them are of the branch of the god. For a
 * follower of a god of magic, one of a rank just opened teaches only that rank.
 */
function spellsFor(
	random: SeededRandom,
	reader: Opener,
	god: GodId | null,
	floor: number,
): SpellId[] {
	let luck = random.next();
	let opened = isOfMagic(god) ? openedAt(reader, floor) : null;
	let open = ranksFor(reader, floor);
	let rank = opened ?? rankFor(luck, open);
	if (rank === null) return [];
	let ranks = opened === null ? [rank, ...open] : [opened];
	let own = god !== null && random.bool(GRIMOIRES.own) ? ownSpells(reader, god, ranks) : [];
	return own.length > 0 ? own : newTo(reader, rank);
}

/**
 * The grimoire a chest just opened also holds, if any, from luck of its own, so the rest of it is the
 * same. Its floor decides the ranks it can have. The followers of a god of magic find more of them, and
 * everybody finds more of the branch of their god.
 */
export function grimoireIn(seed: number, progress: Opener, floor: number): GrimoireItem | null {
	let { god, made } = progress;
	let random = createRandom(seed).derive(`grimoire-chest-${made}`);
	if (!random.bool(isOfMagic(god) ? followerChance(progress, floor) : GRIMOIRES.chest)) return null;
	let spells = spellsFor(random, progress, god, floor);
	if (spells.length === 0) return null;
	return { type: "grimoire", id: `grimoire-chest-${made}`, spell: random.pick(spells) };
}

/** Remembers what a chest gave, for the luck of the next ones. */
export function noteChest({ chests }: MagicProgress, book: GrimoireItem | null): void {
	chests.dry = book === null ? chests.dry + 1 : 0;
	if (book !== null && !chests.found.includes(book.spell)) chests.found.push(book.spell);
}
