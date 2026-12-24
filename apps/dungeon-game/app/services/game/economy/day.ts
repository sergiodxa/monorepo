/**
 * What a new day brings to the economy: the bank collects, the artisans finish, the dungeon stirs and the
 * letters arrive. It runs once for each day, right after the day has been counted.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Payday, PaymentNews } from "./bank";
import type { Dungeon } from "./outbreaks";
import type { Account, ArtisanId, Letter } from "./state";

import { sendLetters } from "./adventurers";
import { collectPayments } from "./bank";
import { stirToday } from "./outbreaks";
import { ARTISANS, withEconomy } from "./state";

/** Something the character learns in the morning. What stirs is told only by a letter or an adventurer. */
export type DayNews =
	| PaymentNews
	| { kind: "ready"; artisan: ArtisanId }
	| { kind: "letter"; letter: Letter };

/** What a new day needs to know besides the playthrough. */
export type Morning = Payday & Dungeon;

/** Passes a day for the whole economy, once `account.day` is the new one. */
export function passDay<A extends Account>(
	account: A,
	morning: Morning,
): { account: A; news: DayNews[] } {
	let paid = collectPayments(account, morning);
	let ready = ARTISANS.filter(
		(artisan) => paid.account.economy.artisans[artisan].order?.ready === account.day,
	);
	let { begun, stirrings } = stirToday(paid.account, morning);
	let sent = sendLetters(withEconomy(paid.account, { stirrings }), begun);
	return {
		account: sent.account,
		news: [
			...paid.news,
			...ready.map((artisan) => ({ kind: "ready" as const, artisan })),
			...sent.letters.map((letter) => ({ kind: "letter" as const, letter })),
		],
	};
}
