/**
 * A Gantt chart: grouped rows of projects, each a name in a sticky list beside a bar on a shared
 * time axis, with months and weeks across the top and today's line through every row. A bar
 * fills with its progress and runs a hatched tail past its target when it is projected late.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { iife } from "@sdxc/iife";
import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";

import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import { ganttToday } from "./mixins/gantt-today.js";

/** Milliseconds in a day, the axis's unit. */
const DAY_MS = 86_400_000;

/** Container the chart names, so the list column narrows on a phone-narrow chart. */
const GANTT_CONTAINER = "ui-gantt";

/** Below this width the list column narrows and drops its trailing details. */
const NARROW = `@container ${GANTT_CONTAINER} (width < 40rem)`;

/** The width of one day on the axis, which every offset and length multiplies. */
const DAY = "var(--ui-gantt-day-width, 6px)";

/** The list column's width. */
const LIST = "var(--ui-gantt-list-width, 20rem)";

/** The height of a project row, which its bar centres in. */
const ROW = "var(--ui-gantt-row-height, 2.75rem)";

/** Prop types for {@link Gantt}, {@link Gantt.Group}, {@link Gantt.Item} and their parts. */
export namespace Gantt {
	/** Every string the chart shows or announces; `{…}` marks where a value goes. */
	export interface Labels {
		/** The today marker's name, such as "Today". */
		today: string;
		/** A bar's dates, such as "{start} to {end}". */
		schedule: string;
		/** A bar's progress, such as "{percent} complete". */
		progress: string;
		/** A late bar's projection, such as "projected to finish {date}". */
		projected: string;
		/** What a screen reader hears for an item without dates, such as "No dates". */
		unscheduled: string;
	}

	/** Props accepted by {@link Gantt}. */
	export interface Props extends Omit<TagProps<"div">, "children"> {
		/** The chart's accessible name. */
		label: string;
		/** The first day on the axis, as `YYYY-MM-DD`. */
		start: string;
		/** The last day on the axis, as `YYYY-MM-DD`. */
		end: string;
		/** Today, as `YYYY-MM-DD`; draws the line when it falls on the axis. */
		today?: string;
		/** Formats the month and day labels. @default "en" */
		locale?: string;
		labels: Labels;
		/** A {@link Gantt.Header} and the {@link Gantt.Group}s, in order. */
		children: RemixNode;
	}

	/** Context the chart hands its groups and items. */
	export interface Context {
		start: number;
		end: number;
		locale: string;
		labels: Labels;
	}

	/** Every native `<div>` attribute. */
	export interface HeaderProps extends TagProps<"div"> {}

	/** Every native `<section>` attribute. */
	export interface GroupProps extends TagProps<"section"> {}

	/** Every native `<div>` attribute. */
	export interface GroupHeaderProps extends TagProps<"div"> {}

	/** Every native `<h3>` attribute. */
	export interface GroupTitleProps extends TagProps<"h3"> {}

	/** Every native `<ul>` attribute. */
	export interface GroupItemsProps extends TagProps<"ul"> {}

	/** Every native `<li>` attribute, plus the schedule the row's bar is drawn from. */
	export interface ItemProps extends TagProps<"li"> {
		/** The first day, as `YYYY-MM-DD`; an item without `start` and `end` has no bar. */
		start?: string;
		/** The target day, as `YYYY-MM-DD`. */
		end?: string;
		/** How much is done, from 0 to 1, drawn as the bar's fill. */
		progress?: number;
		/** The day the work is projected to finish; past `end`, a hatched tail runs to it. */
		projectedEnd?: string;
	}

	/** The schedule an item resolves once for its name and bar. */
	export interface ItemContext {
		/** Whether the item has a readable start and end, so it draws a bar. */
		scheduled: boolean;
		/** Days from the axis's first day to the bar's start. */
		left: number;
		/** The bar's length in days. */
		length: number;
		/** Days past the bar's end the hatched tail runs, or 0 when it is on time. */
		late: number;
		/** The bar's fill, from 0 to 100. */
		percent: number;
		/** The schedule written out for a screen reader. */
		description: string;
	}

	/** Every native `<div>` attribute. */
	export interface ItemLabelProps extends TagProps<"div"> {}

	/** Every native `<span>` attribute. */
	export interface ItemSpanProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute, plus where the name links. */
	export interface ItemNameProps extends TagProps<"span"> {
		/** The project's page. */
		href?: string;
	}

	/** Every native `<div>` attribute; the children label the bar. */
	export interface ItemBarProps extends TagProps<"div"> {}
}

/**
 * Client island: an invisible marker that scrolls the chart to today once it is laid out,
 * so a narrow screen opens on the present. Loads from `@sdxc/ui/app/gantt#GanttToday`.
 */
export const GanttToday: EntryComponent<Record<never, never>> = clientEntry(
	"@sdxc/ui/app/gantt#GanttToday",
	function GanttToday() {
		return () => <span hidden data-slot="gantt-scroll" mix={[ganttToday()]} />;
	},
);

/**
 * Days from the epoch to a `YYYY-MM-DD` date, read as UTC so a time zone never shifts a bar.
 *
 * @param date The date.
 * @returns Whole days since 1970-01-01.
 */
export function ganttDay(date: string): number {
	return Math.round(Date.parse(`${date.slice(0, 10)}T00:00:00Z`) / DAY_MS);
}

/**
 * Days from the epoch to a date, or `fallback` when the date cannot be read, so a chart
 * whose range is missing or mistyped draws a one-day axis rather than failing to render.
 */
function readableDay(date: string | undefined, fallback: number): number {
	let day = typeof date === "string" ? ganttDay(date) : Number.NaN;
	return Number.isFinite(day) ? day : fallback;
}

/** A bar's fill up to its progress, growing toward `side`, the end of the timeline. */
function progressFill(side: "right" | "left"): string {
	return `linear-gradient(to ${side}, color-mix(in oklch, var(--ui-brand-bg-solid) 22%, var(--ui-neutral-bg-tint)) var(--ui-gantt-progress), transparent var(--ui-gantt-progress))`;
}

/** A calc() length `days` days along the axis. */
function along(days: number): string {
	return `calc(${days} * ${DAY})`;
}

/** Formats a day for a label, in UTC. */
function format(day: number, locale: string, options: Intl.DateTimeFormatOptions): string {
	return new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(
		new Date(day * DAY_MS),
	);
}

/**
 * Renders the chart inside its own scrolling box: the list column stays put while the axis
 * scrolls sideways, and the axis row stays put while the rows scroll. Size the box from
 * outside (a block size, or a flex parent) for the rows to scroll inside it.
 *
 * @example
 * <Gantt label="Gantt" start="2026-09-01" end="2027-03-31" today="2026-11-12" labels={labels}>
 * 	<Gantt.Group>
 * 		<Gantt.GroupHeader><Gantt.GroupTitle>Q4 2026</Gantt.GroupTitle></Gantt.GroupHeader>
 * 		<Gantt.GroupItems>
 * 			<Gantt.Item start="2026-10-01" end="2026-12-15" progress={0.6}>
 * 				<Gantt.ItemLabel><Gantt.ItemName href="/projects/checkout">Checkout v2</Gantt.ItemName></Gantt.ItemLabel>
 * 				<Gantt.ItemBar>Checkout v2</Gantt.ItemBar>
 * 			</Gantt.Item>
 * 		</Gantt.GroupItems>
 * 	</Gantt.Group>
 * </Gantt>
 */
export function Gantt(handle: Handle<Gantt.Props, Gantt.Context>) {
	return () => {
		let { label, start, end, today, locale = "en", labels, children, mix, ...rest } = handle.props;
		let first = readableDay(start, 0);
		let last = Math.max(first, readableDay(end, first));
		let span = last - first + 1;
		handle.context.set({ start: first, end: last, locale, labels });

		let months: Array<{ day: number; label: string }> = [];
		let weeks: number[] = [];
		for (let day = first; day <= last; day++) {
			let date = new Date(day * DAY_MS);
			if (date.getUTCDate() === 1 || day === first) {
				months.push({ day, label: format(day, locale, { month: "long" }) });
			}
			if (date.getUTCDay() === 1) weeks.push(day);
		}
		let firstMonday = weeks[0] ?? first;
		let todayDay = today === undefined ? undefined : ganttDay(today);
		let showsToday = todayDay !== undefined && todayDay >= first && todayDay <= last;

		return (
			<div
				{...rest}
				role="region"
				aria-label={label}
				data-slot="gantt"
				mix={mergeMix(
					[
						raw({
							container: `${GANTT_CONTAINER} / inline-size`,
							position: "relative",
							overflow: "auto",
							overscrollBehavior: "contain",
							minInlineSize: 0,
							backgroundColor: "var(--ui-bg, Canvas)",
							"--ui-gantt-track": along(span),
						}),
					],
					mix,
				)}
			>
				<div
					data-slot="gantt-grid"
					mix={[
						raw({
							position: "relative",
							display: "grid",
							gridTemplateColumns: `${LIST} var(--ui-gantt-track)`,
							alignContent: "start",
							minBlockSize: "100%",
							[NARROW]: { "--ui-gantt-list-width": "10rem" },
							inlineSize: "max-content",
							minInlineSize: "100%",
						}),
					]}
				>
					<div
						aria-hidden="true"
						data-slot="gantt-corner"
						mix={[
							raw({
								position: "sticky",
								insetBlockStart: "0",
								insetInlineStart: "0",
								zIndex: "6",
								gridRow: "1",
								gridColumn: "1",
								minBlockSize: "3.5rem",
								boxSizing: "border-box",
								backgroundColor: "var(--ui-bg, Canvas)",
								borderBlockEnd: "1px solid var(--ui-neutral-border)",
								borderInlineEnd: "1px solid var(--ui-neutral-border)",
							}),
						]}
					/>
					<div
						aria-hidden="true"
						data-slot="gantt-axis"
						mix={[
							raw({
								position: "sticky",
								insetBlockStart: "0",
								zIndex: "5",
								gridRow: "1",
								gridColumn: "2",
								minBlockSize: "3.5rem",
								backgroundColor: "var(--ui-bg, Canvas)",
								borderBlockEnd: "1px solid var(--ui-neutral-border)",
								fontSize: "0.75rem",
								lineHeight: "1rem",
								fontVariantNumeric: "tabular-nums",
								whiteSpace: "nowrap",
							}),
						]}
					>
						{months.map((month) => (
							<span
								data-slot="gantt-month"
								mix={[
									raw({
										position: "absolute",
										insetBlockStart: "0.625rem",
										insetInlineStart: along(month.day - first),
										paddingInlineStart: "0.375rem",
										color: "var(--ui-neutral-fg)",
										fontWeight: "500",
									}),
								]}
							>
								{month.label}
							</span>
						))}
						{weeks.map((week) => (
							<span
								mix={[
									raw({
										position: "absolute",
										insetBlockStart: "1.875rem",
										insetInlineStart: along(week - first),
										translate: "-50% 0",
										"&:dir(rtl)": { translate: "50% 0" },
										color: "var(--ui-neutral-fg-muted)",
										opacity: todayDay !== undefined && Math.abs(week - todayDay) < 4 ? "0" : "1",
									}),
								]}
							>
								{format(week, locale, { day: "numeric" })}
							</span>
						))}
						{iife(() => {
							if (!showsToday || todayDay === undefined) return null;
							return (
								<span
									data-slot="gantt-today-label"
									mix={[
										raw({
											position: "absolute",
											insetBlockStart: "1.625rem",
											insetInlineStart: along(todayDay - first + 0.5),
											translate: "-50% 0",
											"&:dir(rtl)": { translate: "50% 0" },
											minInlineSize: "1.5rem",
											blockSize: "1.5rem",
											paddingInline: "0.25rem",
											boxSizing: "border-box",
											borderRadius: "999px",
											display: "grid",
											placeItems: "center",
											fontWeight: "700",
											color: "var(--ui-brand-fg-on-solid, white)",
											backgroundColor: "var(--ui-brand-bg-solid)",
										}),
									]}
								>
									{format(todayDay, locale, { day: "numeric" })}
								</span>
							);
						})}
					</div>
					{children}
					<div
						aria-hidden="true"
						data-slot="gantt-weeks"
						mix={[
							raw({
								position: "absolute",
								insetBlock: "3.5rem 0",
								insetInlineStart: LIST,
								inlineSize: "var(--ui-gantt-track)",
								zIndex: "0",
								pointerEvents: "none",
								backgroundImage:
									"linear-gradient(to right, var(--ui-neutral-border) 1px, transparent 1px)",
								backgroundSize: `${along(7)} 100%`,
								backgroundPositionX: along(firstMonday - first),
								opacity: "0.45",
							}),
							mirrorInRtl(),
						]}
					/>
					{iife(() => {
						if (!showsToday || todayDay === undefined) return null;
						return (
							<div
								data-slot="gantt-today"
								mix={[
									raw({
										position: "absolute",
										insetBlock: "0",
										insetInlineStart: `calc(${LIST} + ${along(todayDay - first + 0.5)})`,
										inlineSize: "2px",
										translate: "-50% 0",
										"&:dir(rtl)": { translate: "50% 0" },
										zIndex: "2",
										pointerEvents: "none",
										backgroundColor: "var(--ui-brand-bg-solid)",
									}),
								]}
							>
								<span mix={[visuallyHidden()]}>
									{`${labels.today}: ${format(todayDay, locale, { dateStyle: "long" })}`}
								</span>
								<GanttToday />
							</div>
						);
					})}
				</div>
			</div>
		);
	};
}

/**
 * What heads the list column above the rows, such as Active and Closed tabs: it sits in the
 * chart's top-left corner wherever it is written, and stays put as the chart scrolls both ways.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the header.
 */
Gantt.Header = function GanttHeader(handle: Handle<Gantt.HeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="gantt-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "sticky",
							insetBlockStart: "0",
							insetInlineStart: "0",
							zIndex: "7",
							gridRow: "1",
							gridColumn: "1",
							display: "flex",
							alignItems: "center",
							minBlockSize: "3.5rem",
							paddingInline: "0.75rem",
							boxSizing: "border-box",
							backgroundColor: "var(--ui-bg, Canvas)",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
							borderInlineEnd: "1px solid var(--ui-neutral-border)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One group: its header row spanning list and axis, then its projects as a list, so a screen
 * reader hears each group's name before its rows.
 *
 * @param handle Runtime handle carrying the host `<section>`'s props.
 * @returns The render function producing the group.
 */
Gantt.Group = function GanttGroup(handle: Handle<Gantt.GroupProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<section
				data-slot="gantt-group"
				{...rest}
				mix={mergeMix([raw({ display: "contents" })], mix)}
			/>
		);
	};
};

/**
 * A group's header row: a tinted cell in the list column, sticky as the axis scrolls, holding
 * the title and any controls in the order written, over a fainter tint across the axis.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row.
 */
Gantt.GroupHeader = function GanttGroupHeader(handle: Handle<Gantt.GroupHeaderProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="gantt-group-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridColumn: "1 / -1",
							gridTemplateColumns: "subgrid",
						}),
					],
					mix,
				)}
			>
				<div
					mix={[
						raw({
							position: "sticky",
							insetInlineStart: "0",
							zIndex: "3",
							gridColumn: "1",
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							minBlockSize: "2.75rem",
							paddingInline: "0.75rem",
							boxSizing: "border-box",
							backgroundColor: "var(--ui-neutral-bg-tint)",
							borderInlineEnd: "1px solid var(--ui-neutral-border)",
						}),
					]}
				>
					{children}
				</div>
				<div
					aria-hidden="true"
					mix={[
						raw({ gridColumn: "2", backgroundColor: "var(--ui-neutral-bg-tint)", opacity: "0.6" }),
					]}
				/>
			</div>
		);
	};
};

/**
 * The group's name, such as a quarter, taking the header's spare width so controls written
 * after it sit at the end.
 *
 * @param handle Runtime handle carrying the host `<h3>`'s props.
 * @returns The render function producing the heading.
 */
Gantt.GroupTitle = function GanttGroupTitle(handle: Handle<Gantt.GroupTitleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<h3
				data-slot="gantt-group-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							flex: "1 1 auto",
							minInlineSize: 0,
							fontSize: "0.9375rem",
							lineHeight: "1.25rem",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			>
				{children}
			</h3>
		);
	};
};

/**
 * The group's list of {@link Gantt.Item} rows, spanning the list column and the axis.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list.
 */
Gantt.GroupItems = function GanttGroupItems(handle: Handle<Gantt.GroupItemsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="gantt-group-items"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridColumn: "1 / -1",
							gridTemplateColumns: "subgrid",
							margin: "0",
							padding: "0",
							listStyle: "none",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One project row: a {@link Gantt.ItemLabel} in the list column and a {@link Gantt.ItemBar}
 * on the axis. The row resolves its schedule once, so the bar draws it and the name writes it
 * out for a screen reader.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the row.
 */
Gantt.Item = function GanttItem(handle: Handle<Gantt.ItemProps, Gantt.ItemContext>) {
	return () => {
		let { start, end, progress, projectedEnd, mix, ...rest } = handle.props;
		let gantt = handle.context.get(Gantt);
		let { labels, locale } = gantt;
		let from = start === undefined ? undefined : ganttDay(start);
		let to = end === undefined ? undefined : ganttDay(end);
		let scheduled = from !== undefined && to !== undefined && to >= from;
		let projected = projectedEnd === undefined ? undefined : ganttDay(projectedEnd);
		let late = scheduled && projected !== undefined && to !== undefined && projected > to;
		let percent = Math.round(Math.min(Math.max(progress ?? 0, 0), 1) * 100);
		let description = iife(() => {
			if (!scheduled) return labels.unscheduled;
			let parts = [
				labels.schedule
					.replace("{start}", format(from!, locale, { dateStyle: "medium" }))
					.replace("{end}", format(to!, locale, { dateStyle: "medium" })),
			];
			if (progress !== undefined) parts.push(labels.progress.replace("{percent}", `${percent}%`));
			if (late) {
				parts.push(
					labels.projected.replace("{date}", format(projected!, locale, { dateStyle: "medium" })),
				);
			}
			return parts.join(", ");
		});
		handle.context.set({
			scheduled,
			left: scheduled ? from! - gantt.start : 0,
			length: scheduled ? to! - from! + 1 : 0,
			late: late ? projected! - to! : 0,
			percent,
			description,
		});

		return (
			<li
				{...rest}
				data-slot="gantt-item"
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridColumn: "1 / -1",
							gridTemplateColumns: "subgrid",
							blockSize: ROW,
							"&:hover > *": {
								backgroundColor: "color-mix(in oklch, var(--ui-neutral-bg-tint) 60%, transparent)",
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
 * The row's cell in the list column, sticky as the axis scrolls, holding its icon, name and
 * meta in the order written.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the cell.
 */
Gantt.ItemLabel = function GanttItemLabel(handle: Handle<Gantt.ItemLabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="gantt-item-label"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "sticky",
							insetInlineStart: "0",
							zIndex: "3",
							gridColumn: "1",
							display: "flex",
							alignItems: "center",
							gap: "0.625rem",
							minInlineSize: 0,
							paddingInline: "0.75rem 0.75rem",
							boxSizing: "border-box",
							fontSize: "0.875rem",
							lineHeight: "1.25rem",
							color: "var(--ui-neutral-fg-emphasis)",
							backgroundColor: "var(--ui-bg, Canvas)",
							borderInlineEnd: "1px solid var(--ui-neutral-border)",
							borderBlockEnd: "1px solid var(--ui-neutral-border-subtle, transparent)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A 16px glyph for the project, in the list cell or on the bar, hidden from assistive
 * technology since the name names the project.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the glyph.
 */
Gantt.ItemIcon = function GanttItemIcon(handle: Handle<Gantt.ItemSpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="gantt-item-icon"
				aria-hidden="true"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "inline-flex",
							flexShrink: "0",
							"& > svg": { inlineSize: "1rem", blockSize: "1rem" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The project's name, truncated to the list column and a quiet link with an `href`, followed
 * by the row's schedule written out for a screen reader.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the name.
 * @example <Gantt.ItemName href="/projects/checkout">Checkout v2</Gantt.ItemName>
 */
Gantt.ItemName = function GanttItemName(handle: Handle<Gantt.ItemNameProps>) {
	return () => {
		let { children, href, mix, ...rest } = handle.props;
		let item = handle.context.get(Gantt.Item) as Gantt.ItemContext | undefined;
		return (
			<span
				data-slot="gantt-item-name"
				{...rest}
				mix={mergeMix(
					[
						raw({
							flex: "1 1 auto",
							minInlineSize: 0,
							whiteSpace: "nowrap",
							overflow: "hidden",
							textOverflow: "ellipsis",
						}),
					],
					mix,
				)}
			>
				{href === undefined ? (
					children
				) : (
					<a
						href={href}
						mix={[
							raw({
								color: "inherit",
								textDecoration: "none",
								outline: "none",
								"&:hover": { textDecoration: "underline" },
								"&:focus-visible": {
									borderRadius: "0.25rem",
									boxShadow: "0 0 0 2px var(--ui-brand-ring)",
								},
							}),
						]}
					>
						{children}
					</a>
				)}
				{item === undefined ? null : (
					<span mix={[visuallyHidden()]}>{`, ${item.description}`}</span>
				)}
			</span>
		);
	};
};

/**
 * Trailing details at the end of the list cell, such as the lead's avatar and a status; a
 * phone-narrow chart drops them.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the details.
 */
Gantt.ItemMeta = function GanttItemMeta(handle: Handle<Gantt.ItemSpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="gantt-item-meta"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "inline-flex",
							alignItems: "center",
							gap: "0.5rem",
							flexShrink: "0",
							[NARROW]: { display: "none" },
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The row's cell on the axis: its bar from the row's schedule, filled with its progress and
 * trailed by a hatched tail when late, labelled by the children (a name, a glyph, a trailing
 * sparkline). A row without dates draws no bar and sets the children as a muted note at the
 * axis's start instead, such as "No dates yet". The cell is hidden from assistive technology,
 * since the name already writes the schedule out.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the cell.
 * @example <Gantt.ItemBar><Gantt.ItemIcon><BoxIcon /></Gantt.ItemIcon>Checkout v2</Gantt.ItemBar>
 */
Gantt.ItemBar = function GanttItemBar(handle: Handle<Gantt.ItemBarProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let item = handle.context.get(Gantt.Item) as Gantt.ItemContext | undefined;
		return (
			<div
				aria-hidden="true"
				data-slot="gantt-item-track"
				{...rest}
				mix={mergeMix(
					[raw({ position: "relative", zIndex: "1", gridColumn: "2", minInlineSize: 0 })],
					mix,
				)}
			>
				{iife(() => {
					if (item === undefined || !item.scheduled) {
						return (
							<span
								mix={[
									raw({
										position: "absolute",
										insetBlock: "0",
										insetInlineStart: "0.75rem",
										display: "flex",
										alignItems: "center",
										fontSize: "0.75rem",
										color: "var(--ui-neutral-fg-muted)",
										whiteSpace: "nowrap",
									}),
								]}
							>
								{children}
							</span>
						);
					}
					let { left, length, late, percent } = item;
					return (
						<>
							{late === 0 ? null : (
								<span
									data-slot="gantt-late"
									mix={[
										raw({
											position: "absolute",
											insetBlock: "0.4375rem",
											insetInlineStart: along(left + length - 0.5),
											inlineSize: along(late + 0.5),
											borderRadius: "0 0.375rem 0.375rem 0",
											border:
												"1px dashed color-mix(in oklch, var(--ui-danger-fg) 60%, transparent)",
											borderInlineStart: "0",
											backgroundImage:
												"repeating-linear-gradient(-45deg, color-mix(in oklch, var(--ui-danger-fg) 22%, transparent) 0 2px, transparent 2px 7px)",
										}),
									]}
								/>
							)}
							<span
								data-slot="gantt-bar"
								style={`--ui-gantt-progress:${percent}%`}
								mix={[
									raw({
										position: "absolute",
										insetBlock: "0.4375rem",
										insetInlineStart: along(left),
										inlineSize: along(length),
										boxSizing: "border-box",
										borderRadius: "0.375rem",
										border: "1px solid var(--ui-neutral-border)",
										backgroundColor: "var(--ui-neutral-bg-tint)",
										backgroundImage: progressFill("right"),
									}),
									when("&:dir(rtl)", raw({ backgroundImage: progressFill("left") })),
								]}
							/>
							<span
								data-slot="gantt-bar-label"
								mix={[
									raw({
										position: "absolute",
										insetBlock: "0",
										insetInlineStart: `calc(${along(left)} + 0.625rem)`,
										display: "flex",
										alignItems: "center",
										gap: "0.5rem",
										fontSize: "0.8125rem",
										lineHeight: "1.25rem",
										fontWeight: "500",
										color: "var(--ui-neutral-fg-emphasis)",
										whiteSpace: "nowrap",
										pointerEvents: "none",
									}),
								]}
							>
								{children}
							</span>
						</>
					);
				})}
			</div>
		);
	};
};

/**
 * What follows the name on the bar, such as a burn-up sparkline, in the brand colour.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the details.
 */
Gantt.ItemTrailing = function GanttItemTrailing(handle: Handle<Gantt.ItemSpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="gantt-item-trailing"
				{...rest}
				mix={mergeMix([raw({ display: "inline-flex", color: "var(--ui-brand-fg)" })], mix)}
			/>
		);
	};
};
