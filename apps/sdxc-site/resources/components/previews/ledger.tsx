/**
 * Live preview for `Ledger`: two days of a statement, each headed by its net, with a
 * pending card payment, a split dinner, a transfer in and the open row marked.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { Amount } from "@sdxc/ui/amount";
import { Ledger } from "@sdxc/ui/finance/ledger";

/** The source the page shows, matching the markup below. */
const CODE = `<Ledger>
	<Ledger.Day>
		<Ledger.DayHeader>
			<Ledger.DayTitle>Today</Ledger.DayTitle>
			<Ledger.DayTotal><Amount value={-6140} currency="EUR" /></Ledger.DayTotal>
		</Ledger.DayHeader>
		<Ledger.Entries>
			<Ledger.Entry href="?tx=1" muted>
				<Ledger.EntryMark><Mark letters="CL" /></Ledger.EntryMark>
				<Ledger.EntryTitle>Café Lumen</Ledger.EntryTitle>
				<Ledger.EntryMeta>Eating out · Pending</Ledger.EntryMeta>
				<Ledger.EntryAmount><Amount value={-340} currency="EUR" sign="ledger" /></Ledger.EntryAmount>
			</Ledger.Entry>
			<Ledger.Entry href="?tx=2" current>
				<Ledger.EntryMark><Mark letters="TR" /></Ledger.EntryMark>
				<Ledger.EntryTitle>Tasca do Ribeiro</Ledger.EntryTitle>
				<Ledger.EntryMeta>Eating out · Split 3 ways</Ledger.EntryMeta>
				<Ledger.EntryAmount><Amount value={-5800} currency="EUR" sign="ledger" /></Ledger.EntryAmount>
				<Ledger.EntryAmountMeta>You: <Amount value={-1933} currency="EUR" /></Ledger.EntryAmountMeta>
			</Ledger.Entry>
		</Ledger.Entries>
	</Ledger.Day>
	<Ledger.Day>
		<Ledger.DayHeader><Ledger.DayTitle>Yesterday</Ledger.DayTitle></Ledger.DayHeader>
		<Ledger.Entries>
			<Ledger.Entry href="?tx=3">
				<Ledger.EntryMark><Mark letters="AN" /></Ledger.EntryMark>
				<Ledger.EntryTitle>Atelier Norte</Ledger.EntryTitle>
				<Ledger.EntryMeta>Income</Ledger.EntryMeta>
				<Ledger.EntryAmount><Amount value={210000} currency="EUR" sign="ledger" /></Ledger.EntryAmount>
			</Ledger.Entry>
		</Ledger.Entries>
	</Ledger.Day>
</Ledger>`;

/** A merchant's letters on a tile of its hue, standing in for a logo. */
function Mark(handle: Handle<{ letters: string; hue: number }>) {
	return () => (
		<span
			aria-hidden="true"
			mix={raw({
				display: "grid",
				placeItems: "center",
				inlineSize: "2.5rem",
				blockSize: "2.5rem",
				borderRadius: "28%",
				fontSize: "0.875rem",
				fontWeight: "650",
				backgroundColor: `light-dark(oklch(0.92 0.05 ${handle.props.hue}), oklch(0.34 0.06 ${handle.props.hue}))`,
				color: `light-dark(oklch(0.38 0.1 ${handle.props.hue}), oklch(0.9 0.06 ${handle.props.hue}))`,
			})}
		>
			{handle.props.letters}
		</span>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={raw({ inlineSize: "100%", maxInlineSize: "28rem", marginBlock: "1.5rem" })}>
			<Ledger>
				<Ledger.Day>
					<Ledger.DayHeader>
						<Ledger.DayTitle>Today</Ledger.DayTitle>
						<Ledger.DayTotal>
							<Amount value={-6140} currency="EUR" />
						</Ledger.DayTotal>
					</Ledger.DayHeader>
					<Ledger.Entries>
						<Ledger.Entry href="#tx-1" muted>
							<Ledger.EntryMark>
								<Mark letters="CL" hue={55} />
							</Ledger.EntryMark>
							<Ledger.EntryTitle>Café Lumen</Ledger.EntryTitle>
							<Ledger.EntryMeta>Eating out · Pending</Ledger.EntryMeta>
							<Ledger.EntryAmount>
								<Amount value={-340} currency="EUR" sign="ledger" />
							</Ledger.EntryAmount>
						</Ledger.Entry>
						<Ledger.Entry href="#tx-2" current>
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
						<Ledger.Entry href="#tx-3">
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
};
