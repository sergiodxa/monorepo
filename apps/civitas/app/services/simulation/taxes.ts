/**
 * Taxes by kind and by the government that levies them: every government holding the taxation
 * power and levying a kind over a territory collects it there, at its own rate, so a national and
 * a local tax on the same base stack. Which kinds each government levies is constitutional data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Government, TaxKind, WorldState } from "./types";
import type { World } from "./world";

import { roundCentavos } from "./money";

/** The highest tax rate any government may set, as a fraction. */
export const MAX_TAX_RATE = 0.5;

/** The ledger reason each kind of tax is booked under. */
export const TAX_REASONS: Readonly<Record<TaxKind, string>> = {
	income: "income-tax",
	business: "business-tax",
	property: "property-tax",
};

/**
 * The governments that levy `kind` over `territory`, innermost first: the territory's own
 * government, then each enclosing one, as long as it holds the taxation power.
 */
export function levyingGovernments(
	state: Pick<WorldState, "governments" | "territories">,
	territory: string,
	kind: TaxKind,
): Government[] {
	let levying: Government[] = [];
	let current: string | null = territory;
	while (current !== null) {
		for (let government of Object.values(state.governments)) {
			if (government.jurisdiction !== current) continue;
			if (!government.powers.includes("taxation") || !government.levies.includes(kind)) continue;
			levying.push(government);
		}
		current = state.territories[current]?.parent ?? null;
	}
	return levying;
}

/**
 * The rate `kind` is collected at over `territory`: every levying government's rate added, so a
 * household budgets for the tax it pays whichever government collects it.
 */
export function levyRate(
	state: Pick<WorldState, "governments" | "territories">,
	territory: string,
	kind: TaxKind,
): number {
	return levyingGovernments(state, territory, kind).reduce(
		(sum, government) => sum + government.taxRates[kind],
		0,
	);
}

/** The ledger reason each kind of tax collected outside the playable city is booked under. */
export const REGIONAL_TAX_REASONS: Readonly<Record<TaxKind, string>> = {
	income: "regional-income-tax",
	business: "regional-business-tax",
	property: "regional-property-tax",
};

/**
 * Collects `kind` on `base` centavos from `payer` for every government levying it over
 * `territory`, innermost first, and returns what was paid; a payer short of money pays what it
 * has. Taxes collected outside the playable city are booked apart, so revenue sharing pools
 * only what was collected in the city.
 */
export function collectTax(
	world: World,
	payer: string,
	base: number,
	kind: TaxKind,
	territory: string = world.municipality,
): number {
	let reason = territory === world.municipality ? TAX_REASONS[kind] : REGIONAL_TAX_REASONS[kind];
	let paid = 0;
	for (let government of levyingGovernments(world.data, territory, kind)) {
		let tax = roundCentavos(base * government.taxRates[kind]);
		paid += world.transfer(payer, government.account, tax, reason);
	}
	return paid;
}
