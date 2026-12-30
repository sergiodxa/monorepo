/**
 * What a new day brings to the economy: the bank collects, the artisans finish, the dungeon stirs and the
 * letters arrive. It runs once for each day, right after the day has been counted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";

import type { CandidateId } from "../guildmates/stories";

import { multiplying, passWildDay } from "../life/wild";

import type { Payday, PaymentNews } from "./bank";
import type { Dungeon } from "./outbreaks";
import type { Account, AdventurerId, ArtisanId, Letter } from "./state";

import { sendLetters } from "./adventurers";
import { collectPayments } from "./bank";
import { stirToday } from "./outbreaks";
import { ARTISANS, withEconomy } from "./state";

/** Something the character learns in the morning. What stirs is told only by a letter or an adventurer. */
export type DayNews =
	| PaymentNews
	| { kind: "ready"; artisan: ArtisanId }
	| { kind: "letter"; letter: Letter }
	/** Somebody of the Guild went down and did not come back. */
	| { kind: "missing"; who: CandidateId };

/** What a new day needs to know besides the playthrough. */
export type Morning = Payday &
	Dungeon & {
		/** Whoever brings news and is missing, for whom another one writes. */
		absent?: ReadonlyArray<AdventurerId>;
	};

/** Passes a day for the whole economy, once `account.day` is the new one. */
export function passDay<A extends Account>(
	account: A,
	morning: Morning,
): { account: A; news: DayNews[] } {
	let paid = collectPayments(account, morning);
	let ready = ARTISANS.filter(
		(artisan) => paid.account.economy.artisans[artisan].order?.ready === account.day,
	);
	let { missing, wild } = passWildDay(paid.account);
	let random = createRandom(morning.seed).derive(`wild-${account.day}`);
	let multiplied = multiplying(paid.account, missing, random);
	let { begun, stirrings } = stirToday(paid.account, { ...morning, multiplied });
	let isForced = begun.some(
		({ kind, species }) => kind === "outbreak" && multiplied.includes(species),
	);
	if (isForced) wild.forced = account.day;
	let sent = sendLetters(withEconomy(paid.account, { stirrings, wild }), begun, morning.absent);
	return {
		account: sent.account,
		news: [
			...paid.news,
			...ready.map((artisan) => ({ kind: "ready" as const, artisan })),
			...sent.letters.map((letter) => ({ kind: "letter" as const, letter })),
		],
	};
}
