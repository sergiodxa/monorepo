/**
 * One statement day and row as every Tuppence list draws them: a day's title and total, and
 * each row's merchant mark, name, category with any pending, split or note mark, and the
 * amount in its own currency with the visitor's share or the euro worth under it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { StickyNoteIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { raw } from "@sdxc/u/general";
import { Ledger } from "@sdxc/ui/finance/ledger";

import type { Entry } from "./state";

import { HOME, findAccount, findCategory, findMerchant, toHome } from "./data";
import { MerchantMark, Money } from "./parts";

namespace EntryRow {
	export interface Props {
		entry: Entry;
		/** Where the row leads: the transaction's detail. */
		link: string;
		/** Marks the row whose detail is open. */
		current?: boolean;
	}
}

/** The quiet line under a merchant: category, then pending, split and a note mark. */
function metaLine(entry: Entry): string {
	let parts = [findCategory(entry.category)?.name ?? entry.category];
	if (entry.pending) parts.push("Pending");
	if (entry.split !== undefined) parts.push(`Split ${entry.split} ways`);
	if (entry.reference !== undefined && entry.category === "transfers") parts.push(entry.reference);
	return parts.join(" · ");
}

/** Renders one movement as a ledger row. */
export function EntryRow(handle: Handle<EntryRow.Props>) {
	return () => {
		let { entry, link, current } = handle.props;
		let merchant = findMerchant(entry.merchant);
		let currency = findAccount(entry.account)?.currency ?? HOME;
		let under = iife(() => {
			if (entry.split !== undefined)
				return (
					<>
						You: <Money value={-entry.share} currency={currency} />
					</>
				);
			if (currency !== HOME)
				return (
					<>
						≈ <Money value={toHome(entry.amount, currency)} currency={HOME} sign="never" />
					</>
				);
			return undefined;
		});
		return (
			<Ledger.Entry id={`tx-${entry.id}`} href={link} current={current} muted={entry.pending}>
				<Ledger.EntryMark>
					<MerchantMark merchant={merchant} />
				</Ledger.EntryMark>
				<Ledger.EntryTitle>{merchant?.name ?? entry.merchant}</Ledger.EntryTitle>
				<Ledger.EntryMeta>
					{metaLine(entry)}
					{entry.note === undefined ? null : (
						<StickyNoteIcon
							size={12}
							aria-label="Has a note"
							mix={raw({ marginInlineStart: "0.375rem", verticalAlign: "-0.1em" })}
						/>
					)}
				</Ledger.EntryMeta>
				<Ledger.EntryAmount>
					<Money value={entry.amount} currency={currency} sign="ledger" />
				</Ledger.EntryAmount>
				{under === undefined ? null : <Ledger.EntryAmountMeta>{under}</Ledger.EntryAmountMeta>}
			</Ledger.Entry>
		);
	};
}

namespace StatementDay {
	export interface Props {
		/** The day as the reader says it, such as "Today". */
		title: string;
		/** The day's net movement, drawn at the header's end. */
		total?: RemixNode;
		/** {@link EntryRow} rows, newest first. */
		children: RemixNode;
	}
}

/** One day of a Tuppence statement: its title and any net total over its rows. */
export function StatementDay(handle: Handle<StatementDay.Props>) {
	return () => {
		let { title, total, children } = handle.props;
		return (
			<Ledger.Day>
				<Ledger.DayHeader>
					<Ledger.DayTitle>{title}</Ledger.DayTitle>
					{total === undefined ? null : <Ledger.DayTotal>{total}</Ledger.DayTotal>}
				</Ledger.DayHeader>
				<Ledger.Entries>{children}</Ledger.Entries>
			</Ledger.Day>
		);
	};
}
