/**
 * A statement of money movements grouped by day, as pieces a caller arranges: each day a
 * sticky header with its title and net total over a list of entries, each entry a row of mark,
 * name, detail and amount that may link to its record.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { bg, fg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { leading, text, truncate, weight } from "@sdxc/u/typography";

import { resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

/** The marker attribute an entry's row places its parts by. */
const PART = "data-ledger-part";

/** Prop types for {@link Ledger} and its parts. */
export namespace Ledger {
	/** Every native `<div>` attribute; the children are {@link Ledger.Day} groups, newest first. */
	export interface Props extends TagProps<"div"> {}

	/** Every native `<section>` attribute; the children are a `.DayHeader` and `.Entries`. */
	export interface DayProps extends TagProps<"section"> {}

	/** Every native `<div>` attribute; the children are a `.DayTitle` and a `.DayTotal`. */
	export interface DayHeaderProps extends TagProps<"div"> {}

	/** Every native heading attribute. */
	export interface DayTitleProps extends TagProps<"h2"> {}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}

	/** Every native `<ul>` attribute; the children are {@link Ledger.Entry} rows, newest first. */
	export interface EntriesProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute, plus where the row leads and how it reads. */
	export interface EntryProps extends TagProps<"li"> {
		/** The record's address; the whole row becomes one link to it. */
		href?: string;
		/** Marks the row whose record is open beside the list. */
		current?: boolean;
		/** Draws the row muted, for a pending or declined movement. */
		muted?: boolean;
	}
}

/**
 * Renders the statement as a column of day groups.
 *
 * @example
 * <Ledger>
 * 	<Ledger.Day>
 * 		<Ledger.DayHeader><Ledger.DayTitle>Today</Ledger.DayTitle></Ledger.DayHeader>
 * 		<Ledger.Entries>…</Ledger.Entries>
 * 	</Ledger.Day>
 * </Ledger>
 */
export function Ledger(handle: Handle<Ledger.Props>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="ledger"
				mix={mergeMix([raw({ display: "flex", flexDirection: "column", gap: "1.25rem" })], mix)}
			>
				{children}
			</div>
		);
	};
}

/**
 * One day of the statement: its header and its entries, in the order written.
 *
 * @example <Ledger.Day><Ledger.DayHeader>…</Ledger.DayHeader><Ledger.Entries>…</Ledger.Entries></Ledger.Day>
 */
Ledger.Day = function LedgerDay(handle: Handle<Ledger.DayProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <section data-slot="ledger-day" {...rest} mix={mergeMix([], mix)} />;
	};
};

/**
 * The day's heading row, its title at the start and its total at the end. It paints
 * `--ui-ledger-bg` (the page's background by default) and sticks at `--ui-ledger-sticky-top`,
 * so it reads over the rows passing under it.
 *
 * @example
 * <Ledger.DayHeader>
 * 	<Ledger.DayTitle>Today</Ledger.DayTitle>
 * 	<Ledger.DayTotal><Amount value={-2340} currency="EUR" /></Ledger.DayTotal>
 * </Ledger.DayHeader>
 */
Ledger.DayHeader = function LedgerDayHeader(handle: Handle<Ledger.DayHeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="ledger-day-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "sticky",
							insetBlockStart: "var(--ui-ledger-sticky-top, 0px)",
							zIndex: "1",
							display: "flex",
							alignItems: "baseline",
							justifyContent: "space-between",
							gap: "1rem",
							paddingBlock: "0.5rem",
							paddingInline: "var(--ui-ledger-inset, 0.75rem)",
							backgroundColor: "var(--ui-ledger-bg, var(--ui-bg, Canvas))",
						}),
						text("xs"),
						fg("neutral.muted"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The day as the reader says it ("Today", "Mon 16 Nov"), a heading at the surrounding
 * heading scope's level, set in the header's small type.
 *
 * @example <Ledger.DayTitle>Yesterday</Ledger.DayTitle>
 */
Ledger.DayTitle = function LedgerDayTitle(handle: Handle<Ledger.DayTitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[resolveHeadingLevel(handle)];
		return (
			<Tag
				data-slot="ledger-day-title"
				{...rest}
				mix={mergeMix([raw({ fontSize: "inherit", margin: "0" }), weight("semibold")], mix)}
			/>
		);
	};
};

/**
 * The day's net movement, usually an `Amount`; a day of one entry usually leaves it out.
 *
 * @example <Ledger.DayTotal><Amount value={-6140} currency="EUR" /></Ledger.DayTotal>
 */
Ledger.DayTotal = function LedgerDayTotal(handle: Handle<Ledger.SpanProps>) {
	return () => <span data-slot="ledger-day-total" {...handle.props} />;
};

/**
 * The day's rows, as an unstyled list.
 *
 * @example <Ledger.Entries><Ledger.Entry href="?tx=4">…</Ledger.Entry></Ledger.Entries>
 */
Ledger.Entries = function LedgerEntries(handle: Handle<Ledger.EntriesProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="ledger-entries"
				{...rest}
				mix={mergeMix(
					[
						raw({
							listStyle: "none",
							margin: "0",
							padding: "0",
							display: "flex",
							flexDirection: "column",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One movement, laid out from the parts it holds: the `.EntryMark` at the start, the
 * `.EntryTitle` over its `.EntryMeta`, and the `.EntryAmount` over its `.EntryAmountMeta` at the
 * end, each column centred. With `href` the row is a single link, so a tap anywhere opens it;
 * the name truncates before the amount ever does.
 *
 * @example
 * <Ledger.Entry href="?tx=4">
 * 	<Ledger.EntryMark><Avatar … /></Ledger.EntryMark>
 * 	<Ledger.EntryTitle>Mercado Rua</Ledger.EntryTitle>
 * 	<Ledger.EntryMeta>Groceries</Ledger.EntryMeta>
 * 	<Ledger.EntryAmount><Amount value={-2340} currency="EUR" sign="ledger" /></Ledger.EntryAmount>
 * </Ledger.Entry>
 */
Ledger.Entry = function LedgerEntry(handle: Handle<Ledger.EntryProps>) {
	return () => {
		let { children, href, current, muted, mix, ...rest } = handle.props;
		let row = [
			raw({
				display: "grid",
				gridTemplateColumns: "auto minmax(0, 1fr) auto",
				gridTemplateRows: "1fr auto auto 1fr",
				alignItems: "center",
				minBlockSize: "3.5rem",
				paddingBlock: "0.5rem",
				paddingInline: "var(--ui-ledger-inset, 0.75rem)",
				borderRadius: "var(--ui-radius-lg, 0.75rem)",
				color: "inherit",
				textDecoration: "none",
				outlineOffset: "-2px",
			}),
			when(`& > [${PART}=mark]`, raw({ gridColumn: "1", gridRow: "1 / -1" })),
			when(`& > [${PART}=title]`, raw({ gridColumn: "2", gridRow: "2" })),
			when(`& > [${PART}=meta]`, raw({ gridColumn: "2", gridRow: "3" })),
			when(`& > [${PART}=amount]`, raw({ gridColumn: "3", gridRow: "2" })),
			when(`& > [${PART}=amount-meta]`, raw({ gridColumn: "3", gridRow: "3" })),
			when(`&:not(:has(> [${PART}=meta])) > [${PART}=title]`, raw({ gridRow: "2 / 4" })),
			when(`&:not(:has(> [${PART}=amount-meta])) > [${PART}=amount]`, raw({ gridRow: "2 / 4" })),
		];
		return (
			<li
				{...rest}
				data-slot="ledger-entry"
				data-current={current ? "" : undefined}
				data-muted={muted ? "" : undefined}
				mix={mergeMix(
					[
						when("&[data-muted]", raw({ opacity: "0.6" })),
						when("&[data-current] > *", bg("brand.tint")),
					],
					mix,
				)}
			>
				{href === undefined ? (
					<div mix={row}>{children}</div>
				) : (
					<a
						href={href}
						aria-current={current ? "true" : undefined}
						mix={[
							row,
							hover(bg("neutral.bg-tint-hover")),
							focusVisible(raw({ outline: "2px solid var(--ui-brand-bg-solid, Highlight)" })),
						]}
					>
						{children}
					</a>
				)}
			</li>
		);
	};
};

/**
 * The merchant or person at the row's start: a logo, an `Avatar` or an icon tile, about
 * 2.5rem square, centred across the row's lines.
 *
 * @example <Ledger.EntryMark><MerchantLogo /></Ledger.EntryMark>
 */
Ledger.EntryMark = function LedgerEntryMark(handle: Handle<Ledger.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="ledger-mark"
				{...rest}
				data-ledger-part="mark"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							placeItems: "center",
							alignSelf: "center",
							marginInlineEnd: "0.75rem",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Who the money went to or came from, truncated to one line.
 *
 * @example <Ledger.EntryTitle>Café Lumen</Ledger.EntryTitle>
 */
Ledger.EntryTitle = function LedgerEntryTitle(handle: Handle<Ledger.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="ledger-title"
				{...rest}
				data-ledger-part="title"
				mix={mergeMix([truncate(), weight("medium"), leading("snug")], mix)}
			/>
		);
	};
};

/**
 * A quiet line under the name: the category, the account, a time or "Pending".
 *
 * @example <Ledger.EntryMeta>Eating out · Pending</Ledger.EntryMeta>
 */
Ledger.EntryMeta = function LedgerEntryMeta(handle: Handle<Ledger.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="ledger-meta"
				{...rest}
				data-ledger-part="meta"
				mix={mergeMix([truncate(), text("xs"), fg("neutral.muted"), leading("snug")], mix)}
			/>
		);
	};
};

/**
 * The amount at the row's end, usually an `Amount` with `sign="ledger"`; it never wraps or
 * shrinks.
 *
 * @example <Ledger.EntryAmount><Amount value={-340} currency="EUR" sign="ledger" /></Ledger.EntryAmount>
 */
Ledger.EntryAmount = function LedgerEntryAmount(handle: Handle<Ledger.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="ledger-amount"
				{...rest}
				data-ledger-part="amount"
				mix={mergeMix(
					[
						raw({
							justifySelf: "end",
							textAlign: "end",
							whiteSpace: "nowrap",
							marginInlineStart: "0.75rem",
						}),
						weight("medium"),
						leading("snug"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A quiet line under the amount: the original currency, a split share, a note mark.
 *
 * @example <Ledger.EntryAmountMeta>Split 1/3</Ledger.EntryAmountMeta>
 */
Ledger.EntryAmountMeta = function LedgerEntryAmountMeta(handle: Handle<Ledger.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="ledger-amount-meta"
				{...rest}
				data-ledger-part="amount-meta"
				mix={mergeMix(
					[
						raw({
							justifySelf: "end",
							textAlign: "end",
							whiteSpace: "nowrap",
							marginInlineStart: "0.75rem",
						}),
						text("xs"),
						fg("neutral.muted"),
						leading("snug"),
					],
					mix,
				)}
			/>
		);
	};
};
