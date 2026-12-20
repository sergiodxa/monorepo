/**
 * Revenue sharing as scenario data: a collector pools what it levied of some taxes in the month
 * just closed and pays shares of the pool to governments, directly or through a pool divided by
 * coefficients. Shares owed to governments off the map stay with the collector.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TaxKind } from "./types";
import type { World } from "./world";

import { serviceArrears } from "./debt";
import { roundCentavos } from "./money";
import { TAX_REASONS } from "./taxes";

/**
 * A pooling and distribution of shared taxes. `primary` shares go to a government id or to a
 * named pool; `secondary` divides a named pool among governments by coefficients of it.
 */
export interface RevenueSharingRule {
	id: string;
	/** The government whose collections form the pool. */
	collector: string;
	taxes: TaxKind[];
	primary: Array<{ to: string; share: number }>;
	secondary?: Array<{ from: string; to: string; coefficient: number }>;
}

/**
 * Pays every share of `rule` for the month just closed, from the collector's account. A
 * recipient's guaranteed loans in arrears are paid from its share first, as the lender is
 * entitled to.
 */
export function settleSharing(world: World, rule: RevenueSharingRule): void {
	let collector = world.data.governments[rule.collector];
	if (collector === undefined) return;
	let collected = world.data.ledger.previous[collector.account] ?? {};
	let pool = rule.taxes.reduce(
		(sum, kind) => sum + Math.max(0, collected[TAX_REASONS[kind]] ?? 0),
		0,
	);
	if (pool === 0) return;
	let pay = (to: string, amount: number) => {
		let recipient = world.data.governments[to];
		if (recipient === undefined || recipient.id === collector.id) return;
		let moved = world.transfer(collector.account, recipient.account, amount, "revenue-sharing");
		serviceArrears(world, recipient.id, moved);
	};
	for (let { to, share } of rule.primary) {
		let amount = roundCentavos(pool * share);
		if (world.data.governments[to] !== undefined) {
			pay(to, amount);
			continue;
		}
		for (let split of rule.secondary ?? []) {
			if (split.from === to) pay(split.to, roundCentavos(amount * split.coefficient));
		}
	}
}

/** Whether any of `rules` pays `government` a share, directly or through a named pool. */
export function receivesSharing(
	rules: ReadonlyArray<RevenueSharingRule>,
	government: string,
): boolean {
	return rules.some(
		(rule) =>
			rule.primary.some(({ to }) => to === government) ||
			(rule.secondary ?? []).some(({ to }) => to === government),
	);
}
