/**
 * Playthroughs for the tests of the economy: one with some coins and a neutral name in the town, changed
 * in what each test is about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, unwrap } from "@sdxc/result";

import type { Account, EconomyError, EconomyProgress } from "./state";

import { newEconomy } from "./state";

/** A playthrough that has reached floor 5, with some of it and of its economy changed. */
export function accountWith({
	economy,
	...rest
}: Partial<Omit<Account, "economy">> & { economy?: Partial<EconomyProgress> } = {}): Account {
	return {
		coins: 0,
		reputation: 30,
		day: 10,
		deepest: 5,
		...rest,
		economy: { ...newEconomy(), ...economy },
	};
}

/** What a deal that has to work answers. */
export function done<T>(outcome: Result<T, EconomyError>): T {
	return unwrap(outcome);
}

/** The reason a deal failed for, or null for one that was done. */
export function reasonOf(outcome: Result<unknown, EconomyError>): string | null {
	return isFailure(outcome) ? outcome.error.reason : null;
}
