/**
 * The other adventurers of the Guild: the news each has from the floors they know, the letters they send to
 * someone the town thinks well of, and the missions they ask for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { success } from "@sdxc/result";

import type { Job } from "../types";

import { standingOf } from "../reputation";

import type { Dungeon } from "./outbreaks";
import type { Account, AdventurerId, EconomyProgress, Letter, Outcome, Stirring } from "./state";

import { FAVOR, LETTERS_KEPT } from "./balance";
import { expeditions } from "./expedition";
import { preyCount } from "./outbreaks";
import { ADVENTURERS, inTurn, refuse, withEconomy } from "./state";

/** The adventurer who knows a floor; between them they know every one, also when some are away. */
export function whoKnows(floor: number, away: ReadonlyArray<AdventurerId> = []): AdventurerId {
	return inTurn(floor - 1, away);
}

/** Whether the town thinks well enough of the character for letters and missions. */
function isTrusted({ reputation }: Pick<Account, "reputation">): boolean {
	let standing = standingOf(reputation);
	return standing === "good" || standing === "excellent";
}

/**
 * What an adventurer has seen and still holds, with what the character has not heard first. Every one of
 * them talks about a wanderer, and those in the town tell what the ones who are away know.
 */
export function newsFrom(
	{ stirrings }: EconomyProgress,
	adventurer: AdventurerId,
	away: ReadonlyArray<AdventurerId> = [],
): Stirring[] {
	return stirrings
		.filter((one) => one.kind === "wanderer" || whoKnows(one.floor, away) === adventurer)
		.sort((one, other) => Number(one.isKnown) - Number(other.isKnown));
}

/** Notes that the character heard some news, which makes a rare foe wait for them. */
export function hear(economy: EconomyProgress, id: string): EconomyProgress {
	let stirrings = economy.stirrings.map((one) => (one.id === id ? { ...one, isKnown: true } : one));
	return { ...economy, stirrings };
}

/** Sends letters home about what began today, to a character with a good name; what they tell is then known. */
export function sendLetters<A extends Account>(
	account: A,
	begun: ReadonlyArray<Stirring>,
	absent: ReadonlyArray<AdventurerId> = [],
): { account: A; letters: Letter[] } {
	if (!isTrusted(account)) return { account, letters: [] };
	let letters = begun.map(({ floor, id, kind, species }): Letter => ({
		id: `letter-${id}`,
		from: whoKnows(floor, absent),
		day: account.day,
		about: kind,
		floor,
		species,
		isRead: false,
	}));
	let economy = begun.reduce((next, { id }) => hear(next, id), account.economy);
	let kept = [...letters, ...economy.letters].slice(0, LETTERS_KEPT);
	return {
		account: withEconomy(account, { stirrings: economy.stirrings, letters: kept }),
		letters,
	};
}

/** Marks a letter as read. Fails with `nothing` for one that is no longer kept. */
export function readLetter<A extends Account>(
	account: A,
	id: string,
): Outcome<A, { letter: Letter }> {
	let letter = account.economy.letters.find((one) => one.id === id);
	if (letter === undefined) return refuse("nothing");
	let read = { ...letter, isRead: true };
	let letters = account.economy.letters.map((one) => (one === letter ? read : one));
	return success({ account: withEconomy(account, { letters }), coins: 0, letter: read });
}

/** A mission another adventurer asks for. */
export interface Favor {
	from: AdventurerId;
	job: Job;
}

/**
 * The mission an adventurer has today for a character with a good name, or null. The seed and the day
 * decide it, and it is taken and handed in as any other job.
 */
export function favorToday(
	{ seed, speciesAt }: Pick<Dungeon, "seed" | "speciesAt">,
	account: Account,
	absent: ReadonlyArray<AdventurerId> = [],
): Favor | null {
	let { day, deepest } = account;
	let random = createRandom(seed).derive(`favor-${day}`);
	if (!isTrusted(account) || !random.bool(FAVOR.chance)) return null;
	let floor = Math.max(1, deepest);
	let job: Job = {
		id: `favor-${day}`,
		goal: {
			kind: "hunt",
			species: random.pick(speciesAt(floor)),
			count: preyCount(floor, FAVOR),
		},
		pay: expeditions(FAVOR.pay, floor),
		due: day + FAVOR.days,
	};
	let from = random.pick(ADVENTURERS);
	return { from: absent.includes(from) ? inTurn(ADVENTURERS.indexOf(from), absent) : from, job };
}
