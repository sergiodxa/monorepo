/**
 * A calendar's schedule view, as pieces a caller arranges: days under a dated heading, each event
 * a colour dot, its times in a fixed column, then its title and a detail line. Rows link, open a
 * popover, or stay plain; the date gutter sits beside a day's events and stacks when narrow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixElement, RemixNode } from "@remix-run/component";

import { Fragment } from "@remix-run/component";
import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import { Popover } from "../components/popover.js";

/** The container the rows and gutters query to decide between side by side and stacked. */
const CONTAINER = "ui-agenda";

/** The container width under which the date gutter stacks above its day's events. */
const STACK_WIDTH = "30rem";

/** The date gutter's width beside the events. */
const GUTTER = "var(--ui-agenda-gutter, 5.5rem)";

/** The time column's width, wide enough for a range such as "10:30 – 11:45 AM". */
const TIME = "var(--ui-agenda-time, 7.5rem)";

/** The marker attribute an event's row places its parts by. */
const PART = "data-agenda-part";

/** The locale the dates are formatted in when none is given. */
const DEFAULT_LOCALE = "en";

/** Prop types for {@link Agenda} and its parts. */
export namespace Agenda {
	/** Every native `<section>` attribute, plus what the days format and their ids share. */
	export interface Props extends TagProps<"section"> {
		/** The region's accessible name, such as "Upcoming events". */
		label: string;
		/** Unique on the page; prefixes every event's popover id. */
		id: string;
		/** Today, as `YYYY-MM-DD`; its heading takes the brand colour. */
		today?: string;
		/** Formats the day headings. @default "en" */
		locale?: string;
	}

	/** What the agenda hands its days and events. */
	export interface Context {
		id: string;
		today: string | undefined;
		locale: string;
	}

	/** Every native `<ol>` attribute; the children are {@link Agenda.Day} items, in order. */
	export interface DaysProps extends TagProps<"ol"> {}

	/** Every native `<li>` attribute, plus the day it heads. */
	export interface DayProps extends TagProps<"li"> {
		/** The day, as `YYYY-MM-DD`; its heading is formatted from it. */
		date: string;
		/** The day's own view, which its heading links to. */
		href?: string;
	}

	/** Every native `<li>` attribute, plus how the row acts and reads. */
	export interface EventProps extends TagProps<"li"> {
		/** Any CSS colour for the dot. @default the brand colour */
		color?: string;
		/** Makes the row a link; an {@link Agenda.Popover} child takes precedence over it. */
		href?: string;
		/** Draws the dot hollow and hatched, for an invitation not yet answered. */
		tentative?: boolean;
		/** Dims the row, for an event already over. */
		past?: boolean;
	}

	/** What an event hands its popover. */
	export interface EventContext {
		popoverId: string;
	}

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}

	/** Every native popover `<div>` attribute but its id, which the event assigns. */
	export interface PopoverProps extends Omit<TagProps<"div">, "id" | "popover"> {}

	/** Every native `<div>` attribute. */
	export interface EmptyProps extends TagProps<"div"> {}
}

/** A `YYYY-MM-DD` day as a UTC instant, so its weekday and number never shift with a zone. */
function utcDay(date: string): Date {
	return new Date(`${date.slice(0, 10)}T00:00:00Z`);
}

/** True for a Remix element of component `type`. */
function isElementOf(node: unknown, type: unknown): node is RemixElement {
	return typeof node === "object" && node !== null && "type" in node && node.type === type;
}

/**
 * Splits `node` into the elements of `type` and everything else, looking through arrays and
 * fragments, so an event draws its popover beside its row and the other parts inside it.
 */
function split(node: RemixNode, type: unknown, found: RemixNode[], rest: RemixNode[]): void {
	if (Array.isArray(node)) {
		for (let child of node) split(child, type, found, rest);
		return;
	}
	if (isElementOf(node, type)) found.push(node);
	else if (isElementOf(node, Fragment)) split(node.props.children as RemixNode, type, found, rest);
	else rest.push(node);
}

/**
 * Renders the agenda region and hands its days the locale and today, and its events the id
 * their popovers are named from. It holds an {@link Agenda.Days} list, or an
 * {@link Agenda.Empty} when there is nothing to list.
 *
 * @example
 * <Agenda id="upcoming" label="Upcoming" today="2026-11-18">
 * 	<Agenda.Days>
 * 		<Agenda.Day date="2026-11-18">
 * 			<Agenda.Event href="/events/e1">
 * 				<Agenda.Time>9:00 – 9:15 AM</Agenda.Time>
 * 				<Agenda.Title>Standup</Agenda.Title>
 * 			</Agenda.Event>
 * 		</Agenda.Day>
 * 	</Agenda.Days>
 * </Agenda>
 */
export function Agenda(handle: Handle<Agenda.Props, Agenda.Context>) {
	return () => {
		let { id, label, today, locale, mix, ...rest } = handle.props;
		handle.context.set({ id, today, locale: locale ?? DEFAULT_LOCALE });
		return (
			<section
				{...rest}
				id={id}
				aria-label={label}
				data-slot="agenda"
				mix={mergeMix(
					[
						raw({
							containerName: CONTAINER,
							containerType: "inline-size",
							minInlineSize: "0",
							fontVariantNumeric: "tabular-nums",
						}),
					],
					mix,
				)}
			/>
		);
	};
}

/** Reads the agenda's context, or English with no today outside an agenda. */
function agendaOf(handle: Handle<object, object>): Agenda.Context {
	let context = handle.context.get(Agenda) as Agenda.Context | undefined;
	return context ?? { id: "agenda", today: undefined, locale: DEFAULT_LOCALE };
}

/**
 * The ordered list of days.
 *
 * @example <Agenda.Days><Agenda.Day date="2026-11-18">…</Agenda.Day></Agenda.Days>
 */
Agenda.Days = function AgendaDays(handle: Handle<Agenda.DaysProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ol
				data-slot="agenda-days"
				{...rest}
				mix={mergeMix([raw({ margin: "0", padding: "0", listStyle: "none" })], mix)}
			/>
		);
	};
};

/**
 * One day: a sticky heading formatted from `date` in the agenda's locale, beside an ordered
 * list of its events. Today's heading carries `aria-current="date"` and the brand colour.
 *
 * @example <Agenda.Day date="2026-11-18" href="/day/2026-11-18"><Agenda.Event>…</Agenda.Event></Agenda.Day>
 */
Agenda.Day = function AgendaDay(handle: Handle<Agenda.DayProps>) {
	return () => {
		let { children, date, href, mix, ...rest } = handle.props;
		let agenda = agendaOf(handle);
		let number = new Intl.DateTimeFormat(agenda.locale, { day: "numeric", timeZone: "UTC" });
		let weekday = new Intl.DateTimeFormat(agenda.locale, { weekday: "short", timeZone: "UTC" });
		let month = new Intl.DateTimeFormat(agenda.locale, { month: "short", timeZone: "UTC" });
		let full = new Intl.DateTimeFormat(agenda.locale, {
			weekday: "long",
			month: "long",
			day: "numeric",
			timeZone: "UTC",
		});
		let instant = utcDay(date);
		let isToday = date === agenda.today;
		let content = (
			<>
				<span
					aria-hidden="true"
					data-slot="agenda-day-number"
					mix={[
						raw({
							fontSize: "1.5rem",
							lineHeight: "1",
							fontWeight: "600",
							letterSpacing: "-0.02em",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
						when("[data-today] &", raw({ color: "var(--ui-brand-fg)" })),
					]}
				>
					{number.format(instant)}
				</span>
				<span
					aria-hidden="true"
					mix={[
						raw({
							display: "flex",
							flexDirection: "column",
							fontSize: "0.6875rem",
							lineHeight: "0.875rem",
							fontWeight: "600",
							letterSpacing: "0.04em",
							textTransform: "uppercase",
							color: "var(--ui-neutral-fg-muted)",
						}),
						when("[data-today] &", raw({ color: "var(--ui-brand-fg)" })),
					]}
				>
					<span>{weekday.format(instant)}</span>
					<span mix={[raw({ fontWeight: "500" })]}>{month.format(instant)}</span>
				</span>
				<span mix={[visuallyHidden()]}>{full.format(instant)}</span>
			</>
		);
		let dateMix = [
			raw({
				display: "inline-flex",
				alignItems: "center",
				gap: "0.375rem",
				paddingBlock: "0.25rem",
				paddingInline: "0.375rem",
				marginInline: "-0.375rem",
				borderRadius: "0.5rem",
				color: "inherit",
				textDecoration: "none",
				outline: "none",
			}),
			when("&[href]:hover", raw({ backgroundColor: "var(--ui-neutral-bg-tint)" })),
			when("&:focus-visible", raw({ boxShadow: "0 0 0 2px var(--ui-brand-ring)" })),
		];
		return (
			<li
				data-slot="agenda-day"
				{...rest}
				data-date={date}
				data-today={isToday ? "" : undefined}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateColumns: `${GUTTER} minmax(0, 1fr)`,
							columnGap: "0.75rem",
							paddingBlock: "0.75rem",
							borderBlockStart: "1px solid var(--ui-neutral-border)",
							"&:first-child": { borderBlockStart: "none" },
							[`@container ${CONTAINER} (max-width: ${STACK_WIDTH})`]: {
								gridTemplateColumns: "minmax(0, 1fr)",
								paddingBlockStart: "0",
							},
						}),
					],
					mix,
				)}
			>
				<h3
					data-slot="agenda-date"
					mix={[
						raw({
							position: "sticky",
							insetBlockStart: "0",
							zIndex: "1",
							alignSelf: "start",
							margin: "0",
							paddingBlock: "0.25rem",
							fontSize: "inherit",
							fontWeight: "inherit",
							backgroundColor: "var(--ui-bg, Canvas)",
							[`@container ${CONTAINER} (max-width: ${STACK_WIDTH})`]: {
								paddingBlock: "0.5rem 0.25rem",
								borderBlockEnd: "1px solid var(--ui-neutral-border)",
								marginBlockEnd: "0.25rem",
							},
						}),
					]}
				>
					{href === undefined ? (
						<span aria-current={isToday ? "date" : undefined} mix={dateMix}>
							{content}
						</span>
					) : (
						<a href={href} aria-current={isToday ? "date" : undefined} mix={dateMix}>
							{content}
						</a>
					)}
				</h3>
				<ol
					data-slot="agenda-events"
					mix={[
						raw({
							display: "flex",
							flexDirection: "column",
							gap: "0.125rem",
							minInlineSize: "0",
							margin: "0",
							padding: "0",
							listStyle: "none",
						}),
					]}
				>
					{children}
				</ol>
			</li>
		);
	};
};

/**
 * One event's row: a button opening its {@link Agenda.Popover} when it holds one, a link when it
 * has an `href`, and plain text otherwise. The row draws the dot, then lays out `.Time` in the
 * fixed time column and `.Title` over `.Detail` beside it, whatever order they come in.
 *
 * @example
 * <Agenda.Event color="rebeccapurple" tentative>
 * 	<Agenda.Time>2 – 3 PM</Agenda.Time>
 * 	<Agenda.Title>Design crit</Agenda.Title>
 * 	<Agenda.Detail>Room 4</Agenda.Detail>
 * 	<Agenda.Popover><EventCard /></Agenda.Popover>
 * </Agenda.Event>
 */
Agenda.Event = function AgendaEvent(handle: Handle<Agenda.EventProps, Agenda.EventContext>) {
	return () => {
		let { children, color, href, tentative, past, mix, ...rest } = handle.props;
		let agenda = agendaOf(handle);
		let popoverId = `${agenda.id}-event-${handle.id.replace(/[^\w-]/g, "-")}-popover`;
		handle.context.set({ popoverId });
		let popovers: RemixNode[] = [];
		let parts: RemixNode[] = [];
		split(children, Agenda.Popover, popovers, parts);
		return (
			<li
				data-slot="agenda-event"
				{...rest}
				data-tentative={tentative ? "" : undefined}
				data-past={past ? "" : undefined}
				style={{ "--ui-agenda-color": color ?? "var(--ui-brand-bg-solid)" }}
				mix={mergeMix([], mix)}
			>
				<RowFace popoverId={popovers.length > 0 ? popoverId : undefined} href={href}>
					<span
						aria-hidden="true"
						data-slot="agenda-dot"
						mix={[
							raw({
								gridColumn: "1",
								gridRow: "1",
								alignSelf: "start",
								marginBlockStart: "0.3125rem",
								boxSizing: "border-box",
								inlineSize: "0.625rem",
								blockSize: "0.625rem",
								borderRadius: "999px",
								backgroundColor: "var(--ui-agenda-color)",
								"[data-tentative] &": {
									backgroundColor: "var(--ui-bg, Canvas)",
									backgroundImage:
										"repeating-linear-gradient(135deg, transparent 0 1.5px, var(--ui-agenda-color) 1.5px 3px)",
									boxShadow: "inset 0 0 0 1.5px var(--ui-agenda-color)",
								},
							}),
						]}
					/>
					{parts}
				</RowFace>
				{popovers}
			</li>
		);
	};
};

/**
 * The event's times as the reader reads them, such as "9:00 – 10:00 AM" or "All day", in the
 * row's fixed time column.
 *
 * @example <Agenda.Time>9:00 – 9:15 AM</Agenda.Time>
 */
Agenda.Time = function AgendaTime(handle: Handle<Agenda.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="agenda-time"
				{...rest}
				data-agenda-part="time"
				mix={mergeMix(
					[
						raw({
							fontSize: "0.8125rem",
							color: "var(--ui-neutral-fg-muted)",
							fontVariantNumeric: "tabular-nums",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The event's name, in emphasis, wrapping anywhere a long one needs to.
 *
 * @example <Agenda.Title>Standup</Agenda.Title>
 */
Agenda.Title = function AgendaTitle(handle: Handle<Agenda.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="agenda-title"
				{...rest}
				data-agenda-part="title"
				mix={mergeMix(
					[
						raw({
							minInlineSize: "0",
							overflowWrap: "anywhere",
							fontWeight: "600",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A muted line under the title, such as the place or the guests.
 *
 * @example <Agenda.Detail>Room 4 · Ana, Bo</Agenda.Detail>
 */
Agenda.Detail = function AgendaDetail(handle: Handle<Agenda.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="agenda-detail"
				{...rest}
				data-agenda-part="detail"
				mix={mergeMix(
					[
						raw({
							minInlineSize: "0",
							overflowWrap: "anywhere",
							fontSize: "0.8125rem",
							lineHeight: "1.125rem",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What the event's row opens, in a popover anchored under it; its presence turns the row into
 * the button that toggles it.
 *
 * @example <Agenda.Popover><EventCard event={event} /></Agenda.Popover>
 */
Agenda.Popover = function AgendaPopover(handle: Handle<Agenda.PopoverProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		let event = handle.context.get(Agenda.Event) as Agenda.EventContext | undefined;
		return (
			<Popover {...rest} id={event?.popoverId ?? "agenda-popover"} placement="bottom-start">
				{children}
			</Popover>
		);
	};
};

/**
 * Shown in place of the days when there is nothing to list, centred and muted.
 *
 * @example <Agenda.Empty>Nothing scheduled</Agenda.Empty>
 */
Agenda.Empty = function AgendaEmpty(handle: Handle<Agenda.EmptyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="agenda-empty"
				{...rest}
				mix={mergeMix(
					[
						raw({
							paddingBlock: "2rem",
							paddingInline: "1rem",
							textAlign: "center",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/** A row's face: the button opening its popover, its link, or a plain block. */
function RowFace(
	handle: Handle<{
		popoverId?: string;
		href?: string;
		children: RemixNode;
	}>,
) {
	return () => {
		let { popoverId, href, children } = handle.props;
		let mix = [
			raw({
				all: "unset",
				boxSizing: "border-box",
				display: "grid",
				gridTemplateColumns: `0.625rem ${TIME} minmax(0, 1fr)`,
				alignItems: "baseline",
				columnGap: "0.625rem",
				inlineSize: "100%",
				paddingBlock: "0.375rem",
				paddingInline: "0.5rem",
				borderRadius: "0.5rem",
				fontSize: "0.875rem",
				lineHeight: "1.25rem",
				textAlign: "start",
				color: "var(--ui-neutral-fg)",
				textDecoration: "none",
				transition: "background-color 120ms",
				"&:is(a, button)": { cursor: "pointer" },
				"&:is(a, button):hover": { backgroundColor: "var(--ui-neutral-bg-tint)" },
				"&:focus-visible": { boxShadow: "0 0 0 2px var(--ui-brand-ring)" },
				"[data-past] > &": { opacity: "0.6" },
			}),
			when(`& > [${PART}=time]`, raw({ gridColumn: "2", gridRow: "1" })),
			when(`& > [${PART}=title]`, raw({ gridColumn: "3", gridRow: "1" })),
			when(`& > [${PART}=detail]`, raw({ gridColumn: "3", gridRow: "2" })),
			motionReduce(raw({ transition: "none" })),
		];
		if (popoverId !== undefined)
			return (
				<button type="button" popovertarget={popoverId} data-slot="agenda-row" mix={mix}>
					{children}
				</button>
			);
		if (href !== undefined)
			return (
				<a href={href} data-slot="agenda-row" mix={mix}>
					{children}
				</a>
			);
		return (
			<div data-slot="agenda-row" mix={mix}>
				{children}
			</div>
		);
	};
}
