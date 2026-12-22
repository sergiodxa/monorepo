/**
 * The Laws window's legislature: the player's bills waiting for their session, the opposition's
 * with its case and the player's answers, what was decided and how each bloc voted, the next
 * election and approval. Each bill is a closed line that opens onto its votes and actions.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Button, Disclosure, Label, NumberField } from "@sdxc/ui";
import { css } from "remix/component";

import type { Bill, Chamber } from "~/app/services/simulation/legislature";

import type { Locale } from "./language";
import type { WorldView } from "./view";

import {
	approvalRows,
	billStatus,
	billTitle,
	blocName,
	electionLines,
	oppositionReason,
	playerBills,
	playerChamber,
	supportRows,
	vetoTerms,
	voteRows,
} from "./bills";
import { Facts } from "./facts";

/** The player's chamber and its bills, or nothing when the player governs by decree. */
export function LegislaturePanel(handle: Handle<{ view: WorldView; locale: Locale }>) {
	return () => {
		let { view, locale } = handle.props;
		let chamber = playerChamber(view);
		if (chamber === undefined || view.settings.legislature !== "bills") return null;
		let { t } = locale;
		let bills = playerBills(view);
		let opinion = view.opinion[view.player];
		let election = electionLines(locale, chamber, view.time);
		let empty = bills.pending.length + bills.opposition.length + bills.decided.length === 0;
		return (
			<section mix={css({ display: "grid", gap: "0.375rem" })}>
				<h2 mix={css({ fontSize: "0.875rem", margin: "0" })}>{t("bills.heading")}</h2>
				{empty ? <Quiet>{t("bills.none")}</Quiet> : null}
				<Disclosure.Group>
					{bills.opposition.map((bill) => (
						<BillLine key={bill.id} bill={bill} chamber={chamber} view={view} locale={locale} />
					))}
					{bills.pending.map((bill) => (
						<BillLine key={bill.id} bill={bill} chamber={chamber} view={view} locale={locale} />
					))}
					{bills.decided.map((bill) => (
						<BillLine key={bill.id} bill={bill} chamber={chamber} view={view} locale={locale} />
					))}
				</Disclosure.Group>
				{election.length === 0 ? null : (
					<>
						<Heading>{t("bills.electionsHeading")}</Heading>
						{election.map((line) => (
							<Quiet key={line}>{line}</Quiet>
						))}
					</>
				)}
				{opinion === undefined ? null : (
					<>
						<Heading>{t("bills.approvalHeading")}</Heading>
						<Quiet>{t("bills.supportToday", { approval: locale.percent(opinion.approval) })}</Quiet>
						<Rows rows={supportRows(locale, chamber)} />
						<Disclosure>
							<Disclosure.Trigger>{t("bills.approvalWhy")}</Disclosure.Trigger>
							<Disclosure.Panel>
								<Facts facts={approvalRows(locale, opinion)} />
							</Disclosure.Panel>
						</Disclosure>
					</>
				)}
			</section>
		);
	};
}

/**
 * One bill, closed to its title and where it stands; open, the opposition's case, the votes with
 * their reasons, and the answers the engine still accepts for it.
 */
function BillLine(
	handle: Handle<{ bill: Bill; chamber: Chamber; view: WorldView; locale: Locale }>,
) {
	return () => {
		let { bill, chamber, view, locale } = handle.props;
		let { t } = locale;
		let sponsor = bill.sponsor;
		let veto = vetoTerms(locale, chamber, bill);
		let counter = bill.status === "announced" && bill.command.type === "set-tax-rate";
		return (
			<Disclosure>
				<Disclosure.Trigger>
					<span mix={css({ display: "grid", gap: "0.125rem" })}>
						<strong>{billTitle(locale, view, bill.command)}</strong>
						<span mix={css({ fontSize: "0.8125rem", opacity: "0.8" })}>
							{sponsor === undefined ? "" : `${blocName(locale, sponsor)} · `}
							{billStatus(locale, view, bill)}
						</span>
					</span>
				</Disclosure.Trigger>
				<Disclosure.Panel>
					<div mix={css({ display: "grid", gap: "0.5rem" })}>
						{sponsor === undefined ? null : <Quiet>{oppositionReason(locale, bill)}</Quiet>}
						{bill.votes === undefined || bill.votes.length === 0 ? null : (
							<Rows rows={voteRows(locale, bill.votes)} />
						)}
						{counter ? (
							<form mix={css({ display: "grid", gap: "0.5rem" })}>
								<Quiet>{t("bills.accept", { date: locale.day(bill.votesAt) })}</Quiet>
								<input type="hidden" name="bill" value={bill.id} />
								<div
									mix={css({
										display: "grid",
										gridTemplateColumns: "minmax(0, 1fr) 6rem auto",
										alignItems: "center",
										gap: "0.5rem",
									})}
								>
									<Label htmlFor={`${bill.id}:rate`}>{t("bills.counter.label")}</Label>
									<NumberField.Group>
										<NumberField.Input
											id={`${bill.id}:rate`}
											name="rate"
											required
											min={0}
											max={100}
											step="any"
											defaultValue={currentRate(view, bill) * 100}
										/>
									</NumberField.Group>
									<span mix={css({ fontSize: "0.8125rem" })}>%</span>
								</div>
								<div>
									<Button type="submit" size="sm" name="intent" value="counter">
										{t("bills.counter.button")}
									</Button>
								</div>
							</form>
						) : null}
						{veto === null ? null : (
							<form mix={css({ display: "grid", gap: "0.375rem" })}>
								<input type="hidden" name="bill" value={bill.id} />
								<Quiet>{veto}</Quiet>
								<div>
									<Button type="submit" size="sm" variant="ghost" name="intent" value="veto">
										{t("bills.veto.button")}
									</Button>
								</div>
							</form>
						)}
					</div>
				</Disclosure.Panel>
			</Disclosure>
		);
	};
}

/** The rate in force on the tax an opposition bill would change, where a counter bill starts. */
function currentRate(view: WorldView, bill: Bill): number {
	let { command } = bill;
	if (command.type !== "set-tax-rate") return 0;
	return view.governments[command.actor]?.taxRates[command.tax] ?? 0;
}

/** Each bloc with a sentence about it, as a list: the sentences run too long for figure rows. */
function Rows(handle: Handle<{ rows: ReadonlyArray<readonly [string, string]> }>) {
	return () => (
		<ul
			mix={css({
				display: "grid",
				gap: "0.25rem",
				margin: "0",
				paddingInlineStart: "1rem",
				fontSize: "0.8125rem",
				textWrap: "pretty",
			})}
		>
			{handle.props.rows.map(([bloc, sentence]) => (
				<li key={bloc}>
					<strong>{bloc}</strong>: {sentence}
				</li>
			))}
		</ul>
	);
}

/** A section heading inside the legislature, set like the window's other small headings. */
function Heading(handle: Handle<{ children: string }>) {
	return () => (
		<h3
			mix={css({
				fontSize: "0.75rem",
				fontWeight: "900",
				textTransform: "uppercase",
				color: "var(--hud-muted)",
				margin: "0.5rem 0 0",
			})}
		>
			{handle.props.children}
		</h3>
	);
}

/** A line of explanation in the window's secondary text. */
function Quiet(handle: Handle<{ children: string }>) {
	return () => (
		<p mix={css({ margin: "0", fontSize: "0.8125rem", textWrap: "pretty" })}>
			{handle.props.children}
		</p>
	);
}
