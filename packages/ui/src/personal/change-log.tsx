/**
 * A record of what changed across a personal site (a chapter posted, a note planted, a print
 * hung), each row dated and tagged with where it happened, optionally grouped by month. It
 * sits beside a site's sections as a log, separate from the way into them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as ElementProps, RemixNode } from "@remix-run/component";

import { mergeMix, raw } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";

import { resolveHeadingLevel, TAG_BY_LEVEL } from "../components/heading-scope.js";

/** The container rows lay themselves out against. */
const CONTAINER_NAME = "ui-change-log";

/** Log width from which a `row` sets date, tag and text on one line. */
const WIDE_WIDTH = "36rem";

/** How {@link ChangeLog.Date} writes its day when the caller passes no `format`. */
const DEFAULT_DATE_FORMAT: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };

/** The rule under each row and above each list. */
const RULE =
	"1px var(--ui-change-log-rule-style, solid) var(--ui-change-log-rule-color, var(--ui-neutral-border))";

/** Selects a row's date among its children, by the part marker the kit owns. */
const DATE = "[data-change-log-part='date']";

/** Selects a row's tag among its children. */
const TAG = "[data-change-log-part='tag']";

/** Selects a row's text among its children. */
const TEXT = "[data-change-log-part='text']";

/**
 * Prop types for {@link ChangeLog} and its compound parts.
 */
export namespace ChangeLog {
	/**
	 * `row` sets date, tag and text across one line on a wide log and the text under the date
	 * and tag on a narrow one; `stack` keeps the date in a margin with the tag over the text.
	 */
	export type Layout = "row" | "stack";

	/** What the log shares with its parts. */
	export interface Context {
		locale: string;
		layout: Layout;
	}

	/**
	 * The custom properties the log reads, set on it through `mix` or `style`; each falls back
	 * to the default look.
	 */
	export interface CustomProperties {
		/** The rule's colour under each row. */
		"--ui-change-log-rule-color"?: string;
		/** The rule's style, such as `dotted`; `none` drops it. */
		"--ui-change-log-rule-style"?: string;
		/** The rule over the first row, the row rule by default; `none` drops it under a ruled heading. */
		"--ui-change-log-top-rule"?: string;
		/** The width of the date's column. */
		"--ui-change-log-date-width"?: string;
		/** The width of the tag's column in a wide `row`. */
		"--ui-change-log-tag-width"?: string;
		/** The date's colour. */
		"--ui-change-log-date-fg"?: string;
		/** The date's typeface. */
		"--ui-change-log-date-font-family"?: string;
		/** The tag's text colour. */
		"--ui-change-log-tag-fg"?: string;
		/** The tag's dot; set it per tag to key each section by colour. */
		"--ui-change-log-tag-color"?: string;
		/** The tag's typeface. */
		"--ui-change-log-tag-font-family"?: string;
		/** The text's typeface. */
		"--ui-change-log-text-font-family"?: string;
		/** The text's size. */
		"--ui-change-log-text-font-size"?: string;
		/** A group heading's typeface. */
		"--ui-change-log-heading-font-family"?: string;
		/** A group heading's size. */
		"--ui-change-log-heading-font-size"?: string;
	}

	/** Every native `<div>` attribute, plus the changes and how each is drawn. */
	export interface Props<T> extends Omit<ElementProps<"div">, "children"> {
		items: readonly T[];
		/** Draws one change as a {@link ChangeLog.Row}, in order. */
		children: (item: T, index: number) => RemixNode;
		/**
		 * Names the group each change falls in, such as its month written out; consecutive
		 * changes in one group share a {@link ChangeLog.Group} headed by that name.
		 */
		group?: (item: T) => string;
		/** @default "row" */
		layout?: Layout;
		/** The locale every {@link ChangeLog.Date} is written in. @default "en-US" */
		locale?: string;
	}

	/** Every native `<section>` attribute, plus the name it is headed by. */
	export interface GroupProps extends ElementProps<"section"> {
		/** The group's heading, as the log's `group` names it. */
		label: string;
	}

	/** Every native `<li>` attribute; holds a date, a tag and the text. */
	export interface RowProps extends ElementProps<"li"> {}

	/** Every native `<time>` attribute, plus the day it states and how it is written. */
	export interface DateProps extends Omit<ElementProps<"time">, "datetime"> {
		/** The day, `YYYY-MM-DD`, read as a calendar date in UTC. */
		date: string;
		/** @default { day: "numeric", month: "short" } */
		format?: Intl.DateTimeFormatOptions;
		/** Replaces the formatted day as the visible text; `datetime` still carries `date`. */
		children?: RemixNode;
	}

	/** Every native `<span>` attribute; names where the change happened. */
	export interface TagProps extends ElementProps<"span"> {}

	/** Every native `<span>` attribute; says what changed, usually with a link to it. */
	export interface TextProps extends ElementProps<"span"> {}
}

/**
 * Renders the log as a size container holding one `<ol>` of rows, or with `group` one
 * {@link ChangeLog.Group} per run of changes sharing a name, in the order given. It shares
 * `locale` with every {@link ChangeLog.Date}.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the log.
 * @example
 * <ChangeLog items={changes} group={(change) => monthOf(change.date)}>
 * 	{(change) => (
 * 		<ChangeLog.Row>
 * 			<ChangeLog.Date date={change.date} />
 * 			<ChangeLog.Tag>{change.room}</ChangeLog.Tag>
 * 			<ChangeLog.Text>Planted <a href={change.href}>{change.title}</a></ChangeLog.Text>
 * 		</ChangeLog.Row>
 * 	)}
 * </ChangeLog>
 */
export function ChangeLog<T>(handle: Handle<ChangeLog.Props<T>, ChangeLog.Context>) {
	return () => {
		let { children, group, items, layout = "row", locale = "en-US", mix, ...rest } = handle.props;
		handle.context.set({ locale, layout });
		return (
			<div
				data-slot="change-log"
				{...rest}
				data-layout={layout}
				mix={mergeMix(
					[
						container(CONTAINER_NAME),
						raw({ boxSizing: "border-box", inlineSize: "100%" }),
						raw({ display: "grid", gap: "2.5rem" }),
					],
					mix,
				)}
			>
				{group === undefined ? (
					<Rows>{items.map((item, index) => children(item, index))}</Rows>
				) : (
					runs(items, group).map((run) => (
						<ChangeLog.Group label={run.label}>
							{run.entries.map(({ item, index }) => children(item, index))}
						</ChangeLog.Group>
					))
				)}
			</div>
		);
	};
}

/** One run of consecutive changes the log's `group` names alike. */
interface Run<T> {
	label: string;
	entries: { item: T; index: number }[];
}

/**
 * Splits the changes into runs of consecutive items sharing a group name, keeping each item's
 * index in the whole list, so a name that comes round again starts a new run below.
 */
function runs<T>(items: readonly T[], group: (item: T) => string): Run<T>[] {
	let result: Run<T>[] = [];
	items.forEach((item, index) => {
		let label = group(item);
		let last = result.at(-1);
		if (last?.label === label) last.entries.push({ item, index });
		else result.push({ label, entries: [{ item, index }] });
	});
	return result;
}

/** The `<ol>` a log or a group sets its rows in, under a rule. */
function Rows(handle: Handle<ElementProps<"ol">>) {
	return () => (
		<ol
			data-slot="change-log-rows"
			{...handle.props}
			mix={[
				raw({
					listStyle: "none",
					margin: 0,
					padding: 0,
					borderBlockStart: `var(--ui-change-log-top-rule, ${RULE})`,
				}),
			]}
		/>
	);
}

/**
 * One run of changes under its heading, as a `<section>` named by that heading; the heading
 * takes the element matching the nearest ambient heading level. The log draws one per group.
 *
 * @param handle Runtime handle carrying the host `<section>`'s props.
 * @returns The render function producing the group.
 * @example <ChangeLog.Group label="November 2026">…rows…</ChangeLog.Group>
 */
ChangeLog.Group = function ChangeLogGroup(handle: Handle<ChangeLog.GroupProps>) {
	return () => {
		let { children, label, mix, ...rest } = handle.props;
		let headingId = `${handle.id}-heading`;
		let level = resolveHeadingLevel(handle);
		let Tag = TAG_BY_LEVEL[level];
		return (
			<section
				data-slot="change-log-group"
				aria-labelledby={headingId}
				{...rest}
				mix={mergeMix([raw({ display: "grid", gap: "0.75rem" })], mix)}
			>
				<Tag
					id={headingId}
					data-slot="change-log-heading"
					data-heading-level={level}
					mix={[
						raw({
							margin: 0,
							fontFamily: "var(--ui-change-log-heading-font-family, inherit)",
							fontSize: "var(--ui-change-log-heading-font-size, 1.25rem)",
							fontWeight: 600,
							lineHeight: 1.25,
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					]}
				>
					{label}
				</Tag>
				<Rows>{children}</Rows>
			</section>
		);
	};
};

/**
 * One change as an `<li>` holding a {@link ChangeLog.Date}, a {@link ChangeLog.Tag} and its
 * {@link ChangeLog.Text}, placed by the log's `layout` and width and ruled off from the next.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the row.
 * @example <ChangeLog.Row>…</ChangeLog.Row>
 */
ChangeLog.Row = function ChangeLogRow(handle: Handle<ChangeLog.RowProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let log = handle.context.get(ChangeLog) as ChangeLog.Context | undefined;
		let dateColumn = "var(--ui-change-log-date-width, 5rem)";
		return (
			<li
				data-slot="change-log-row"
				{...rest}
				data-layout={log?.layout ?? "row"}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							alignItems: "baseline",
							gap: "0.25rem 1rem",
							paddingBlock: "0.75rem",
							borderBlockEnd: RULE,
							"&[data-layout='row']": {
								gridTemplateColumns: "auto minmax(0, 1fr)",
								[`& > ${TEXT}`]: { gridColumn: "1 / -1" },
							},
							"&[data-layout='stack']": {
								gridTemplateColumns: `${dateColumn} minmax(0, 1fr)`,
								[`& > ${DATE}`]: { gridColumn: "1", gridRow: "1 / span 2" },
								[`& > :not(${DATE})`]: { gridColumn: "2" },
							},
							[`@container ${CONTAINER_NAME} (min-width: ${WIDE_WIDTH})`]: {
								"&[data-layout='row']": {
									gridTemplateColumns: `${dateColumn} var(--ui-change-log-tag-width, 9rem) minmax(0, 1fr)`,
									columnGap: "1.5rem",
									[`& > ${DATE}`]: { gridColumn: "1", gridRow: "1" },
									[`& > ${TAG}`]: { gridColumn: "2", gridRow: "1" },
									[`& > ${TEXT}`]: { gridColumn: "3", gridRow: "1" },
									[`&:not(:has(> ${TAG})) > ${TEXT}`]: { gridColumn: "2 / -1" },
								},
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The day of the change as a `<time>`, in the log's locale and UTC, in muted tabular figures.
 *
 * @param handle Runtime handle carrying the host `<time>`'s props.
 * @returns The render function producing the date.
 * @example <ChangeLog.Date date="2026-11-21" />
 */
ChangeLog.Date = function ChangeLogDate(handle: Handle<ChangeLog.DateProps>) {
	return () => {
		let { children, date, format = DEFAULT_DATE_FORMAT, mix, ...rest } = handle.props;
		let log = handle.context.get(ChangeLog) as ChangeLog.Context | undefined;
		return (
			<time
				data-slot="change-log-date"
				{...rest}
				data-change-log-part="date"
				datetime={date}
				mix={mergeMix(
					[
						raw({
							fontFamily: "var(--ui-change-log-date-font-family, inherit)",
							fontSize: "0.9375rem",
							fontVariantNumeric: "tabular-nums",
							whiteSpace: "nowrap",
							color: "var(--ui-change-log-date-fg, var(--ui-neutral-fg-muted))",
						}),
					],
					mix,
				)}
			>
				{children ??
					new Intl.DateTimeFormat(log?.locale ?? "en-US", { ...format, timeZone: "UTC" }).format(
						new Date(`${date}T00:00:00Z`),
					)}
			</time>
		);
	};
};

/**
 * Where the change happened, such as a section of the site, in small capitals led by a dot in
 * `--ui-change-log-tag-color`, so a section keyed by colour reads at a glance.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the tag.
 * @example <ChangeLog.Tag style="--ui-change-log-tag-color: oklch(0.6 0.12 145)">Garden</ChangeLog.Tag>
 */
ChangeLog.Tag = function ChangeLogTag(handle: Handle<ChangeLog.TagProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="change-log-tag"
				{...rest}
				data-change-log-part="tag"
				mix={mergeMix(
					[
						raw({
							fontFamily: "var(--ui-change-log-tag-font-family, inherit)",
							fontSize: "0.75rem",
							fontWeight: 600,
							letterSpacing: "0.08em",
							textTransform: "uppercase",
							color: "var(--ui-change-log-tag-fg, var(--ui-brand-fg))",
							"&::before": {
								content: '""',
								display: "inline-block",
								inlineSize: "0.5rem",
								blockSize: "0.5rem",
								marginInlineEnd: "0.4rem",
								borderRadius: "50%",
								backgroundColor: "var(--ui-change-log-tag-color, currentColor)",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What changed, in the body size, usually a verb and a link to the thing as it is now.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the text.
 * @example <ChangeLog.Text>Hung <a href="/gallery/fog">Twelve fogs</a></ChangeLog.Text>
 */
ChangeLog.Text = function ChangeLogText(handle: Handle<ChangeLog.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="change-log-text"
				{...rest}
				data-change-log-part="text"
				mix={mergeMix(
					[
						raw({
							minInlineSize: 0,
							fontFamily: "var(--ui-change-log-text-font-family, inherit)",
							fontSize: "var(--ui-change-log-text-font-size, 1.0625rem)",
							lineHeight: 1.45,
							textWrap: "pretty",
							"& a": {
								color: "inherit",
								textDecorationLine: "underline",
								textUnderlineOffset: "0.2em",
							},
							"& a:hover": { color: "var(--ui-brand-fg)" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};
