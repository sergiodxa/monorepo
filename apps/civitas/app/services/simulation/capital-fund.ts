/**
 * A government's capital fund: the land premiums it receives, held apart from its treasury and
 * spent only on building. Running costs draw on the treasury alone, so a city whose taxes and
 * tariffs fall short of its running costs runs dry even while developers keep building.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Account } from "./types";
import type { World } from "./world";

/** The id of the capital fund kept beside `account`. */
export function capitalAccountOf(account: string): string {
	return `${account}:capital`;
}

/**
 * The empty capital fund opened beside a government's `treasury` when its game is founded or
 * migrated. A treasury the game funds without limit needs none.
 */
export function capitalFundFor(treasury: Account): Account | null {
	if (treasury.unbounded) return null;
	return {
		id: capitalAccountOf(treasury.id),
		name: `${treasury.name} capital fund`,
		balance: 0,
		unbounded: false,
	};
}

/**
 * Where a premium paid to `lessor` lands: the lessor's capital fund in a game keeping land
 * income for building, and the lessor's own account in a game spending it or for a lessor
 * with no fund.
 */
export function premiumAccountFor(world: World, lessor: string): string {
	if (world.data.config.settings.landIncome !== "building") return lessor;
	let fund = capitalAccountOf(lessor);
	return world.data.accounts[fund] === undefined ? lessor : fund;
}

/** What `account` can spend on building: its own balance and its capital fund's. */
export function buildingFunds(world: World, account: string): number {
	return world.balance(account) + world.balance(capitalAccountOf(account));
}

/**
 * Pays `amount` for building from `from`, drawing on its capital fund first and its own
 * balance for the rest; the centavos moved.
 */
export function payForBuilding(
	world: World,
	from: string,
	to: string,
	amount: number,
	reason: string,
): number {
	let fromFund = world.transfer(capitalAccountOf(from), to, amount, reason);
	return fromFund + world.transfer(from, to, amount - fromFund, reason);
}
