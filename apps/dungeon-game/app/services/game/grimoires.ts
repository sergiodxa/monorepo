/**
 * Where grimoires come from: the ones the shop has each day and the one a chest may hold. The branches
 * of magic take turns, so each one comes back on its own however many spells the others have.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { SpellId, SpellRank } from "./magic/spells";
import type { GrimoireItem, Progress } from "./types";

import { GRIMOIRES } from "./balance";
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

/**
 * The grimoire a chest just opened also holds, if any, from luck of its own, so the rest of it is the
 * same. Its floor decides the ranks it can have, and every branch is as likely.
 */
export function grimoireIn(
	seed: number,
	progress: Reader & Pick<Progress, "made">,
	floor: number,
): GrimoireItem | null {
	let random = createRandom(seed).derive(`grimoire-chest-${progress.made}`);
	if (!random.bool(GRIMOIRES.chest)) return null;
	let luck = random.next();
	let { advanced, superior } = GRIMOIRES.shares;
	let isOpen = (rank: SpellRank, share: number) => floor >= GRIMOIRES.from[rank] && luck < share;
	let rank: SpellRank = isOpen("advanced", superior + advanced) ? "advanced" : "basic";
	let spells = newTo(progress, isOpen("superior", superior) ? "superior" : rank);
	if (spells.length === 0) return null;
	return { type: "grimoire", id: `grimoire-chest-${progress.made}`, spell: random.pick(spells) };
}
