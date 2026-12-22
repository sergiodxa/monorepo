/**
 * Opposition bills: in a game played with `opposition: "proposes"`, an opposition bloc proposes a
 * one-step tax change when its trigger holds, announced a month ahead with its reason and effect,
 * withdrawn when the cause is fixed, and enacted a week after it passes unless the player vetoes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { Bill, BlocVote, Chamber } from "./legislature";
import type { TaxKind } from "./types";
import type { World } from "./world";

import { MONTH, YEAR } from "./calendar";
import { executeCommand } from "./commands";
import { RATE_STEP } from "./governance";
import { residentHousehold } from "./households";
import { fiscalEmergency, nextSession, UNJUDGED_APPROVAL } from "./legislature";
import { MAX_TAX_RATE, TAX_REASONS } from "./taxes";

/** What moves a bloc to propose: the city's accounts, or an unpopular government. */
export type TriggerKind = "deficit" | "unpopular";

/** A trigger as measured when a bill was proposed or last checked, with the line it crossed. */
export type Trigger =
	| {
			kind: "deficit";
			net: number;
			spending: number;
			reserve: number;
			reserveMonths: number;
			deficitMonths: number;
	  }
	| { kind: "unpopular"; approval: number; threshold: number; reserve: number; spending: number };

/** What an opposition bill would do each month: to revenue and to a household's disposable income, in centavos. */
export interface Effect {
	revenue: number;
	disposableIncome: number;
}

/** Months of spending in reserve under which a city in deficit is heading into the red. */
export const DEFICIT_RESERVE_MONTHS = 12;

/** The approval under which the hard opposition proposes cutting a tax. */
export const UNPOPULAR_APPROVAL = 0.4;

/** How long before its vote an opposition bill is announced. */
export const NOTICE_MINUTES = MONTH;

/** How long after an opposition bill on a tax is decided before another on it is proposed. */
export const COOLDOWN_MINUTES = YEAR;

/** The share of the seats that overrides a veto. */
export const OVERRIDE_MAJORITY = 2 / 3;

/** Opposition bills still in progress: announced, waiting to take effect, or vetoed. */
function inProgress(bill: Bill): boolean {
	if (bill.sponsor === undefined) return false;
	if (bill.status === "announced" || bill.status === "vetoed") return true;
	return bill.status === "passed" && bill.enactedAt === undefined;
}

/** Month-closes in a row with a running deficit before the moderate opposition proposes a rise. */
export const DEFICIT_CLOSES = 2;

/**
 * The trigger a bloc leaning `kind` finds in the government's accounts as recorded at the last
 * month-close, its reserve as it stands now: a running budget that leaves construction out, so a
 * city investing from a healthy surplus is never pressed, and a cut never while it is short.
 */
export function measureTrigger(
	world: World,
	government: string,
	kind: TriggerKind,
): Trigger | null {
	let fiscal = world.data.governance.fiscal[government];
	let account = world.data.governments[government]?.account;
	if (fiscal === undefined || account === undefined) return null;
	let { net, spending, deficitMonths } = fiscal;
	let reserve = world.balance(account);
	if (kind === "deficit") {
		if (deficitMonths < DEFICIT_CLOSES || reserve >= DEFICIT_RESERVE_MONTHS * spending) return null;
		return { kind, net, spending, reserve, reserveMonths: DEFICIT_RESERVE_MONTHS, deficitMonths };
	}
	let approval = world.data.opinion.governments[government]?.approval ?? UNJUDGED_APPROVAL;
	let healthy = net > 0 && reserve >= DEFICIT_RESERVE_MONTHS * spending;
	if (approval >= UNPOPULAR_APPROVAL || !healthy) return null;
	if (fiscalEmergency(world, government) !== null) return null;
	return { kind, approval, threshold: UNPOPULAR_APPROVAL, reserve, spending };
}

/** The monthly effect of moving `tax` from `from` to `to`, read from last month's receipts. */
function effectOf(
	world: World,
	government: string,
	tax: TaxKind,
	from: number,
	to: number,
): Effect {
	let account = world.data.governments[government]?.account ?? "";
	let receipts = world.data.ledger.previous[account]?.[TAX_REASONS[tax]] ?? 0;
	let revenue = from > 0 ? Math.round((receipts * (to - from)) / from) : 0;
	let household = residentHousehold(world);
	let disposableIncome =
		tax === "income" && household !== null ? -Math.round(household.wages * (to - from)) : 0;
	return { revenue, disposableIncome };
}

/**
 * Each opposition bloc's proposal for its chamber, one bill at a time: the first bloc whose
 * trigger holds proposes a half-point change to the first tax the government levies, unless a
 * bill on that tax was decided within the cooldown.
 */
function propose(world: World, chamber: Chamber): void {
	let bills = Object.values(world.data.bills).filter((bill) => bill.chamber === chamber.id);
	if (bills.some(inProgress)) return;
	let government = world.data.governments[chamber.government];
	let tax = government?.levies[0];
	if (government === undefined || tax === undefined || !government.powers.includes("taxation")) {
		return;
	}
	let recent = bills.some(
		(bill) =>
			bill.sponsor !== undefined &&
			bill.command.type === "set-tax-rate" &&
			bill.command.tax === tax &&
			world.data.time - (bill.decidedAt ?? bill.submittedAt) < COOLDOWN_MINUTES,
	);
	if (recent) return;
	for (let bloc of chamber.blocs) {
		if (bloc.id === chamber.executive || bloc.proposes === undefined) continue;
		let trigger = measureTrigger(world, government.id, bloc.proposes);
		if (trigger === null) continue;
		let from = government.taxRates[tax];
		let step = trigger.kind === "deficit" ? RATE_STEP : -RATE_STEP;
		let to = Math.round(Math.min(MAX_TAX_RATE, Math.max(0, from + step)) * 10_000) / 10_000;
		if (to === from) continue;
		let bill: Bill = {
			id: world.nextId("bill"),
			chamber: chamber.id,
			kind: "tax",
			command: { type: "set-tax-rate", actor: government.id, tax, rate: to },
			submittedAt: world.data.time,
			votesAt: nextSession(world.data.time + NOTICE_MINUTES - 1),
			status: "announced",
			sponsor: bloc.id,
			trigger,
			effect: effectOf(world, government.id, tax, from, to),
		};
		world.data.bills[bill.id] = bill;
		world.changes.push({ type: "bill", bill: structuredClone(bill) });
		return;
	}
}

/** Whether the player has sent their own bill on the tax an opposition bill changes since it was announced. */
function countered(world: World, bill: Bill): boolean {
	let command = bill.command;
	if (command.type !== "set-tax-rate") return false;
	return Object.values(world.data.bills).some(
		(other) =>
			other.sponsor === undefined &&
			other.submittedAt >= bill.submittedAt &&
			(other.status === "pending" || other.status === "passed") &&
			other.command.type === "set-tax-rate" &&
			other.command.actor === command.actor &&
			other.command.tax === command.tax,
	);
}

/**
 * The votes on an opposition bill: its sponsor for, the governing bloc against, and every other
 * opposition bloc for while the government's approval is under its threshold.
 */
export function oppositionVotes(chamber: Chamber, sponsor: string, approval: number): BlocVote[] {
	return chamber.blocs.map((bloc) => {
		if (bloc.id === sponsor)
			return { bloc: bloc.id, seats: bloc.seats, yes: true, reason: "sponsor" };
		if (bloc.id === chamber.executive) {
			return { bloc: bloc.id, seats: bloc.seats, yes: false, reason: "executive" };
		}
		let yes = approval < bloc.supportThreshold;
		return {
			bloc: bloc.id,
			seats: bloc.seats,
			yes,
			reason: yes ? "approval-short" : "approval-met",
			approval,
			threshold: bloc.supportThreshold,
		};
	});
}

/** Seats voting yes, and whether they reach `share` of the chamber, more than half meaning a strict majority. */
function tally(
	votes: BlocVote[],
	share: number,
): { yes: number; required: number; passed: boolean } {
	let seats = votes.reduce((sum, vote) => sum + vote.seats, 0);
	let yes = votes.reduce((sum, vote) => sum + (vote.yes ? vote.seats : 0), 0);
	let required = share === 1 / 2 ? Math.floor(seats / 2) + 1 : Math.ceil(seats * share);
	return { yes, required, passed: yes >= required };
}

/** Applies a carried opposition bill's command; a command the world no longer allows lapses. */
function enact(world: World, bill: Bill, status: "passed" | "overridden"): void {
	let executed = executeCommand(world, bill.command);
	if (isFailure(executed)) {
		bill.status = "lapsed";
		bill.refusal = { code: executed.error.code, reason: executed.error.reason };
		return;
	}
	bill.status = status;
	bill.enactedAt = world.data.time;
}

/**
 * The opposition's business at a session: announced bills are withdrawn once their cause is
 * fixed or the player counters, and voted when due; passed bills take effect once the veto window
 * closes; vetoed bills face their override vote; then each chamber may get a new proposal.
 */
export function holdOppositionBusiness(world: World): void {
	if (world.data.config.settings.opposition !== "proposes") return;
	if (world.data.config.settings.legislature !== "bills") return;
	let now = world.data.time;
	for (let bill of Object.values(world.data.bills)) {
		if (bill.sponsor === undefined || !inProgress(bill)) continue;
		let chamber = world.data.chambers[bill.chamber];
		if (chamber === undefined) continue;
		let approval =
			world.data.opinion.governments[chamber.government]?.approval ?? UNJUDGED_APPROVAL;
		let before = JSON.stringify(bill);
		if (bill.status === "announced" && bill.trigger !== undefined) {
			if (measureTrigger(world, chamber.government, bill.trigger.kind) === null) {
				bill.status = "withdrawn";
				bill.withdrawal = "resolved";
				bill.decidedAt = now;
			} else if (countered(world, bill)) {
				bill.status = "withdrawn";
				bill.withdrawal = "countered";
				bill.decidedAt = now;
			} else if (now >= bill.votesAt) {
				let votes = oppositionVotes(chamber, bill.sponsor, approval);
				let outcome = tally(votes, 1 / 2);
				bill.votes = votes;
				bill.tally = { yes: outcome.yes, required: outcome.required };
				bill.decidedAt = now;
				bill.status = outcome.passed ? "passed" : "failed";
				if (outcome.passed) bill.enactsAt = nextSession(now);
			}
		} else if (bill.status === "passed" && bill.enactsAt !== undefined && now >= bill.enactsAt) {
			enact(world, bill, "passed");
		} else if (
			bill.status === "vetoed" &&
			bill.overrideVotesAt !== undefined &&
			now >= bill.overrideVotesAt
		) {
			let votes = oppositionVotes(chamber, bill.sponsor, approval);
			let outcome = tally(votes, OVERRIDE_MAJORITY);
			bill.override = { votes, yes: outcome.yes, required: outcome.required };
			if (outcome.passed) enact(world, bill, "overridden");
			else bill.status = "sustained";
		}
		if (JSON.stringify(bill) !== before)
			world.changes.push({ type: "bill", bill: structuredClone(bill) });
	}
	for (let chamber of Object.values(world.data.chambers)) propose(world, chamber);
}
