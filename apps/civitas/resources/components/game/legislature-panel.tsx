/**
 * The Laws window's legislature: the player's bills waiting for their session, the opposition's
 * with its case and the player's answers, what was decided and how the seats voted, the chamber
 * today and after the next election, and approval against each bloc's bar. Each bill is a card.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { Disclosure, Label, NumberField } from "@sdxc/ui";
import { css } from "remix/component";

import type { Bill, Chamber } from "~/app/services/simulation/legislature";

import { taxRateOf } from "~/app/services/simulation/taxes";

import type { EffectChip } from "./bills";
import type { Locale } from "./language";
import type { WorldView } from "./view";

import {
	approvalMarks,
	approvalRows,
	billStatus,
	billTitle,
	blocName,
	chamberParts,
	countdown,
	effectChips,
	electionCaption,
	oppositionReason,
	playerBills,
	playerChamber,
	projectedParts,
	vetoCost,
	voteParts,
} from "./bills";
import { Facts } from "./facts";
import { DISPLAY_FONT, GameButton } from "./hud";
import { ApprovalBar, Hemicycle, SeatLegend, blocColor } from "./seats";

/** The player's chamber and its bills, or nothing when the player governs by decree. */
export function LegislaturePanel(handle: Handle<{ view: WorldView; locale: Locale }>) {
	return () => {
		let { view, locale } = handle.props;
		let chamber = playerChamber(view);
		if (chamber === undefined || view.settings.legislature !== "bills") return null;
		let { t } = locale;
		let bills = playerBills(view);
		let opinion = view.opinion[view.player];
		let caption = electionCaption(locale, chamber, view.time);
		let today = chamberParts(locale, chamber);
		let empty = bills.pending.length + bills.opposition.length + bills.decided.length === 0;
		return (
			<section mix={css({ display: "grid", gap: "0.5rem" })}>
				<h2 mix={css({ fontSize: "0.875rem", margin: "0" })}>{t("bills.heading")}</h2>
				{empty ? <Quiet>{t("bills.none")}</Quiet> : null}
				{[...bills.opposition, ...bills.pending, ...bills.decided].map((bill) => (
					<BillCard key={bill.id} bill={bill} chamber={chamber} view={view} locale={locale} />
				))}
				{caption === null ? (
					<Hemicycle parts={today} label={t("bills.chamberLabel")} />
				) : (
					<>
						<Heading>{t("bills.electionsHeading")}</Heading>
						<Quiet>{caption}</Quiet>
						<div
							mix={css({
								display: "grid",
								gridTemplateColumns: "1fr 1fr",
								gap: "0.5rem",
								color: "var(--hud-ink)",
							})}
						>
							<Hemicycle parts={today} label={t("bills.chamberLabel")} caption={t("bills.today")} />
							<Hemicycle
								parts={projectedParts(locale, chamber)}
								label={t("bills.chamberLabel")}
								caption={t("bills.projected")}
							/>
						</div>
					</>
				)}
				<SeatLegend parts={today} />
				{opinion === undefined ? null : (
					<>
						<Heading>{t("bills.approvalHeading")}</Heading>
						<Quiet>{t("bills.supportToday", { approval: locale.percent(opinion.approval) })}</Quiet>
						<ApprovalBar
							approval={opinion.approval}
							marks={approvalMarks(locale, chamber)}
							label={t("bills.approvalLabel", { approval: locale.percent(opinion.approval) })}
						/>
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
 * One bill as a card in the panel's colours, edged in its sponsor's: closed, its title, where it
 * stands and its effects; open, the opposition's case, the vote as seats, and the answers the
 * engine still accepts for it.
 */
function BillCard(
	handle: Handle<{ bill: Bill; chamber: Chamber; view: WorldView; locale: Locale }>,
) {
	return () => {
		let { bill, chamber, view, locale } = handle.props;
		let { t } = locale;
		let sponsor = bill.sponsor;
		let cost = vetoCost(locale, chamber, bill);
		let counter = bill.status === "announced" && bill.command.type === "set-tax-rate";
		let edge = blocColor(sponsor ?? chamber.executive);
		let votes = bill.votes ?? [];
		let tally = bill.tally;
		return (
			<details
				data-bill={bill.id}
				mix={css({
					borderRadius: "12px",
					border: "1px solid var(--hud-edge)",
					borderInlineStart: `4px solid ${edge}`,
					background: "var(--hud-panel-flat)",
					boxShadow: "0 1px 0 rgba(0,0,0,0.06)",
					"&[open]": { boxShadow: "0 4px 12px rgba(60,40,10,0.12)" },
				})}
			>
				<summary
					mix={css({
						display: "grid",
						gap: "0.25rem",
						padding: "0.5rem 0.625rem",
						cursor: "pointer",
						listStyle: "none",
						borderRadius: "10px",
						"&::-webkit-details-marker": { display: "none" },
						"&:hover": { background: "var(--hud-well)" },
						"&:focus-visible": { outline: "3px solid var(--hud-accent)", outlineOffset: "1px" },
					})}
				>
					<span
						mix={css({
							display: "flex",
							justifyContent: "space-between",
							gap: "0.5rem",
							alignItems: "baseline",
						})}
					>
						<strong mix={css({ fontFamily: DISPLAY_FONT, fontSize: "0.9375rem" })}>
							{billTitle(locale, view, bill.command)}
						</strong>
						{bill.status === "announced" || bill.status === "pending" ? (
							<Countdown>{countdown(locale, view.time, bill.votesAt)}</Countdown>
						) : null}
					</span>
					<span mix={css({ fontSize: "0.75rem", color: "var(--hud-muted)" })}>
						{sponsor === undefined ? "" : `${blocName(locale, sponsor)} · `}
						{billStatus(locale, view, bill)}
					</span>
					<Chips chips={effectChips(locale, bill)} />
				</summary>
				<div mix={css({ display: "grid", gap: "0.625rem", padding: "0 0.625rem 0.625rem" })}>
					{sponsor === undefined ? null : <Quiet>{oppositionReason(locale, bill)}</Quiet>}
					{votes.length === 0 || tally === undefined ? null : (
						<div mix={css({ display: "grid", gap: "0.25rem", color: "var(--hud-ink)" })}>
							<Hemicycle
								parts={voteParts(locale, votes)}
								majority={tally.required}
								label={t("bills.voteLabel", { yes: tally.yes, required: tally.required })}
							/>
							<SeatLegend parts={voteParts(locale, votes)} />
						</div>
					)}
					{counter ? (
						<form mix={css({ display: "grid", gap: "0.5rem" })}>
							<Quiet>{t("bills.accept", { date: locale.day(bill.votesAt) })}</Quiet>
							<input type="hidden" name="bill" value={bill.id} />
							<div
								mix={css({
									display: "grid",
									gridTemplateColumns: "minmax(0, 1fr) 5rem auto",
									alignItems: "center",
									gap: "0.5rem",
								})}
							>
								<Label htmlFor={`${bill.id}:rate`}>{t("bills.counter.label")}</Label>
								<NumberField.Group
									mix={css({
										"&:not(#\\#)": {
											background: "var(--hud-well)",
											borderColor: "var(--hud-edge)",
											borderRadius: "8px",
										},
										"& input": {
											fontFamily: DISPLAY_FONT,
											fontWeight: "800",
											color: "var(--hud-ink)",
										},
									})}
								>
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
								<GameButton name="intent" value="counter">
									{t("bills.counter.button")}
								</GameButton>
							</div>
						</form>
					) : null}
					{cost === null ? null : (
						<form mix={css({ display: "grid", gap: "0.375rem" })}>
							<input type="hidden" name="bill" value={bill.id} />
							<Quiet>{cost.terms}</Quiet>
							<div>
								<GameButton tone="danger" name="intent" value="veto" cost={cost.price}>
									{t("bills.veto.button")}
								</GameButton>
							</div>
						</form>
					)}
				</div>
			</details>
		);
	};
}

/** The days left until a bill's session, as a small badge at the card's corner. */
function Countdown(handle: Handle<{ children: string }>) {
	return () => (
		<span
			mix={css({
				flex: "none",
				padding: "0.0625rem 0.5rem",
				borderRadius: "999px",
				fontFamily: DISPLAY_FONT,
				fontSize: "0.75rem",
				fontWeight: "800",
				color: "#fff",
				background: "linear-gradient(180deg, #ff9d52, #f0731f)",
			})}
		>
			{handle.props.children}
		</span>
	);
}

/** A bill's monthly effects as chips: green for a gain, red for a loss, to whom each names. */
function Chips(handle: Handle<{ chips: ReadonlyArray<EffectChip> }>) {
	return () =>
		handle.props.chips.length === 0 ? null : (
			<span mix={css({ display: "flex", flexWrap: "wrap", gap: "0.25rem" })}>
				{handle.props.chips.map((chip) => (
					<span
						key={chip.label}
						data-tone={chip.tone}
						mix={css({
							padding: "0.0625rem 0.4375rem",
							borderRadius: "6px",
							fontFamily: DISPLAY_FONT,
							fontSize: "0.75rem",
							fontWeight: "800",
							fontVariantNumeric: "tabular-nums",
							whiteSpace: "nowrap",
							color: "var(--hud-muted)",
							background: "var(--hud-well)",
							'&[data-tone="up"]': { color: "#1a6b32", background: "rgba(47, 158, 68, 0.14)" },
							'&[data-tone="down"]': { color: "#b42318", background: "rgba(224, 49, 49, 0.12)" },
							"@media (prefers-color-scheme: dark)": {
								'&[data-tone="up"]': { color: "#8ce99a", background: "rgba(81, 207, 102, 0.16)" },
								'&[data-tone="down"]': {
									color: "#ffa8a8",
									background: "rgba(255, 107, 107, 0.16)",
								},
							},
						})}
					>
						{chip.label}
					</span>
				))}
			</span>
		);
}

/** The rate in force on the tax an opposition bill would change, where a counter bill starts. */
function currentRate(view: WorldView, bill: Bill): number {
	let { command } = bill;
	if (command.type !== "set-tax-rate") return 0;
	let rates = view.governments[command.actor]?.taxRates;
	return rates === undefined ? 0 : taxRateOf(rates, command.tax);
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
