/**
 * A "find a time" grid: one row per person over one day's hours, their busy blocks and the hours
 * outside their working day drawn on a track, and the suggested slots everyone can make as bands
 * across every row. The names stay put while the tracks scroll sideways inside their own box.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixElement, RemixNode } from "@remix-run/component";

import { Fragment } from "@remix-run/component";
import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { at } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

/** The container the grid queries to narrow its names column on a small screen. */
const CONTAINER = "ui-free-busy";

/** The names column's width. */
const NAMES = "var(--ui-free-busy-names, 11rem)";

/** The names column's width inside a narrow container. */
const NARROW_NAMES = "var(--ui-free-busy-names-narrow, 7.5rem)";

/** The tracks column's least width, under which the grid scrolls sideways. */
const TRACKS = "var(--ui-free-busy-tracks, 36rem)";

/** The corner of a slot's band. */
const BAND_RADIUS = "0.5rem";

/** The space a band keeps from the grid's frame, and its label from the band's edges. */
const SLOT_GAP = "0.25rem";

/** The height of the row that holds the slots' labels, over the hours. */
const SLOT_ROW = "2rem";

/** A slot whose column barely fits a time, such as half an hour of a long day; its text tightens. */
const NARROW_SLOT = "@container (max-width: 2.25rem)";

/** The column granularity when `step` is unset. */
const DEFAULT_STEP = 30;

/** The room one hour's label needs beside its neighbours, in rem; under it, every other one shows. */
const HOUR_LABEL_ROOM = 3.25;

/** The container the hour labels measure their room in. */
const AXIS_CONTAINER = "ui-free-busy-axis";

/** A minute as `H:MM` on a 24-hour clock, the formatter used when none is given. */
function defaultFormatTime(minute: number): string {
	let hours = Math.floor(minute / 60) % 24;
	let rest = Math.round(minute % 60);
	return `${hours}:${String(rest).padStart(2, "0")}`;
}

/** Prop types for {@link FreeBusy}. */
export namespace FreeBusy {
	/** Every string a row announces; `{times}` marks where its ranges go. */
	export interface Labels {
		/** A row with busy time, such as "Busy {times}". */
		busy: string;
		/** A row with nothing booked, such as "Free all day". */
		free: string;
	}

	/** A busy stretch on one person's day. */
	export interface Busy {
		/** Minutes from midnight. */
		start: number;
		/** Minutes from midnight. */
		end: number;
		/** Shown on the block and read in the row's summary in place of nothing. */
		title?: string;
		/** Draws it hatched, for an invitation not yet answered. */
		tentative?: boolean;
	}

	/** A stretch of minutes from midnight. */
	export interface Range {
		start: number;
		end: number;
	}

	/** A suggested time everyone can make, drawn as a band across every row. */
	export interface Slot {
		/** Minutes from midnight. */
		start: number;
		/** Minutes from midnight. */
		end: number;
		/** Makes the slot's label a link, such as one that books it. */
		href?: string;
		/** The slot's visible name, such as "10:00 – 10:30". */
		label: string;
		/** Outlines the band in the brand colour and sets `aria-current` on its link. */
		selected?: boolean;
	}

	/** An hour label on the axis. */
	export interface Hour {
		/** Minutes from midnight. */
		minute: number;
		label: string;
	}

	/** Props accepted by {@link FreeBusy}, generic over the records it draws a row for. */
	export interface Props<T> extends Omit<TagProps<"div">, "children"> {
		/** The grid's accessible name, such as "Availability on November 18". */
		label: string;
		/** The first visible minute from midnight, such as 480. */
		start: number;
		/** The last visible minute from midnight, such as 1140. */
		end: number;
		/** Minutes per column; the track's faint lines fall on it. @default 30 */
		step?: number;
		/** The axis labels; each also draws an hour line down the tracks. */
		hours: Hour[];
		/** The people compared, one row each, top to bottom. */
		items: readonly T[];
		/** Draws one person's row as a {@link FreeBusy.Person}; set `key` on it. */
		children: (item: T, index: number) => RemixNode;
		slots?: Slot[];
		/** The present minute, drawn as a thin line. */
		now?: number;
		/** Writes the minutes in each row's summary. @default H:MM on a 24-hour clock */
		formatTime?: (minute: number) => string;
		labels: Labels;
	}

	/** What the grid hands every row: the visible range and how a row's summary reads. */
	export interface Context {
		start: number;
		end: number;
		format: (minute: number) => string;
		labels: Labels;
	}

	/** Every native `<div>` attribute for the name cell, plus the day the row's track draws. */
	export interface PersonProps extends TagProps<"div"> {
		/** Their busy stretches; the row's hidden summary reads them in order. */
		busy: Busy[];
		/** Outside their working hours, drawn as a hatch on a tint. */
		outside?: Range[];
	}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}
}

/**
 * Renders the grid: a sticky column of names beside a track per person, under an axis of hours
 * and a row of slot labels. Every block is placed as a percentage of the visible range, so it
 * lines up at any width; each name carries a hidden summary of that person's busy times.
 *
 * @example
 * <FreeBusy label="Availability" start={480} end={1140} hours={hours} labels={labels} items={people}>
 * 	{(person) => (
 * 		<FreeBusy.Person key={person.id} busy={person.busy}>
 * 			<FreeBusy.Name>{person.name}</FreeBusy.Name>
 * 		</FreeBusy.Person>
 * 	)}
 * </FreeBusy>
 */
export function FreeBusy<T>(handle: Handle<FreeBusy.Props<T>, FreeBusy.Context>) {
	return () => {
		let {
			label,
			start,
			end,
			step,
			hours,
			items,
			children,
			slots = [],
			now,
			formatTime,
			labels,
			mix,
			...rest
		} = handle.props;
		let span = Math.max(1, end - start);
		let format = formatTime ?? defaultFormatTime;
		let columnStep = step ?? DEFAULT_STEP;
		let percent = (minute: number) =>
			`${((Math.min(end, Math.max(start, minute)) - start) / span) * 100}%`;
		let width = (from: number, to: number) =>
			`${((Math.min(end, to) - Math.max(start, from)) / span) * 100}%`;
		let hasSlots = slots.length > 0;
		let axisRow = hasSlots ? 2 : 1;
		let firstPersonRow = axisRow + 1;
		let lastRow = axisRow + items.length;
		handle.context.set({ start, end, format, labels });

		return (
			<div
				{...rest}
				role="group"
				aria-label={label}
				data-slot="free-busy"
				mix={mergeMix(
					[
						raw({
							containerName: CONTAINER,
							containerType: "inline-size",
							minInlineSize: "0",
							maxInlineSize: "100%",
							overflowX: "auto",
							overscrollBehaviorInline: "contain",
							fontVariantNumeric: "tabular-nums",
						}),
					],
					mix,
				)}
			>
				<div
					data-slot="free-busy-grid"
					style={`--ui-free-busy-step: ${(columnStep / span) * 100}%`}
					mix={[
						raw({
							position: "relative",
							display: "grid",
							gridTemplateColumns: `${NAMES} minmax(${TRACKS}, 1fr)`,
							minInlineSize: "min-content",
							[`@container ${CONTAINER} (max-width: 30rem)`]: {
								gridTemplateColumns: `${NARROW_NAMES} minmax(${TRACKS}, 1fr)`,
							},
						}),
					]}
				>
					{hasSlots ? (
						<>
							<span
								aria-hidden="true"
								mix={[stickyCell(), raw({ gridRow: "1", gridColumn: "1" })]}
							/>
							<div
								data-slot="free-busy-slots"
								mix={[
									raw({
										position: "relative",
										gridRow: "1",
										gridColumn: "2",
										zIndex: "3",
										blockSize: SLOT_ROW,
									}),
								]}
							>
								{slots.map((slot) => (
									<SlotLabel
										slot={slot}
										left={percent(slot.start)}
										width={width(slot.start, slot.end)}
									/>
								))}
							</div>
						</>
					) : null}
					<span
						aria-hidden="true"
						mix={[
							stickyCell(),
							raw({
								gridRow: `${axisRow}`,
								gridColumn: "1",
								borderBlockEnd: "1px solid var(--ui-neutral-border)",
							}),
						]}
					/>
					<div
						aria-hidden="true"
						data-slot="free-busy-axis"
						mix={[
							raw({
								position: "relative",
								gridRow: `${axisRow}`,
								gridColumn: "2",
								containerName: AXIS_CONTAINER,
								containerType: "inline-size",
								blockSize: "1.5rem",
								borderBlockEnd: "1px solid var(--ui-neutral-border)",
								fontSize: "0.6875rem",
								lineHeight: "1.5rem",
								color: "var(--ui-neutral-fg-muted)",
							}),
						]}
					>
						{hours.map((hour, index) => (
							<span
								data-spare={
									isSpare(index, hours.length) && !isCrossed(hour.minute, slots) ? "" : undefined
								}
								data-minute={hour.minute}
								data-crossed={isCrossed(hour.minute, slots) ? "" : undefined}
								style={`inset-inline-start: ${percent(hour.minute)}`}
								mix={[
									raw({
										position: "absolute",
										insetBlock: "0",
										display: "flex",
										justifyContent: "center",
										inlineSize: "0",
										whiteSpace: "nowrap",
										"&[data-crossed]": { visibility: "hidden" },
										"&[data-minute]:first-child": { justifyContent: "start" },
										"&[data-minute]:last-child": { justifyContent: "end" },
									}),
									when("&[data-spare]", [
										raw({ visibility: "hidden" }),
										at(
											`${(hours.length - 1) * HOUR_LABEL_ROOM}rem`,
											AXIS_CONTAINER,
											raw({ visibility: "visible" }),
										),
									]),
								]}
							>
								{hour.label}
							</span>
						))}
					</div>
					<div
						aria-hidden="true"
						data-slot="free-busy-lines"
						style={`grid-row: ${firstPersonRow} / ${lastRow + 1}`}
						mix={[
							raw({
								position: "relative",
								gridColumn: "2",
								zIndex: "0",
								pointerEvents: "none",
								backgroundImage: stepLines("right"),
								"&:dir(rtl)": { backgroundImage: stepLines("left") },
							}),
						]}
					>
						{hours.map((hour) => (
							<span
								style={`inset-inline-start: ${percent(hour.minute)}`}
								mix={[
									raw({
										position: "absolute",
										insetBlock: "0",
										inlineSize: "1px",
										backgroundColor: "var(--ui-neutral-border)",
									}),
								]}
							/>
						))}
					</div>
					{items.map((item, index) => (
						<RowPlacement row={firstPersonRow + index}>{children(item, index)}</RowPlacement>
					))}
					<div
						aria-hidden="true"
						data-slot="free-busy-overlay"
						style={`grid-row: 1 / ${lastRow + 1}`}
						mix={[
							raw({
								position: "relative",
								gridColumn: "2",
								zIndex: "2",
								pointerEvents: "none",
							}),
						]}
					>
						{slots.map((slot) => (
							<span
								data-slot="free-busy-band"
								data-selected={slot.selected ? "" : undefined}
								style={`inset-inline-start: ${percent(slot.start)}; inline-size: ${width(slot.start, slot.end)}`}
								mix={[
									raw({
										position: "absolute",
										insetBlock: SLOT_GAP,
										boxSizing: "border-box",
										borderRadius: BAND_RADIUS,
										backgroundColor:
											"color-mix(in oklch, var(--ui-brand-bg-solid) 12%, transparent)",
										"&[data-selected]": {
											backgroundColor:
												"color-mix(in oklch, var(--ui-brand-bg-solid) 18%, transparent)",
											boxShadow: "inset 0 0 0 2px var(--ui-brand-bg-solid)",
										},
									}),
								]}
							/>
						))}
						{now === undefined || now < start || now > end ? null : (
							<span
								data-slot="free-busy-now"
								style={`inset-inline-start: ${percent(now)}`}
								mix={[
									raw({
										position: "absolute",
										insetBlockStart: hasSlots ? SLOT_ROW : "0",
										insetBlockEnd: "0",
										inlineSize: "2px",
										marginInlineStart: "-1px",
										backgroundColor: "var(--ui-free-busy-now, var(--ui-danger-bg-solid, crimson))",
									}),
								]}
							/>
						)}
					</div>
				</div>
			</div>
		);
	};
}

/** A row's summary: its busy ranges, each with its title when it has one, or the free label. */
function summarize(
	busy: FreeBusy.Busy[],
	format: (minute: number) => string,
	labels: FreeBusy.Labels,
): string {
	if (busy.length === 0) return labels.free;
	let times = [...busy]
		.sort((a, b) => a.start - b.start)
		.map((block) => {
			let range = `${format(block.start)}–${format(block.end)}`;
			return block.title === undefined ? range : `${block.title} ${range}`;
		})
		.join(", ");
	return labels.busy.replace("{times}", times);
}

/**
 * True for a label that gives way when the hours crowd: every other one, keeping the first and
 * the last, whose neighbour gives way too.
 */
function isSpare(index: number, count: number): boolean {
	return index !== 0 && index !== count - 1 && (index % 2 === 1 || index === count - 2);
}

/** True where the outline of the selected band would strike through an hour's label. */
function isCrossed(minute: number, slots: FreeBusy.Slot[]): boolean {
	return slots.some((slot) => slot.selected && (slot.start === minute || slot.end === minute));
}

/**
 * A slot's label in the top row: a link when it books something, focusable and clickable. Its box
 * is placed as its band is, so both land on the same pixels, and the label fills the box less an
 * even gap, with concentric corners. Text wider than that grows it evenly to both sides.
 */
function SlotLabel(handle: Handle<{ slot: FreeBusy.Slot; left: string; width: string }>) {
	return () => {
		let { slot, left, width } = handle.props;
		let props = {
			"data-slot": "free-busy-slot",
			"data-selected": slot.selected ? "" : undefined,
			mix: [
				raw({
					boxSizing: "border-box",
					display: "flex",
					alignItems: "center",
					justifyContent: "center",
					flexShrink: "0",
					minInlineSize: "100%",
					borderRadius: `calc(${BAND_RADIUS} - ${SLOT_GAP})`,
					fontSize: "0.6875rem",
					fontWeight: "600",
					whiteSpace: "nowrap",
					color: "var(--ui-brand-fg)",
					textDecoration: "none",
					outline: "none",
					[NARROW_SLOT]: { fontSize: "0.625rem", letterSpacing: "-0.03em" },
				}),
				when("&[href]:hover", raw({ backgroundColor: "var(--ui-brand-bg-tint-hover)" })),
				when(
					"&[data-selected]",
					raw({
						backgroundColor: "var(--ui-brand-bg-solid)",
						color: "var(--ui-brand-fg-on-solid, white)",
					}),
				),
				when("&:focus-visible", raw({ boxShadow: "0 0 0 2px var(--ui-brand-ring)" })),
			],
		};
		return (
			<span
				style={`inset-inline-start: ${left}; inline-size: ${width}`}
				mix={[
					raw({
						position: "absolute",
						insetBlock: `calc(2 * ${SLOT_GAP}) 0`,
						containerType: "inline-size",
						boxSizing: "border-box",
						display: "flex",
						justifyContent: "center",
						paddingInline: SLOT_GAP,
					}),
				]}
			>
				{slot.href === undefined ? (
					<span {...props}>{slot.label}</span>
				) : (
					<a href={slot.href} aria-current={slot.selected ? "true" : undefined} {...props}>
						{slot.label}
					</a>
				)}
			</span>
		);
	};
}

/**
 * The faint lines of the column granularity, counted from the day's start so every other one
 * lands under its hour line.
 *
 * @param end The side the day runs toward.
 */
function stepLines(end: "left" | "right"): string {
	return `repeating-linear-gradient(to ${end}, color-mix(in oklch, var(--ui-neutral-border) 50%, transparent) 0 1px, transparent 1px var(--ui-free-busy-step))`;
}

/** The name cells' shared look: pinned to the start edge while the tracks scroll under it. */
function stickyCell() {
	return raw({
		position: "sticky",
		insetInlineStart: "0",
		zIndex: "4",
		boxSizing: "border-box",
		minInlineSize: "0",
		backgroundColor: "var(--ui-bg, Canvas)",
		borderInlineEnd: "1px solid var(--ui-neutral-border)",
	});
}

/** What {@link RowPlacement} hands the row drawn inside it. */
interface RowPlacementContext {
	row: number;
}

/**
 * Hands the row the caller drew its grid line, so each {@link FreeBusy.Person} lands on its own
 * row beside the grid lines, bands and now line drawn across every row. It adds no element.
 */
function RowPlacement(handle: Handle<{ row: number; children: RemixNode }, RowPlacementContext>) {
	return () => {
		handle.context.set({ row: handle.props.row });
		return <>{handle.props.children}</>;
	};
}

/** Reads the grid's context, or the whole day with no labels outside a grid. */
function freeBusyOf(handle: Handle<object, object>): FreeBusy.Context {
	let context = handle.context.get(FreeBusy) as FreeBusy.Context | undefined;
	return (
		context ?? {
			start: 0,
			end: 1440,
			format: defaultFormatTime,
			labels: { busy: "{times}", free: "" },
		}
	);
}

/** True for a Remix element of component `type`. */
function isElementOf(node: unknown, type: unknown): node is RemixElement {
	return typeof node === "object" && node !== null && "type" in node && node.type === type;
}

/**
 * Splits `node` into the elements of `type` and everything else, looking through arrays and
 * fragments, so the name cell draws an avatar before the column of name and detail.
 */
function split(node: RemixNode, type: unknown, found: RemixNode[], rest: RemixNode[]): void {
	if (Array.isArray(node)) {
		for (let child of node) split(child, type, found, rest);
		return;
	}
	if (isElementOf(node, type)) found.push(node);
	else if (isElementOf(node, Fragment)) split(node.props.children as RemixNode, type, found, rest);
	else if (node !== null && node !== undefined && node !== false) rest.push(node);
}

/**
 * One person's row: a sticky name cell holding the parts it is given and a hidden summary of
 * `busy`, and a track drawing `outside` hatched and each busy block at its minutes. An
 * {@link FreeBusy.Avatar} leads the cell wherever it is written; the rest stack beside it.
 *
 * @example
 * <FreeBusy.Person data-id="ana" busy={[{ start: 540, end: 600 }]} outside={[{ start: 1020, end: 1140 }]}>
 * 	<FreeBusy.Name>Ana</FreeBusy.Name>
 * 	<FreeBusy.Detail>Lisbon · 2:00 PM local</FreeBusy.Detail>
 * </FreeBusy.Person>
 */
FreeBusy.Person = function FreeBusyPerson(handle: Handle<FreeBusy.PersonProps>) {
	return () => {
		let { busy, outside, children, mix, ...rest } = handle.props;
		let { start, end, format, labels } = freeBusyOf(handle);
		let placement = handle.context.get(RowPlacement) as RowPlacementContext | undefined;
		let row = placement?.row ?? 1;
		let span = Math.max(1, end - start);
		let percent = (minute: number) =>
			`${((Math.min(end, Math.max(start, minute)) - start) / span) * 100}%`;
		let width = (from: number, to: number) =>
			`${((Math.min(end, to) - Math.max(start, from)) / span) * 100}%`;
		let visible = (range: FreeBusy.Range) => range.end > start && range.start < end;
		let place = (range: FreeBusy.Range) =>
			`inset-inline-start: ${percent(range.start)}; inline-size: ${width(range.start, range.end)}`;
		let avatars: RemixNode[] = [];
		let parts: RemixNode[] = [];
		split(children, FreeBusy.Avatar, avatars, parts);
		return (
			<>
				<div
					data-slot="free-busy-person"
					{...rest}
					style={`grid-row: ${row}`}
					mix={mergeMix(
						[
							stickyCell(),
							raw({
								gridColumn: "1",
								display: "flex",
								alignItems: "center",
								gap: "0.5rem",
								paddingBlock: "0.375rem",
								paddingInline: "0.5rem",
								borderBlockEnd: "1px solid var(--ui-neutral-border)",
							}),
						],
						mix,
					)}
				>
					{avatars}
					<span mix={[raw({ display: "flex", flexDirection: "column", minInlineSize: "0" })]}>
						{parts}
						<span data-slot="free-busy-summary" mix={[visuallyHidden()]}>
							{summarize(busy, format, labels)}
						</span>
					</span>
				</div>
				<div
					aria-hidden="true"
					data-slot="free-busy-track"
					style={`grid-row: ${row}`}
					mix={[
						raw({
							position: "relative",
							zIndex: "1",
							gridColumn: "2",
							minBlockSize: "2.75rem",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
						}),
					]}
				>
					{(outside ?? []).filter(visible).map((range) => (
						<span
							data-slot="free-busy-outside"
							style={place(range)}
							mix={[
								raw({
									position: "absolute",
									insetBlock: "0",
									backgroundColor: "var(--ui-neutral-bg-tint)",
									backgroundImage:
										"repeating-linear-gradient(135deg, transparent 0 4px, color-mix(in oklch, var(--ui-neutral-fg-muted) 22%, transparent) 4px 5px)",
								}),
							]}
						/>
					))}
					{busy.filter(visible).map((block) => (
						<span
							data-slot="free-busy-block"
							data-start={block.start}
							data-end={block.end}
							data-tentative={block.tentative ? "" : undefined}
							title={block.title}
							style={place(block)}
							mix={[
								raw({
									position: "absolute",
									insetBlock: "0.375rem",
									boxSizing: "border-box",
									alignContent: "center",
									paddingInline: "0.375rem",
									overflow: "hidden",
									borderRadius: "0.375rem",
									boxShadow: "0 0 0 1px var(--ui-bg, Canvas)",
									fontSize: "0.6875rem",
									fontWeight: "500",
									whiteSpace: "nowrap",
									textOverflow: "ellipsis",
									color: "var(--ui-neutral-fg-emphasis)",
									backgroundColor:
										"color-mix(in oklch, var(--ui-neutral-fg-muted) 32%, var(--ui-bg, Canvas))",
									"&[data-tentative]": {
										backgroundColor: "var(--ui-bg, Canvas)",
										backgroundImage:
											"repeating-linear-gradient(135deg, transparent 0 4px, color-mix(in oklch, var(--ui-neutral-fg-muted) 32%, transparent) 4px 8px)",
										boxShadow:
											"inset 0 0 0 1px color-mix(in oklch, var(--ui-neutral-fg-muted) 45%, transparent)",
									},
								}),
							]}
						>
							{block.title}
						</span>
					))}
				</div>
			</>
		);
	};
};

/**
 * The person's picture or mark, at 1.75rem before the name and hidden from assistive tech,
 * since the name says who it is.
 *
 * @example <FreeBusy.Avatar><Avatar name="Ana" /></FreeBusy.Avatar>
 */
FreeBusy.Avatar = function FreeBusyAvatar(handle: Handle<FreeBusy.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				aria-hidden="true"
				data-slot="free-busy-avatar"
				{...rest}
				mix={mergeMix(
					[raw({ display: "flex", flexShrink: "0", inlineSize: "1.75rem", blockSize: "1.75rem" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * The person's name, on one line cut with an ellipsis when the names column narrows.
 *
 * @example <FreeBusy.Name>Ana</FreeBusy.Name>
 */
FreeBusy.Name = function FreeBusyName(handle: Handle<FreeBusy.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="free-busy-name"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: "0.8125rem",
							lineHeight: "1.125rem",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-emphasis)",
							whiteSpace: "nowrap",
							overflow: "hidden",
							textOverflow: "ellipsis",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A muted line under the name, such as their city and local time, cut like the name.
 *
 * @example <FreeBusy.Detail>Lisbon · 2:00 PM local</FreeBusy.Detail>
 */
FreeBusy.Detail = function FreeBusyDetail(handle: Handle<FreeBusy.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="free-busy-detail"
				{...rest}
				mix={mergeMix(
					[
						raw({
							fontSize: "0.6875rem",
							lineHeight: "1rem",
							color: "var(--ui-neutral-fg-muted)",
							whiteSpace: "nowrap",
							overflow: "hidden",
							textOverflow: "ellipsis",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
