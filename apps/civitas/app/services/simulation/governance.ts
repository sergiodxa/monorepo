/**
 * Rule-based simulated governments: each month every government the player does not control
 * checks a few explainable rules against the month just closed and acts as a player could,
 * setting a tax rate or enacting a policy. Each decision is recorded with the figures behind it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Building, Government } from "./types";
import type { World } from "./world";

import { controlledGovernments } from "./control";
import { CENTAVOS_PER_UNIT } from "./money";
import { POLICIES, policyFor, resolveParameters } from "./policies";
import { collegePayer } from "./systems/higher-education";
import { MAX_TAX_RATE } from "./taxes";
import { runningCost } from "./wages";

/** What a simulated government did, and the measurement against the threshold that moved it. */
export interface Decision {
	at: number;
	government: string;
	rule: "balance-budget" | "tariff-relief";
	action:
		| { kind: "tax-rate"; tax: "income" | "business"; from: number; to: number }
		| { kind: "enact-policy"; policy: string }
		| { kind: "repeal-policy"; policy: string };
	measured: number;
	threshold: number;
}

/** Each government's run of deficit (negative) or surplus (positive) months, and the decisions. */
export interface Governance {
	streaks: Record<string, number>;
	/** The most recent decisions, oldest first, at most `DECISIONS_KEPT`. */
	decisions: Decision[];
	/** Each government with a bounded treasury, as its accounts stood when the last month closed. */
	fiscal: Record<string, FiscalState>;
}

/**
 * A government's accounts when a month closes, in centavos: what it took in less what it paid
 * out and what it paid out that month (financing excluded), what it holds in reserve, and how
 * many months of that spending the reserve covers, null when it spent nothing.
 */
export interface FiscalState {
	net: number;
	spending: number;
	/** Paid out for construction, renovation, earthworks and surveys, left out of `net` and `spending`. */
	capital: number;
	reserve: number;
	reserveMonths: number | null;
	/** Month-closes in a row, this one included, whose running budget was in deficit. */
	deficitMonths: number;
	/**
	 * Reserves under `EMERGENCY_RESERVE_MONTHS` of running spending (`RECOVERED_RESERVE_MONTHS` to
	 * leave one), unless a year of the running surplus would rebuild them past the first.
	 */
	emergency: boolean;
}

/** Months of running spending under which a treasury enters a fiscal emergency. */
export const EMERGENCY_RESERVE_MONTHS = 3;

/** Months of running spending a treasury in emergency must rebuild to leave it. */
export const RECOVERED_RESERVE_MONTHS = 4;

/** Months over which a running surplus that rebuilds the reserve keeps a treasury out of emergency. */
export const RECOVERY_MONTHS = 12;

/** Paying for new or renewed assets: left out of the running budget, like financing. */
const CAPITAL: ReadonlySet<string> = new Set([
	"construction",
	"renovation",
	"earthworks",
	"dredging",
	"survey",
	"co-funding",
	"right-of-way",
	"land-purchase",
	"land-cession",
]);

/** Months of deficit in a row before a government raises a tax. */
export const DEFICIT_MONTHS = 3;

/** Months of surplus in a row, with reserves above `RESERVE_MONTHS`, before it lowers one. */
export const SURPLUS_MONTHS = 6;

/** Months of the last month's spending a government keeps in reserve before cutting taxes. */
export const RESERVE_MONTHS = 12;

/** How far a budget decision moves a tax rate. */
export const RATE_STEP = 0.005;

/** Share of household wages spent on utility bills above which tariff relief is enacted. */
export const TARIFF_BURDEN_LIMIT = 0.1;

/** Share below which a government repeals the relief it enacted. */
export const TARIFF_BURDEN_EASED = 0.05;

/** Decisions kept in the save for the page to list. */
export const DECISIONS_KEPT = 24;

/**
 * Ledger reasons that are borrowing, its repayment, or money a government moves between its own
 * accounts, which the budget rule leaves out.
 */
const FINANCING: ReadonlySet<string> = new Set([
	"loan-disbursement",
	"principal",
	"founding-reserve",
	"set-aside",
	"set-aside-returned",
]);

/**
 * An account's budget in the month just closed, in centavos: what it took in less what it paid
 * out, and what it paid out, with borrowing, repayments, founding reserves and set-asides left out.
 */
export function lastMonthBudget(world: World, account: string): { net: number; spending: number } {
	let lines = Object.entries(world.data.ledger.previous[account] ?? {}).filter(
		([reason]) => !FINANCING.has(reason),
	);
	let net = lines.reduce((sum, [, amount]) => sum + amount, 0);
	let spending = lines.reduce((sum, [, amount]) => sum - Math.min(0, amount), 0);
	return { net, spending };
}

/**
 * What the month just closed left over for running costs, in centavos: its budget with what it
 * paid for new and renewed assets added back, since that spending ends when the works do.
 */
export function lastMonthRunningSurplus(world: World, account: string): number {
	let { net } = lastMonthBudget(world, account);
	let capital = Object.entries(world.data.ledger.previous[account] ?? {})
		.filter(([reason]) => CAPITAL.has(reason))
		.reduce((sum, [, amount]) => sum - Math.min(0, amount), 0);
	return net + capital;
}

/**
 * Records a player's building that opens costing more a month than last month's running surplus
 * left, so the treasury advisor warns the month it opens: the card shows its upkeep, while its
 * staff's wages often make up most of what it costs. A college another government funds costs nothing.
 */
export function noteOpening(world: World, building: Building): void {
	let government = world.data.governments[world.data.player.government];
	if (government === undefined || building.owner !== government.account) return;
	let running = runningCost(world, building.type);
	if (running === null) return;
	let payer = collegePayer(world, building.type);
	let cost = typeof payer === "string" ? 0 : running.upkeep + running.wages;
	let surplus = lastMonthRunningSurplus(world, government.account) / CENTAVOS_PER_UNIT;
	if (cost <= 0 || cost <= surplus) return;
	let opening = { building: building.type, cost: Math.round(cost), surplus: Math.round(surplus) };
	world.report("openings", [...world.diagnostics.openings, opening]);
}

/**
 * A government's running accounts now, judged against the state recorded at the last month-close,
 * which sets the bar to leave an emergency and the deficit run this month extends; null for an
 * unbounded treasury.
 */
export function fiscalState(world: World, government: string): FiscalState | null {
	let account = world.data.governments[government]?.account;
	if (account === undefined || world.data.accounts[account]?.unbounded !== false) return null;
	let previous = world.data.governance.fiscal[government];
	let net = 0;
	let spending = 0;
	let capital = 0;
	for (let [reason, amount] of Object.entries(world.data.ledger.previous[account] ?? {})) {
		if (FINANCING.has(reason)) continue;
		if (CAPITAL.has(reason)) capital -= Math.min(0, amount);
		else {
			net += amount;
			spending -= Math.min(0, amount);
		}
	}
	let reserve = world.balance(account);
	let reserveMonths = spending === 0 ? null : reserve / spending;
	let deficitMonths = net < 0 ? (previous?.deficitMonths ?? 0) + 1 : 0;
	let bar = previous?.emergency === true ? RECOVERED_RESERVE_MONTHS : EMERGENCY_RESERVE_MONTHS;
	let rebuilds = net > 0 && reserve + RECOVERY_MONTHS * net >= EMERGENCY_RESERVE_MONTHS * spending;
	let emergency = reserve < bar * spending && !rebuilds;
	return { net, spending, capital, reserve, reserveMonths, deficitMonths, emergency };
}

/** Records every bounded government's accounts as the month closes, for advisors and the player. */
export function recordFiscalStates(world: World): void {
	for (let id of Object.keys(world.data.governments).sort()) {
		let fiscal = fiscalState(world, id);
		if (fiscal === null) continue;
		world.data.governance.fiscal[id] = fiscal;
		world.changes.push({ type: "fiscal", government: id, fiscal: { ...fiscal } });
	}
}

/**
 * The balance-budget rule for a government with a bounded treasury: three deficit months in a
 * row raise a levied tax by one step, and six surplus months with a year of spending in reserve
 * lower one, measured on the budget `lastMonthBudget` reads.
 */
function balanceBudget(world: World, government: Government, streaks: Governance["streaks"]) {
	if (world.data.accounts[government.account]?.unbounded !== false) return null;
	let tax = government.levies[0];
	if (tax === undefined || !government.powers.includes("taxation")) return null;
	let { net, spending } = lastMonthBudget(world, government.account);
	let streak = streaks[government.id] ?? 0;
	if (net < 0) streak = Math.min(streak, 0) - 1;
	else if (net > 0) streak = Math.max(streak, 0) + 1;
	else streak = 0;
	streaks[government.id] = streak;
	let from = government.taxRates[tax];
	let reserve = world.balance(government.account);
	let to = from;
	let threshold = 0;
	if (streak <= -DEFICIT_MONTHS) {
		to = Math.min(MAX_TAX_RATE, from + RATE_STEP);
		threshold = -DEFICIT_MONTHS;
	} else if (streak >= SURPLUS_MONTHS && reserve > RESERVE_MONTHS * spending) {
		to = Math.max(0, from - RATE_STEP);
		threshold = SURPLUS_MONTHS;
	}
	to = Math.round(to * 10_000) / 10_000;
	if (to === from) return null;
	streaks[government.id] = 0;
	government.taxRates[tax] = to;
	return {
		rule: "balance-budget" as const,
		action: { kind: "tax-rate" as const, tax, from, to },
		measured: streak,
		threshold,
	};
}

/**
 * The tariff-relief rule for a government holding the infrastructure power over the city:
 * when utility bills take more than a tenth of household wages it enacts a cross-subsidy that
 * halves the households' tariff, and repeals the relief it enacted once they take under a
 * twentieth. A tariff policy enacted by someone else is left alone.
 */
function tariffRelief(world: World, government: Government) {
	if (!government.powers.includes("infrastructure")) return null;
	let territory = world.municipality;
	let encloses = false;
	for (let current: string | null = territory; current !== null;) {
		if (current === government.jurisdiction) encloses = true;
		current = world.data.territories[current]?.parent ?? null;
	}
	if (!encloses) return null;
	let households = world.data.ledger.previous[world.data.city.households] ?? {};
	let wages = (households.wages ?? 0) + (households["regional-wages"] ?? 0);
	if (wages <= 0) return null;
	let bills = -((households.electricity ?? 0) + (households.water ?? 0));
	let burden = bills / wages;
	let relief = "utility-tariffs/cross-subsidy";
	let ownPolicy = government.policies["utility-tariffs"]?.policy;
	if (ownPolicy === undefined && burden > TARIFF_BURDEN_LIMIT) {
		if (policyFor(world.data, territory, "utility-tariffs") !== null) return null;
		let definition = POLICIES[relief];
		if (definition === undefined) return null;
		let resolved = resolveParameters(definition, { householdShare: 0.5 });
		if (!("parameters" in resolved)) return null;
		government.policies["utility-tariffs"] = {
			policy: relief,
			parameters: resolved.parameters,
			enactedAt: world.data.time,
		};
		let action = { kind: "enact-policy" as const, policy: relief };
		return {
			rule: "tariff-relief" as const,
			action,
			measured: burden,
			threshold: TARIFF_BURDEN_LIMIT,
		};
	}
	if (ownPolicy === relief && burden < TARIFF_BURDEN_EASED) {
		delete government.policies["utility-tariffs"];
		let action = { kind: "repeal-policy" as const, policy: relief };
		return {
			rule: "tariff-relief" as const,
			action,
			measured: burden,
			threshold: TARIFF_BURDEN_EASED,
		};
	}
	return null;
}

/**
 * Runs every rule for every government the player does not control, in id order, records each
 * decision and sends the changed government and the decision to the page.
 */
export function governSimulated(world: World): void {
	let controlled = new Set(controlledGovernments(world.data));
	let governance = world.data.governance;
	let ids = Object.keys(world.data.governments).sort();
	for (let id of ids) {
		let government = world.data.governments[id];
		if (government === undefined || controlled.has(id)) continue;
		for (let outcome of [
			balanceBudget(world, government, governance.streaks),
			tariffRelief(world, government),
		]) {
			if (outcome === null) continue;
			let decision: Decision = { at: world.data.time, government: id, ...outcome };
			governance.decisions.push(decision);
			if (governance.decisions.length > DECISIONS_KEPT) governance.decisions.shift();
			world.changes.push({ type: "government", government: structuredClone(government) });
			world.changes.push({ type: "decision", decision: structuredClone(decision) });
		}
	}
}
