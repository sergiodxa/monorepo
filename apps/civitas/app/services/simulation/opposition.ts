/**
 * Opposition bills: in a game played with `opposition: "proposes"`, an opposition bloc proposes a
 * one-step tax change, a building for an underserved service or full maintenance when its trigger
 * holds, announced a month ahead, withdrawn once the cause is fixed, and enacted unless vetoed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { DemandService } from "./demands";
import type { Bill, BlocVote, Chamber } from "./legislature";
import type { TaxKind } from "./types";
import type { World } from "./world";

import { MONTH, YEAR } from "./calendar";
import { executeCommand } from "./commands";
import {
	DEMAND_UNSERVED_SHARE,
	demandMet,
	demandResolved,
	FIXED_MINUTES,
	FULL_MAINTENANCE,
	measureDemand,
	measureNeglect,
	NEGLECT_SHARE,
	neglectResolved,
	proposeSite,
	releaseSetAside,
	setAside,
} from "./demands";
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
	| { kind: "unpopular"; approval: number; threshold: number; reserve: number; spending: number }
	| {
			kind: "unserved";
			service: DemandService;
			unserved: number;
			total: number;
			threshold: number;
			months: number;
			reserve: number;
	  }
	| { kind: "neglect"; paid: number; needed: number; threshold: number; months: number };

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

/**
 * Opposition bills still in progress: announced, waiting to take effect, vetoed, or a demanded
 * building whose money is set aside and not yet spent.
 */
function inProgress(bill: Bill): boolean {
	if (bill.sponsor === undefined) return false;
	if (bill.status === "announced" || bill.status === "vetoed") return true;
	return (bill.status === "passed" || bill.status === "overridden") && bill.enactedAt === undefined;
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
 * The opposition's proposal for its chamber, one bill at a time: a tax change first, then a
 * building for an underserved service, then full maintenance after long neglect.
 */
function propose(world: World, chamber: Chamber): void {
	let bills = Object.values(world.data.bills).filter((bill) => bill.chamber === chamber.id);
	if (bills.some(inProgress)) return;
	if (proposeTax(world, chamber, bills)) return;
	if (proposeDemand(world, chamber, bills)) return;
	proposeMaintenance(world, chamber, bills);
}

/** Whether `bill` is an opposition bill decided, or proposed, within the cooldown. */
function recent(world: World, bill: Bill): boolean {
	return (
		bill.sponsor !== undefined &&
		world.data.time - (bill.decidedAt ?? bill.submittedAt) < COOLDOWN_MINUTES
	);
}

/** The first opposition bloc that proposes bills of its own, which sponsors demands. */
function demandingBloc(chamber: Chamber) {
	return chamber.blocs.find((bloc) => bloc.id !== chamber.executive && bloc.proposes !== undefined);
}

/** Records a new opposition bill and reports it. */
function announce(world: World, bill: Bill): void {
	world.data.bills[bill.id] = bill;
	world.changes.push({ type: "bill", bill: structuredClone(bill) });
}

/**
 * A building for the first service left underserved for months that the city can pay for,
 * unless a demand for that service was decided within the cooldown. Whether one was proposed.
 */
function proposeDemand(world: World, chamber: Chamber, bills: Bill[]): boolean {
	let bloc = demandingBloc(chamber);
	if (bloc === undefined) return false;
	let measured = measureDemand(world, chamber, (service) =>
		bills.some((bill) => recent(world, bill) && bill.demand?.service === service),
	);
	if (measured === null) return false;
	announce(world, {
		id: world.nextId("bill"),
		chamber: chamber.id,
		kind: "law",
		command: measured.command,
		submittedAt: world.data.time,
		votesAt: nextSession(world.data.time + NOTICE_MINUTES - 1),
		status: "announced",
		sponsor: bloc.id,
		trigger: {
			kind: "unserved",
			service: measured.service,
			unserved: measured.unserved,
			total: measured.total,
			threshold: DEMAND_UNSERVED_SHARE,
			months: measured.months,
			reserve: measured.reserve,
		},
		effect: { revenue: -measured.upkeep, disposableIncome: 0 },
		demand: measured.demand,
	});
	return true;
}

/**
 * A law funding all maintenance once the government's own budget has left assets neglected
 * for months, unless one was decided within the cooldown. Whether one was proposed.
 */
function proposeMaintenance(world: World, chamber: Chamber, bills: Bill[]): boolean {
	let bloc = demandingBloc(chamber);
	let government = world.data.governments[chamber.government];
	if (bloc === undefined || government === undefined) return false;
	if (!government.powers.includes("public-spending")) return false;
	if (bills.some((bill) => recent(world, bill) && bill.trigger?.kind === "neglect")) return false;
	let neglect = measureNeglect(world, government.id);
	if (neglect === null) return false;
	announce(world, {
		id: world.nextId("bill"),
		chamber: chamber.id,
		kind: "law",
		command: { type: "enact-policy", actor: government.id, policy: FULL_MAINTENANCE },
		submittedAt: world.data.time,
		votesAt: nextSession(world.data.time + NOTICE_MINUTES - 1),
		status: "announced",
		sponsor: bloc.id,
		trigger: { kind: "neglect", threshold: NEGLECT_SHARE, ...neglect },
		effect: { revenue: -(neglect.needed - neglect.paid), disposableIncome: 0 },
	});
	return true;
}

/**
 * A half-point change to the first tax the government levies, from the first bloc whose
 * trigger holds, unless a bill on that tax was decided within the cooldown. Whether one was.
 */
function proposeTax(world: World, chamber: Chamber, bills: Bill[]): boolean {
	let government = world.data.governments[chamber.government];
	let tax = government?.levies[0];
	if (government === undefined || tax === undefined || !government.powers.includes("taxation")) {
		return false;
	}
	let taxed = bills.some(
		(bill) =>
			recent(world, bill) && bill.command.type === "set-tax-rate" && bill.command.tax === tax,
	);
	if (taxed) return false;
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
		announce(world, bill);
		return true;
	}
	return false;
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

/**
 * Applies a carried opposition bill's command; a command the world no longer allows lapses. A
 * demanded building has its cost set aside instead, and a maintenance law stays fixed a year.
 */
function enact(world: World, bill: Bill, status: "passed" | "overridden"): void {
	let government = world.data.chambers[bill.chamber]?.government;
	if (bill.demand !== undefined && government !== undefined) {
		bill.status = status;
		delete bill.enactsAt;
		setAside(world, government, bill.demand);
		return;
	}
	let executed = executeCommand(world, bill.command);
	if (isFailure(executed)) {
		bill.status = "lapsed";
		bill.refusal = { code: executed.error.code, reason: executed.error.reason };
		return;
	}
	bill.status = status;
	bill.enactedAt = world.data.time;
	if (bill.trigger?.kind === "neglect") bill.fixedUntil = world.data.time + FIXED_MINUTES;
}

/**
 * A demanded building in its grace period: met once the player has added the capacity it asked
 * for, its money returned; otherwise, when the period ends, built at its site, or at the nearest
 * site the rules accept now, with the money set aside.
 */
function settleDemand(world: World, bill: Bill, government: string): void {
	let demand = bill.demand;
	if (demand === undefined || demand.buildsAt === undefined) return;
	let unserved = bill.trigger?.kind === "unserved" ? bill.trigger.unserved : demand.capacity;
	if (demandMet(world, demand, unserved)) {
		releaseSetAside(world, government, demand);
		demand.settled = "met";
		bill.enactedAt = world.data.time;
		return;
	}
	if (world.data.time < demand.buildsAt) return;
	releaseSetAside(world, government, demand);
	let executed = executeCommand(world, bill.command);
	if (isFailure(executed)) {
		let site = proposeSite(world, government, demand.building);
		if (site !== null) {
			bill.command = site.command;
			demand.site = { x: site.command.x, y: site.command.y };
			executed = executeCommand(world, bill.command);
		}
	}
	if (isFailure(executed)) {
		bill.status = "lapsed";
		bill.refusal = { code: executed.error.code, reason: executed.error.reason };
		return;
	}
	demand.settled = "built";
	bill.enactedAt = world.data.time;
}

/** Whether the cause an announced opposition bill was proposed for no longer holds. */
function resolved(world: World, bill: Bill, government: string): boolean {
	let trigger = bill.trigger;
	if (trigger === undefined) return false;
	if (trigger.kind === "unserved") return demandResolved(world, trigger.service);
	if (trigger.kind === "neglect") return neglectResolved(world, government);
	return measureTrigger(world, government, trigger.kind) === null;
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
		if (bill.demand?.buildsAt !== undefined) {
			settleDemand(world, bill, chamber.government);
		} else if (bill.status === "announced" && bill.trigger !== undefined) {
			if (resolved(world, bill, chamber.government)) {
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
