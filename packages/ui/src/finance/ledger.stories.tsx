/**
 * An account's movements by day: one pending, one open beside the list and one coming in, and a
 * long statement whose day headers stick as it scrolls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Amount } from "../components/amount.js";

import { Ledger } from "./ledger.js";

/** A merchant's letters on a tile of its hue, standing in for a logo. */
function Mark(handle: Handle<{ letters: string; hue: number }>) {
	return () => (
		<span
			aria-hidden="true"
			mix={css({
				display: "grid",
				placeItems: "center",
				inlineSize: "2.5rem",
				blockSize: "2.5rem",
				borderRadius: "28%",
				fontSize: "0.875rem",
				fontWeight: 650,
				backgroundColor: `light-dark(oklch(0.92 0.05 ${handle.props.hue}), oklch(0.34 0.06 ${handle.props.hue}))`,
				color: `light-dark(oklch(0.38 0.1 ${handle.props.hue}), oklch(0.9 0.06 ${handle.props.hue}))`,
			})}
		>
			{handle.props.letters}
		</span>
	);
}

/** The days of the long statement, newest first, each repeating the household's usual week. */
const DAYS = [
	{ title: "Friday 13 March", total: -9235 },
	{ title: "Thursday 12 March", total: -9235 },
	{ title: "Wednesday 11 March", total: -9235 },
	{ title: "Tuesday 10 March", total: -9235 },
];

/** What a usual day spends. */
const SPENDING = [
	{ letters: "MB", hue: 200, title: "Mercado da Baixa", meta: "Groceries", value: -4685 },
	{ letters: "CP", hue: 260, title: "Comboios", meta: "Transport", value: -1250 },
	{
		letters: "LV",
		hue: 320,
		title: "Livraria do Velho Marinheiro e Filhos",
		meta: "Books · Paid with the online card ending 0937",
		value: -3300,
	},
];

export default {
	twoDays: () => (
		<div mix={css({ maxInlineSize: "28rem" })}>
			<Ledger>
				<Ledger.Day>
					<Ledger.DayHeader>
						<Ledger.DayTitle>Today</Ledger.DayTitle>
						<Ledger.DayTotal>
							<Amount value={-6140} currency="EUR" />
						</Ledger.DayTotal>
					</Ledger.DayHeader>
					<Ledger.Entries>
						<Ledger.Entry href="/movements/1" muted>
							<Ledger.EntryMark>
								<Mark letters="CL" hue={55} />
							</Ledger.EntryMark>
							<Ledger.EntryTitle>Café Lumen</Ledger.EntryTitle>
							<Ledger.EntryMeta>Eating out · Pending</Ledger.EntryMeta>
							<Ledger.EntryAmount>
								<Amount value={-340} currency="EUR" sign="ledger" />
							</Ledger.EntryAmount>
						</Ledger.Entry>
						<Ledger.Entry href="/movements/2" current>
							<Ledger.EntryMark>
								<Mark letters="TR" hue={25} />
							</Ledger.EntryMark>
							<Ledger.EntryTitle>Tasca do Ribeiro</Ledger.EntryTitle>
							<Ledger.EntryMeta>Eating out · Split 3 ways</Ledger.EntryMeta>
							<Ledger.EntryAmount>
								<Amount value={-5800} currency="EUR" sign="ledger" />
							</Ledger.EntryAmount>
							<Ledger.EntryAmountMeta>
								You: <Amount value={-1933} currency="EUR" />
							</Ledger.EntryAmountMeta>
						</Ledger.Entry>
					</Ledger.Entries>
				</Ledger.Day>
				<Ledger.Day>
					<Ledger.DayHeader>
						<Ledger.DayTitle>Yesterday</Ledger.DayTitle>
					</Ledger.DayHeader>
					<Ledger.Entries>
						<Ledger.Entry href="/movements/3">
							<Ledger.EntryMark>
								<Mark letters="AN" hue={150} />
							</Ledger.EntryMark>
							<Ledger.EntryTitle>Atelier Norte</Ledger.EntryTitle>
							<Ledger.EntryMeta>Income</Ledger.EntryMeta>
							<Ledger.EntryAmount>
								<Amount value={210000} currency="EUR" sign="ledger" />
							</Ledger.EntryAmount>
						</Ledger.Entry>
					</Ledger.Entries>
				</Ledger.Day>
			</Ledger>
		</div>
	),
	stickyDays: () => (
		<div
			role="region"
			aria-label="Statement"
			mix={css({
				maxInlineSize: "28rem",
				blockSize: "24rem",
				overflowY: "auto",
				border: "1px solid var(--ui-neutral-border)",
				borderRadius: "0.75rem",
			})}
		>
			<Ledger>
				{DAYS.map((day) => (
					<Ledger.Day key={day.title}>
						<Ledger.DayHeader>
							<Ledger.DayTitle>{day.title}</Ledger.DayTitle>
							<Ledger.DayTotal>
								<Amount value={day.total} currency="EUR" />
							</Ledger.DayTotal>
						</Ledger.DayHeader>
						<Ledger.Entries>
							{SPENDING.map((entry) => (
								<Ledger.Entry key={entry.letters}>
									<Ledger.EntryMark>
										<Mark letters={entry.letters} hue={entry.hue} />
									</Ledger.EntryMark>
									<Ledger.EntryTitle>{entry.title}</Ledger.EntryTitle>
									<Ledger.EntryMeta>{entry.meta}</Ledger.EntryMeta>
									<Ledger.EntryAmount>
										<Amount value={entry.value} currency="EUR" sign="ledger" />
									</Ledger.EntryAmount>
								</Ledger.Entry>
							))}
						</Ledger.Entries>
					</Ledger.Day>
				))}
			</Ledger>
		</div>
	),
} satisfies Stories;
