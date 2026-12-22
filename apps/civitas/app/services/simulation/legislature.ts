/**
 * Chambers and bills: in a game played with `legislature: "bills"`, the player's tax rates,
 * laws and borrowing go to the government's chamber, whose blocs vote on them at the weekly
 * session by a rule the page explains, and a passed bill takes effect as the command it carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Command, CommandPlan, RejectionCode } from "./commands";
import type { Demand } from "./demands";
import type { Elections } from "./elections";
import type { Point } from "./geometry";
import type { Message } from "./messages";
import type { Effect, Trigger, TriggerKind } from "./opposition";
import type { World } from "./world";

import { WEEK, YEAR } from "./calendar";
import { CommandRejected, executeCommand, planCommand } from "./commands";
import { fiscalState } from "./governance";
import { message } from "./messages";
import { POLICIES } from "./policies";

/** What a bill enacts, which fixes the majority it needs. */
export type BillKind = "tax" | "law" | "borrowing" | "constitutional";

/** A group of seats that votes as one. */
export interface Bloc {
	id: string;
	seats: number;
	/** The executive's approval at or above which this bloc supports its bills. */
	supportThreshold: number;
	/** Whether the bloc backs tax and borrowing bills, at any approval, in a fiscal emergency. */
	emergencySupport?: boolean;
	/** What moves the bloc to propose bills of its own, in a game where the opposition proposes. */
	proposes?: TriggerKind;
}

/** The body that votes the bills of one government. */
export interface Chamber {
	id: string;
	government: string;
	/** The bloc of the government's executive, which votes for every bill it sends. */
	executive: string;
	/** The bloc whose vote breaks a tie. */
	chair: string;
	blocs: Bloc[];
	/** When and how its seats are renewed; a chamber without it keeps its seats for good. */
	elections?: Elections;
}

/** Why a bloc voted as it did. */
export type VoteReason =
	| "executive"
	| "approval-met"
	| "approval-short"
	| "fiscal-emergency"
	| "sponsor";

/**
 * A treasury running out: its reserves cover under `EMERGENCY_RESERVE_MONTHS` of last month's
 * spending and last month took in no more than it paid out. Figures in centavos.
 */
export interface FiscalEmergency {
	reserve: number;
	spending: number;
	net: number;
}

/** One bloc's vote on a bill, with the figures an opposition bloc compared. */
export interface BlocVote {
	bloc: string;
	seats: number;
	yes: boolean;
	reason: VoteReason;
	approval?: number;
	threshold?: number;
	/** The treasury figures a bloc backing an emergency bill read. */
	emergency?: FiscalEmergency;
}

/**
 * A command waiting for, or decided by, a chamber's vote. A passed bill whose command the world
 * no longer allows lapses with the refusal the command would get.
 */
export interface Bill {
	id: string;
	chamber: string;
	kind: BillKind;
	command: Command;
	submittedAt: number;
	/** The session that votes, or voted, the bill. */
	votesAt: number;
	status:
		| "pending"
		| "announced"
		| "passed"
		| "failed"
		| "lapsed"
		| "withdrawn"
		| "vetoed"
		| "sustained"
		| "overridden";
	/** The opposition bloc that proposed it; the executive's own bills have none. */
	sponsor?: string;
	/** Why the sponsor proposed it, as measured; the bill is withdrawn once it no longer holds. */
	trigger?: Trigger;
	/** What the bill would do each month, estimated when it was proposed. */
	effect?: Effect;
	/** Why an announced bill never reached its vote. */
	withdrawal?: "resolved" | "countered";
	/** When a passed opposition bill takes effect, unless vetoed before then. */
	enactsAt?: number;
	enactedAt?: number;
	vetoedAt?: number;
	/** The session that votes to override the veto, by two thirds of the seats. */
	overrideVotesAt?: number;
	override?: { votes: BlocVote[]; yes: number; required: number };
	votes?: BlocVote[];
	/** Seats voting yes, and the seats a yes needs. */
	tally?: { yes: number; required: number };
	/** Set when the chair's bloc decided a tied vote. */
	tieBroken?: true;
	decidedAt?: number;
	/** For a failed or lapsed bill: it may be sent again at once, to the session at this minute. */
	nextVoteAt?: number;
	refusal?: { code: RejectionCode; reason: Message };
	/** For a building the opposition demands: its site, cost, set-aside and how it ended. */
	demand?: Demand;
	/** For a policy the opposition carried: until when changing it needs a vote. */
	fixedUntil?: number;
}

/** What a submitted command did: applied at once, or sent to a chamber as `bill`. */
export interface Submission {
	cost: number;
	tiles: Point[];
	bill?: string;
}

/** The share of the chamber's seats a yes needs, by kind: more than half, or two thirds. */
export const MAJORITY: Readonly<Record<BillKind, number>> = {
	tax: 1 / 2,
	law: 1 / 2,
	borrowing: 1 / 2,
	constitutional: 2 / 3,
};

/** The executive's approval before residents first judge it: an outcome that meets expectations. */
export const UNJUDGED_APPROVAL = 0.5;

/** How long a decided bill stays on record for the page; a law fixing a policy stays while it does. */
export const BILL_RECORD_MINUTES = YEAR;

/** The chamber that votes `government`'s bills, or undefined when it answers to none. */
export function chamberOf(world: World, government: string): Chamber | undefined {
	return Object.values(world.data.chambers).find((chamber) => chamber.government === government);
}

/**
 * Whether an opposition law fixes `government`'s policy on `key` today, so changing it, even by
 * decree, takes a vote of the chamber until the law's year is out.
 */
export function fixedByLaw(world: World, government: string, key: string): boolean {
	return Object.values(world.data.bills).some(
		(bill) =>
			bill.fixedUntil !== undefined &&
			bill.fixedUntil > world.data.time &&
			bill.command.type === "enact-policy" &&
			bill.command.actor === government &&
			POLICIES[bill.command.policy]?.key === key,
	);
}

/**
 * The kind of bill a command becomes, or null when the executive applies it alone: tax rates,
 * borrowing, enacting or repealing a policy whose enactment is a law or a constitutional reform,
 * and changing a policy an opposition law fixes.
 */
export function billKind(world: World, command: Command): BillKind | null {
	if (command.type === "set-tax-rate") return "tax";
	if (command.type === "borrow") return "borrowing";
	let policy = (() => {
		if (command.type === "enact-policy") return POLICIES[command.policy];
		if (command.type !== "repeal-policy") return undefined;
		let enacted = world.data.governments[command.actor]?.policies[command.key];
		return enacted === undefined ? undefined : POLICIES[enacted.policy];
	})();
	if (policy === undefined) return null;
	if (policy.enactment === "decree") {
		return fixedByLaw(world, command.actor, policy.key) ? "law" : null;
	}
	return policy.enactment;
}

/**
 * The player's way to act: a command the actor's chamber must vote becomes a pending bill once
 * it would be accepted today, and any other command applies at once. A bill identical to one
 * still pending is refused, so a command waits for one vote at a time.
 */
export function submitCommand(world: World, command: Command): Result<Submission, CommandRejected> {
	let chamber = chamberOf(world, command.actor);
	let kind = billKind(world, command);
	if (
		world.data.config.settings.legislature !== "bills" ||
		chamber === undefined ||
		kind === null
	) {
		let executed = executeCommand(world, command);
		if (isFailure(executed)) return executed;
		return success(receipt(executed.data));
	}
	let planned = planCommand(world, command);
	if (isFailure(planned)) return planned;
	let wording = JSON.stringify(command);
	let pending = Object.values(world.data.bills).find(
		(bill) => bill.status === "pending" && JSON.stringify(bill.command) === wording,
	);
	if (pending !== undefined) {
		return failure(
			new CommandRejected(
				"bill-pending",
				message("command.bill-pending", { government: command.actor, bill: pending.id }),
			),
		);
	}
	let bill: Bill = {
		id: world.nextId("bill"),
		chamber: chamber.id,
		kind,
		command: structuredClone(command),
		submittedAt: world.data.time,
		votesAt: nextSession(world.data.time),
		status: "pending",
	};
	world.data.bills[bill.id] = bill;
	world.changes.push({ type: "bill", bill: structuredClone(bill) });
	return success({ cost: 0, tiles: planned.data.tiles, bill: bill.id });
}

/** The first weekly session after `time`, when a bill sent then is voted. */
export function nextSession(time: number): number {
	return (Math.floor(time / WEEK) + 1) * WEEK;
}

/**
 * The government's fiscal emergency, or null when its treasury is unbounded or holds enough:
 * read from last month's budget, financing left out, so a loan alone never ends one.
 */
export function fiscalEmergency(world: World, government: string): FiscalEmergency | null {
	let fiscal = fiscalState(world, government);
	if (fiscal === null || !fiscal.emergency) return null;
	return { reserve: fiscal.reserve, spending: fiscal.spending, net: fiscal.net };
}

/** A plan's receipt for the page, with the step that applied it left behind. */
function receipt(plan: CommandPlan): Submission {
	return { cost: plan.cost, tiles: plan.tiles };
}

/**
 * Each bloc's vote: the executive's bloc for, an opposition bloc for when the executive's
 * approval reaches its threshold, and a bloc that backs emergencies for a tax or borrowing bill
 * while the government is in one, so a city short of money can always raise it.
 */
export function votesOn(
	chamber: Chamber,
	approval: number,
	kind: BillKind = "law",
	emergency: FiscalEmergency | null = null,
): BlocVote[] {
	return chamber.blocs.map((bloc) => {
		if (bloc.id === chamber.executive) {
			return { bloc: bloc.id, seats: bloc.seats, yes: true, reason: "executive" };
		}
		let yes = approval >= bloc.supportThreshold;
		let raisesMoney = kind === "tax" || kind === "borrowing";
		if (!yes && raisesMoney && emergency !== null && bloc.emergencySupport === true) {
			return {
				bloc: bloc.id,
				seats: bloc.seats,
				yes: true,
				reason: "fiscal-emergency",
				approval,
				threshold: bloc.supportThreshold,
				emergency,
			};
		}
		return {
			bloc: bloc.id,
			seats: bloc.seats,
			yes,
			reason: yes ? "approval-met" : "approval-short",
			approval,
			threshold: bloc.supportThreshold,
		};
	});
}

/**
 * Whether the votes carry a bill of `kind`: a yes needs more than the majority's share of the
 * seats, two thirds being enough for a reform, and when the seats split evenly the chair's bloc
 * decides.
 */
export function carries(
	chamber: Chamber,
	kind: BillKind,
	votes: BlocVote[],
): { passed: boolean; yes: number; required: number; tieBroken: boolean } {
	let seats = votes.reduce((sum, vote) => sum + vote.seats, 0);
	let yes = votes.reduce((sum, vote) => sum + (vote.yes ? vote.seats : 0), 0);
	let required =
		kind === "constitutional"
			? Math.ceil(seats * MAJORITY[kind])
			: Math.floor(seats * MAJORITY[kind]) + 1;
	if (kind !== "constitutional" && yes * 2 === seats) {
		let chair = votes.find((vote) => vote.bloc === chamber.chair);
		return { passed: chair?.yes ?? false, yes, required, tieBroken: true };
	}
	return { passed: yes >= required, yes, required, tieBroken: false };
}

/**
 * A chamber session: every pending bill is voted once, in the order it was sent, and a passed
 * bill applies its command as the executive would. Bills decided over a year ago leave the record.
 */
export function holdSession(world: World): void {
	for (let bill of Object.values(world.data.bills)) {
		if (bill.status !== "pending") continue;
		let chamber = world.data.chambers[bill.chamber];
		if (chamber === undefined) continue;
		let approval =
			world.data.opinion.governments[chamber.government]?.approval ?? UNJUDGED_APPROVAL;
		let emergency = fiscalEmergency(world, chamber.government);
		let votes = votesOn(chamber, approval, bill.kind, emergency);
		let outcome = carries(chamber, bill.kind, votes);
		bill.votes = votes;
		bill.tally = { yes: outcome.yes, required: outcome.required };
		if (outcome.tieBroken) bill.tieBroken = true;
		bill.decidedAt = world.data.time;
		bill.status = outcome.passed ? "passed" : "failed";
		if (outcome.passed) {
			let executed = executeCommand(world, bill.command);
			if (isFailure(executed)) {
				bill.status = "lapsed";
				bill.refusal = { code: executed.error.code, reason: executed.error.reason };
			}
		}
		if (bill.status !== "passed") bill.nextVoteAt = nextSession(world.data.time);
		world.changes.push({ type: "bill", bill: structuredClone(bill) });
	}
	for (let [id, bill] of Object.entries(world.data.bills)) {
		let kept = bill.fixedUntil !== undefined && bill.fixedUntil > world.data.time;
		if (
			!kept &&
			bill.decidedAt !== undefined &&
			world.data.time - bill.decidedAt > BILL_RECORD_MINUTES
		) {
			delete world.data.bills[id];
			world.changes.push({ type: "bill-removed", id });
		}
	}
}
