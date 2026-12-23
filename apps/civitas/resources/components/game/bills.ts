/**
 * The player's legislature as the page tells it: which bills wait for a vote, what the opposition
 * proposes and why, how each bloc voted and why, and the next election. Every verdict is the
 * engine's; the page only words the bills, votes and projections the engine recorded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Command } from "~/app/services/simulation/commands";
import type { Bill, BlocVote, Chamber } from "~/app/services/simulation/legislature";
import type { ComponentId, Opinion } from "~/app/services/simulation/opinion";

import { DAY, MONTH } from "~/app/services/simulation/calendar";
import { toUnits } from "~/app/services/simulation/money";
import { VETO_PENALTY } from "~/app/services/simulation/opinion";
import { OVERRIDE_MAJORITY } from "~/app/services/simulation/opposition";
import { POLICIES } from "~/app/services/simulation/policies";
import { taxRateOf } from "~/app/services/simulation/taxes";

import type { Facts } from "./inspector";
import type { Locale } from "./language";
import type { ApprovalMark, SeatPart } from "./seats";
import type { WorldView } from "./view";

import { say } from "./engine-messages";
import { messageOr } from "./names";
import { mechanismName, policyName } from "./policy";

/** The player's bills sorted by where they stand. */
export interface PlayerBills {
	/** The player's own bills waiting for their session. */
	pending: Bill[];
	/** Opposition bills announced, passed and waiting to take effect, or vetoed. */
	opposition: Bill[];
	/** Bills decided within the engine's record, newest first. */
	decided: Bill[];
}

/** Statuses of a bill whose story is over. */
const SETTLED: ReadonlySet<Bill["status"]> = new Set<Bill["status"]>([
	"failed",
	"lapsed",
	"withdrawn",
	"sustained",
	"overridden",
]);

/** The chamber that votes the player's bills, or undefined when the player rules by decree. */
export function playerChamber(view: WorldView): Chamber | undefined {
	return Object.values(view.chambers).find((chamber) => chamber.government === view.player);
}

/** The bills the player's chamber holds, sorted by where each stands. */
export function playerBills(view: WorldView): PlayerBills {
	let chamber = playerChamber(view);
	let all = Object.values(view.bills).filter((bill) => bill.chamber === chamber?.id);
	let open = (bill: Bill) =>
		bill.status === "announced" ||
		bill.status === "vetoed" ||
		(bill.status === "passed" && bill.sponsor !== undefined && bill.enactedAt === undefined);
	return {
		pending: all.filter((bill) => bill.sponsor === undefined && bill.status === "pending"),
		opposition: all.filter((bill) => bill.sponsor !== undefined && open(bill)),
		decided: all
			.filter((bill) => SETTLED.has(bill.status) || (bill.status === "passed" && !open(bill)))
			.sort((a, b) => (b.decidedAt ?? b.votesAt) - (a.decidedAt ?? a.votesAt)),
	};
}

/** The player's bill waiting on the mechanism `key`, which the Laws window shows beside it. */
export function pendingFor(view: WorldView, key: string): Bill | undefined {
	return playerBills(view).pending.find((bill) => mechanismOf(bill.command) === key);
}

/** The policy mechanism a law changes, or undefined for a tax or a loan. */
function mechanismOf(command: Command): string | undefined {
	if (command.type === "repeal-policy") return command.key;
	if (command.type === "enact-policy") return POLICIES[command.policy]?.key;
	return undefined;
}

/** A bloc's everyday name, or its id for a scenario's bloc the page has no name for. */
export function blocName(locale: Locale, id: string): string {
	return messageOr(locale, `bills.blocs.${id}`, id);
}

/** What a bill would change, as a short line: the tax and its rates, the law, or the loan. */
export function billTitle(locale: Locale, view: WorldView, command: Command): string {
	let { t } = locale;
	if (command.type === "set-tax-rate") {
		let rates = view.governments[command.actor]?.taxRates;
		let from = rates === undefined ? undefined : taxRateOf(rates, command.tax);
		return t("bills.title.tax", {
			tax: t(`bills.taxes.${command.tax}`),
			from: from === undefined ? "—" : locale.rate(from),
			to: locale.rate(command.rate),
		});
	}
	if (command.type === "enact-policy") {
		return t("bills.title.enact", { policy: policyName(locale, command.policy) });
	}
	if (command.type === "repeal-policy") {
		return t("bills.title.repeal", { mechanism: mechanismName(locale, command.key) });
	}
	if (command.type === "borrow") {
		return t("bills.title.borrow", { amount: locale.money(toUnits(command.amount)) });
	}
	return t("bills.title.other");
}

/** Where a bill stands, in one line: when it votes, how it went, and when it may go again. */
export function billStatus(locale: Locale, view: WorldView, bill: Bill): string {
	let { t } = locale;
	let tally =
		bill.tally === undefined
			? ""
			: t("bills.tally", { yes: bill.tally.yes, required: bill.tally.required });
	switch (bill.status) {
		case "pending":
		case "announced":
			return t("bills.status.votes", { date: locale.day(bill.votesAt) });
		case "passed":
			if (bill.enactsAt !== undefined && bill.enactedAt === undefined) {
				return t("bills.status.enacts", {
					tally,
					when: countdown(locale, view.time, bill.enactsAt),
				});
			}
			return t("bills.status.passed", { tally, date: locale.day(bill.decidedAt ?? bill.votesAt) });
		case "failed":
			return bill.nextVoteAt === undefined
				? t("bills.status.failed", { tally })
				: t("bills.status.failedAgain", { tally, date: locale.day(bill.nextVoteAt) });
		case "lapsed":
			return t("bills.status.lapsed", {
				reason:
					bill.refusal === undefined
						? "—"
						: say(
								locale,
								{ governments: view.governments, accounts: view.accounts },
								bill.refusal.reason,
							),
			});
		case "withdrawn":
			return t(
				bill.withdrawal === "countered" ? "bills.status.countered" : "bills.status.resolved",
			);
		case "vetoed":
			return t("bills.status.vetoed", {
				date: locale.day(bill.overrideVotesAt ?? bill.votesAt),
			});
		case "sustained":
			return t("bills.status.sustained", {
				yes: bill.override?.yes ?? 0,
				required: bill.override?.required ?? 0,
			});
		case "overridden":
			return t("bills.status.overridden", {
				yes: bill.override?.yes ?? 0,
				required: bill.override?.required ?? 0,
			});
	}
}

/** How each bloc voted and why, as label and value rows. */
export function voteRows(locale: Locale, votes: ReadonlyArray<BlocVote>): Facts {
	return votes.map((vote) => [
		blocName(locale, vote.bloc),
		locale.t(vote.yes ? "bills.vote.yes" : "bills.vote.no", {
			seats: vote.seats,
			reason: voteReason(locale, vote),
		}),
	]);
}

/** Why one bloc voted as it did, with the approval and threshold it compared. */
function voteReason(locale: Locale, vote: BlocVote): string {
	let approval = vote.approval === undefined ? "—" : locale.percent(vote.approval);
	let threshold = vote.threshold === undefined ? "—" : locale.percent(vote.threshold);
	return locale.t(`bills.reasons.${vote.reason}`, { approval, threshold });
}

/** Why the opposition proposed `bill`, from the figures it read; its effects show as chips. */
export function oppositionReason(locale: Locale, bill: Bill): string {
	let reason = triggerReason(locale, bill.trigger);
	return reason === "" ? "" : `${reason}.`;
}

/**
 * A monthly change in money with its sign, so a gain and a loss read apart; it is joined with
 * non-breaking characters, so a line never wraps between the sign, the currency and the figure.
 */
function signedMoney(locale: Locale, units: number): string {
	let amount = locale.money(Math.abs(units)).replace(/\s/g, "\u00a0");
	if (units > 0) return `+\u2060${amount}`;
	if (units < 0) return `−\u2060${amount}`;
	return amount;
}

/** The trigger's own figures as a sentence. */
function triggerReason(locale: Locale, trigger: Bill["trigger"]): string {
	if (trigger === undefined) return "";
	if (trigger.kind === "deficit") {
		let months = trigger.spending <= 0 ? 0 : trigger.reserve / trigger.spending;
		let deficit = locale.t("bills.opposition.deficit", { deficit: trigger.deficitMonths });
		let reserve = locale.t("bills.opposition.reserve", {
			months: Math.max(0, Math.floor(months)),
			limit: trigger.reserveMonths,
		});
		return `${deficit}; ${reserve}`;
	}
	if (trigger.kind === "unserved") {
		return locale.t("bills.opposition.unserved", {
			share: locale.percent(trigger.total > 0 ? trigger.unserved / trigger.total : 0),
			service: locale.t(`bills.opposition.services.${trigger.service}`),
			months: trigger.months,
			threshold: locale.percent(trigger.threshold),
		});
	}
	if (trigger.kind === "neglect") {
		return locale.t("bills.opposition.neglect", {
			share: locale.percent(trigger.needed > 0 ? 1 - trigger.paid / trigger.needed : 0),
			months: trigger.months,
		});
	}
	if (trigger.kind === "discontent") {
		let satisfaction = locale.t("bills.opposition.discontent", {
			component: locale.t(`bills.components.${trigger.component}`).toLocaleLowerCase(),
			satisfaction: locale.percent(trigger.satisfaction),
			threshold: locale.percent(trigger.threshold),
		});
		let change =
			trigger.to === null
				? locale.t("bills.opposition.discontent-repeal")
				: locale.t("bills.opposition.discontent-step", {
						from: trigger.from,
						to: trigger.to,
					});
		return `${satisfaction}; ${change}`;
	}
	return locale.t("bills.opposition.unpopular", {
		approval: locale.percent(trigger.approval),
		threshold: locale.percent(trigger.threshold),
	});
}

/**
 * What vetoing `bill` costs and risks: `price`, the approval it takes off now, for the button,
 * and `terms`, the seats the chamber needs to insist; null when the bill is past a veto's reach.
 */
export function vetoCost(
	locale: Locale,
	chamber: Chamber,
	bill: Bill,
): { price: string; terms: string } | null {
	if (bill.status !== "passed" || bill.enactedAt !== undefined || bill.sponsor === undefined) {
		return null;
	}
	if (bill.demand?.buildsAt !== undefined) return null;
	let seats = chamber.blocs.reduce((sum, bloc) => sum + bloc.seats, 0);
	return {
		price: locale.t("bills.veto.price", { points: locale.integer(Math.round(VETO_PENALTY * 100)) }),
		terms: locale.t("bills.veto.terms", { seats: Math.ceil(seats * OVERRIDE_MAJORITY) }),
	};
}

/**
 * When the next election is and the approval the engine projects its seats from, or null for
 * a chamber that holds none.
 */
export function electionCaption(locale: Locale, chamber: Chamber, now: number): string | null {
	let elections = chamber.elections;
	if (elections === undefined) return null;
	return locale.t("bills.electionIn", {
		months: Math.max(0, Math.ceil((elections.nextAt - now) / MONTH)),
		date: locale.month(elections.nextAt),
		approval: locale.percent(elections.projection.approval),
	});
}

/** The order the approval rows follow: what residents judge most often. */
const COMPONENTS: ReadonlyArray<ComponentId> = [
	"income",
	"employment",
	"affordability",
	"electricity",
	"water",
	"schools",
	"clinics",
	"streets",
	"waste",
];

/**
 * What moved the government's approval: each judged outcome's satisfaction, the least
 * satisfied first, and what vetoes still cost.
 */
export function approvalRows(locale: Locale, opinion: Opinion): Facts {
	let judged = COMPONENTS.flatMap((id) => {
		let component = opinion.components[id];
		return component === undefined ? [] : [{ id, satisfaction: component.satisfaction }];
	}).sort((a, b) => a.satisfaction - b.satisfaction);
	let rows: Array<readonly [string, string]> = judged.map(({ id, satisfaction }) => [
		locale.t(`bills.components.${id}`),
		locale.percent(satisfaction),
	]);
	if ((opinion.vetoPenalty ?? 0) > 0) {
		rows.push([
			locale.t("bills.components.vetoes"),
			locale.t("bills.vetoCost", {
				points: locale.integer(Math.round((opinion.vetoPenalty ?? 0) * 100)),
			}),
		]);
	}
	return rows;
}

/**
 * The quiet notices a batch of bill changes deserves: an opposition bill announced, and any
 * bill decided. `before` is each bill's status as the page held it before the batch.
 */
export function billNotices(
	locale: Locale,
	view: WorldView,
	before: Readonly<Record<string, Bill["status"] | undefined>>,
	bills: ReadonlyArray<Bill>,
): string[] {
	let chamber = playerChamber(view);
	return bills.flatMap((bill) => {
		if (bill.chamber !== chamber?.id || before[bill.id] === bill.status) return [];
		let title = billTitle(locale, view, bill.command);
		if (bill.status === "announced") {
			return [
				locale.t("bills.notice.announced", {
					bloc: blocName(locale, bill.sponsor ?? ""),
					title,
					date: locale.day(bill.votesAt),
				}),
			];
		}
		if (bill.status === "pending") return [];
		return [locale.t("bills.notice.decided", { title, status: billStatus(locale, view, bill) })];
	});
}

/**
 * The command a Legislature form's pressed button asks for: a veto of the named bill, or the
 * player's own tax bill against an opposition one, at the rate typed in percent. Null for any
 * other form, so the Laws window's policy forms fall through to their own reader.
 */
export function readBillCommand(
	form: FormData,
	intent: string | null,
	view: WorldView,
): Command | null {
	let id = form.get("bill");
	let bill = typeof id === "string" ? view.bills[id] : undefined;
	if (bill === undefined) return null;
	if (intent === "veto") return { type: "veto-bill", actor: view.player, bill: bill.id };
	let rate = Number(form.get("rate"));
	if (intent !== "counter" || bill.command.type !== "set-tax-rate" || !Number.isFinite(rate)) {
		return null;
	}
	return { type: "set-tax-rate", actor: view.player, tax: bill.command.tax, rate: rate / 100 };
}

/** The line each mechanism with a pending bill shows beside what is in force, by mechanism. */
export function pendingLines(locale: Locale, view: WorldView): Record<string, string> {
	let lines: Record<string, string> = {};
	for (let bill of playerBills(view).pending) {
		let { command } = bill;
		let key = mechanismOf(command);
		if (key === undefined) continue;
		lines[key] = locale.t("bills.pendingBeside", {
			title: billTitle(locale, view, command),
			date: locale.day(bill.votesAt),
		});
	}
	return lines;
}

/** What the player reads when a command became a bill: where it went and when it votes. */
export function sentLine(locale: Locale, view: WorldView, bill: Bill): string {
	return locale.t("bills.sent", {
		title: billTitle(locale, view, bill.command),
		date: locale.day(bill.votesAt),
	});
}

/** How long until `at`, as the player counts it: today, or in so many days. */
export function countdown(locale: Locale, now: number, at: number): string {
	let days = Math.max(0, Math.ceil((at - now) / DAY));
	return days === 0 ? locale.t("bills.when.today") : locale.t("bills.when.inDays", { days });
}

/** A chip for one monthly effect: its line and whether it is a gain or a loss for whom it names. */
export interface EffectChip {
	label: string;
	tone: "up" | "down" | "flat";
}

/** An opposition bill's two monthly effects as chips: for the treasury and for each household. */
export function effectChips(locale: Locale, bill: Bill): EffectChip[] {
	let effect = bill.effect;
	if (effect === undefined) return [];
	let chip = (key: "treasury" | "household", centavos: number): EffectChip => ({
		label: locale.t(`bills.chips.${key}`, { amount: signedMoney(locale, toUnits(centavos)) }),
		tone: toneOf(centavos),
	});
	return [chip("treasury", effect.revenue), chip("household", effect.disposableIncome)];
}

/** Whether an amount is a gain, a loss or nothing. */
function toneOf(amount: number): EffectChip["tone"] {
	if (amount > 0) return "up";
	if (amount < 0) return "down";
	return "flat";
}

/** The chamber's blocs as they sit today, the executive's first. */
export function chamberParts(locale: Locale, chamber: Chamber): SeatPart[] {
	return ordered(chamber).map((bloc) => ({
		key: bloc.id,
		bloc: bloc.id,
		label: blocName(locale, bloc.id),
		seats: bloc.seats,
	}));
}

/**
 * The chamber after the next election as the engine projects it, each bloc at the seats it
 * would hold; a bloc the projection leaves out keeps its seats.
 */
export function projectedParts(locale: Locale, chamber: Chamber): SeatPart[] {
	let projection = chamber.elections?.projection.blocs ?? [];
	return ordered(chamber).map((bloc) => ({
		key: bloc.id,
		bloc: bloc.id,
		label: blocName(locale, bloc.id),
		seats: projection.find((entry) => entry.bloc === bloc.id)?.seats ?? bloc.seats,
	}));
}

/** A vote as seats: every bloc that voted yes from the left, then those that voted no, hollow. */
export function voteParts(locale: Locale, votes: ReadonlyArray<BlocVote>): SeatPart[] {
	let side = (yes: boolean) =>
		votes
			.filter((vote) => vote.yes === yes)
			.map((vote) => ({
				key: `${vote.bloc}:${yes ? "yes" : "no"}`,
				bloc: vote.bloc,
				label: locale.t(yes ? "bills.side.yes" : "bills.side.no", {
					bloc: blocName(locale, vote.bloc),
				}),
				seats: vote.seats,
				hollow: !yes,
			}));
	return [...side(true), ...side(false)];
}

/** The blocs with the executive's first, so it holds the left of every picture. */
function ordered(chamber: Chamber): Chamber["blocs"] {
	return [...chamber.blocs].sort(
		(a, b) => Number(b.id === chamber.executive) - Number(a.id === chamber.executive),
	);
}

/** Each opposition bloc's mark on the approval bar: where it starts backing the player. */
export function approvalMarks(locale: Locale, chamber: Chamber): ApprovalMark[] {
	return ordered(chamber)
		.filter((bloc) => bloc.id !== chamber.executive)
		.map((bloc) => ({
			bloc: bloc.id,
			label: locale.t("bills.support.threshold", {
				seats: bloc.seats,
				threshold: locale.percent(bloc.supportThreshold),
			}),
			threshold: bloc.supportThreshold,
			value: locale.percent(bloc.supportThreshold),
		}));
}
