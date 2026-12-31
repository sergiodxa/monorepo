/**
 * Table cells every CMS list shares, kept free of server-only imports so a browser test can
 * mount them. Each holds one line however narrow its column gets: a date never stacks into a
 * tall row, and a long path ends in an ellipsis inside its own cell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { font, text, truncate } from "@sdxc/u/typography";
import { Link } from "@sdxc/ui";
import { Table } from "@sdxc/ui/app/table";

import { parseTimestamp } from "~/app/models/post-values";

/** Props accepted by {@link DateCell}. */
interface DateCellProps {
	/**
	 * The moment in any form a stored timestamp takes: a `Date`, ISO or SQL text, or epoch
	 * seconds or milliseconds as a number or digits. `null` or an unreadable value renders `—`.
	 */
	date: Date | string | number | null | undefined;
	/**
	 * Reads the date as the day it names in UTC, the zone a post's publish day is written and
	 * shown in, so the list and the post agree wherever the author is.
	 */
	day?: boolean;
	/** Hides the cell in a content area 40rem wide or narrower, as the column's header does. */
	hideNarrow?: boolean;
}

/**
 * A row's date, relative within a week, on one line: in the viewer's zone, or in UTC for a
 * `day`.
 */
export function DateCell(handle: Handle<DateCellProps>) {
	return () => {
		let { date, day, hideNarrow } = handle.props;
		let time = date instanceof Date ? date.getTime() : parseTimestamp(date);
		return (
			<Table.DateCell
				date={Number.isNaN(time) ? null : new Date(time)}
				locale="en-US"
				local={!day}
				mix={[
					hideNarrow
						? raw({ "@container ui-app-content (max-width: 40rem)": { display: "none" } })
						: undefined,
				]}
			/>
		);
	};
}

/** Props accepted by {@link PathCell}. */
interface PathCellProps {
	/** The path or address, shown in full on hover. */
	path: string;
	/** The widest the column grows, as a CSS length. */
	maxInlineSize: string;
	/** Draws the path muted, for the secondary path in a row. */
	muted?: boolean;
	/** Makes the path a link to this address. */
	href?: string;
	/** Hides the cell in a content area 40rem wide or narrower, as the column's header does. */
	hideNarrow?: boolean;
}

/** A path in monospace, or a link to it, cut with an ellipsis at the cell's edge so it never runs into the next. */
export function PathCell(handle: Handle<PathCellProps>) {
	return () => {
		let { path, maxInlineSize, muted, href, hideNarrow } = handle.props;
		let pathMix = [
			raw({ display: "block" }),
			font("mono"),
			text("sm"),
			muted ? fg("neutral.muted") : undefined,
			truncate(),
		];
		return (
			<Table.Cell
				mix={[
					raw({ maxInlineSize }),
					hideNarrow
						? raw({ "@container ui-app-content (max-width: 40rem)": { display: "none" } })
						: undefined,
				]}
			>
				{href === undefined ? (
					<span title={path} mix={pathMix}>
						{path}
					</span>
				) : (
					<Link href={href} title={href} mix={pathMix}>
						{path}
					</Link>
				)}
			</Table.Cell>
		);
	};
}

/** Props accepted by {@link TextCell}. */
interface TextCellProps {
	/** The cell's text; empty or `null` renders `—`. */
	value: string | null;
	/** The widest the column grows, as a CSS length. */
	maxInlineSize: string;
	/** Hides the cell in a content area this wide or narrower, as the column's header does. */
	hideBelow?: "40rem" | "48rem";
	/** Sets the text in small monospace, for code such as a search query. */
	mono?: boolean;
}

/** The container queries a {@link TextCell} hides under, one per width it takes. */
const HIDE_BELOW = {
	"40rem": { "@container ui-app-content (max-width: 40rem)": { display: "none" } },
	"48rem": { "@container ui-app-content (max-width: 48rem)": { display: "none" } },
} as const;

/** Secondary text, such as a row's tags, on one muted line cut with an ellipsis at the cell's edge. */
export function TextCell(handle: Handle<TextCellProps>) {
	return () => {
		let { value, maxInlineSize, hideBelow, mono } = handle.props;
		return (
			<Table.Cell
				mix={[
					raw({ maxInlineSize }),
					hideBelow === undefined ? undefined : raw(HIDE_BELOW[hideBelow]),
				]}
			>
				<span
					title={value || undefined}
					mix={[
						raw({ display: "block" }),
						mono ? [font("mono"), text("xs")] : text("sm"),
						fg("neutral.muted"),
						truncate(),
					]}
				>
					{value || "—"}
				</span>
			</Table.Cell>
		);
	};
}
