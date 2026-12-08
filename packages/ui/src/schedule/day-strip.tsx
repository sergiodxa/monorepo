/**
 * A strip of days in one sideways scroller, as pieces a caller writes: each day a column of its
 * short weekday, its number and an optional note (an event dot, a bill and its amount), as a link
 * when it leads somewhere. It snaps day by day without widening the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps } from "@remix-run/component";

import { clientEntry } from "@remix-run/component";
import { visuallyHidden } from "@sdxc/u/a11y";
import { mergeMix, raw } from "@sdxc/u/general";
import { motionReduce } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import { dayStripScroll } from "./mixins/day-strip-scroll.js";

/** A cell's width when the consumer sets no `--ui-day-strip-cell`. */
const CELL = "var(--ui-day-strip-cell, 3rem)";

/** Prop types for {@link DayStrip} and its parts. */
export namespace DayStrip {
	/** Every native `<nav>` attribute, plus what every day formats and compares with. */
	export interface Props extends TagProps<"nav"> {
		/** The landmark's name, such as "November 2026". */
		label: string;
		/** Today, as `YYYY-MM-DD`, drawn with a ring. */
		today?: string;
		/** Formats the weekday names and the days' accessible names. @default "en" */
		locale?: string;
	}

	/** What the strip hands its days. */
	export interface Context {
		today: string | undefined;
		locale: string;
	}

	/** Every native `<li>` attribute, plus the day and where it leads. */
	export interface DayProps extends TagProps<"li"> {
		/** The day, as `YYYY-MM-DD`; its weekday, number and accessible name come from it. */
		date: string;
		/** Where the day leads; a day without one is a plain cell. */
		href?: string;
		/** The day the page shows; sets `aria-current="date"` and keeps it in view. */
		current?: boolean;
		/** What the day's note means for a screen reader, such as "3 events". */
		label?: string;
	}

	/** Every native `<span>` attribute. */
	export interface NoteProps extends TagProps<"span"> {}
}

/**
 * Client island: keeps the current day in view once the strip is laid out, so a phone opens on
 * the day it shows. Loads from `@sdxc/ui/schedule/day-strip#DayStripScroll`.
 */
export const DayStripScroll: EntryComponent<Record<never, never>> = clientEntry(
	"@sdxc/ui/schedule/day-strip#DayStripScroll",
	function DayStripScroll() {
		return () => <span hidden data-slot="day-strip-scroll" mix={[dayStripScroll()]} />;
	},
);

/** A `YYYY-MM-DD` day as a UTC instant, so its weekday and number never shift with a zone. */
function utcDay(date: string): Date {
	return new Date(`${date.slice(0, 10)}T00:00:00Z`);
}

/**
 * Renders the strip: a list of {@link DayStrip.Day} cells in a scroller that snaps to each one,
 * handing them the locale and today. The current day fills with the brand colour, today wears a
 * ring, and weekends dim their weekday name.
 *
 * @example
 * <DayStrip label="November 2026" today="2026-11-18">
 * 	<DayStrip.Day date="2026-11-18" href="?day=2026-11-18" current label="2 events">
 * 		<DayStrip.Note><Dot /></DayStrip.Note>
 * 	</DayStrip.Day>
 * </DayStrip>
 */
export function DayStrip(handle: Handle<DayStrip.Props, DayStrip.Context>) {
	return () => {
		let { children, label, today, locale = "en", mix, ...rest } = handle.props;
		handle.context.set({ today, locale });
		return (
			<nav
				{...rest}
				aria-label={label}
				data-slot="day-strip"
				mix={mergeMix(
					[
						raw({
							position: "relative",
							minInlineSize: "0",
							overflowX: "auto",
							overscrollBehaviorInline: "contain",
							scrollSnapType: "x proximity",
							scrollPaddingInline: "0.5rem",
							scrollbarWidth: "none",
							"&::-webkit-scrollbar": { display: "none" },
						}),
					],
					mix,
				)}
			>
				<ol
					data-slot="day-strip-days"
					mix={[
						raw({
							display: "flex",
							gap: "0.25rem",
							margin: "0",
							padding: "0.25rem 0.5rem",
							listStyle: "none",
							inlineSize: "max-content",
						}),
					]}
				>
					{children}
				</ol>
				<DayStripScroll />
			</nav>
		);
	};
}

/**
 * One day's cell: its short weekday, its number, then any {@link DayStrip.Note} children, read
 * aloud as the full date followed by `label`. A link with `href`, a plain cell without.
 *
 * @example <DayStrip.Day date="2026-11-19" href="?day=2026-11-19" />
 */
DayStrip.Day = function DayStripDay(handle: Handle<DayStrip.DayProps>) {
	return () => {
		let { children, date, href, current, label, mix, ...rest } = handle.props;
		let strip = (handle.context.get(DayStrip) as DayStrip.Context | undefined) ?? {
			today: undefined,
			locale: "en",
		};
		let weekday = new Intl.DateTimeFormat(strip.locale, { weekday: "short", timeZone: "UTC" });
		let number = new Intl.DateTimeFormat(strip.locale, { day: "numeric", timeZone: "UTC" });
		let full = new Intl.DateTimeFormat(strip.locale, { dateStyle: "full", timeZone: "UTC" });
		let instant = utcDay(date);
		let weekend = [0, 6].includes(instant.getUTCDay());
		let content = (
			<>
				<span
					data-slot="day-strip-weekday"
					aria-hidden="true"
					mix={[
						raw({
							fontSize: "0.6875rem",
							lineHeight: "1rem",
							fontWeight: "500",
							textTransform: "uppercase",
							letterSpacing: "0.04em",
							color: "var(--ui-neutral-fg-muted)",
						}),
						when("[data-weekend] > &", raw({ opacity: "0.7" })),
						when("[aria-current='date'] > &", raw({ color: "inherit", opacity: "0.85" })),
					]}
				>
					{weekday.format(instant)}
				</span>
				<span
					data-slot="day-strip-number"
					aria-hidden="true"
					mix={[
						raw({
							display: "grid",
							placeItems: "center",
							inlineSize: "2rem",
							blockSize: "2rem",
							borderRadius: "999px",
							fontSize: "0.9375rem",
							fontWeight: "600",
							fontVariantNumeric: "tabular-nums",
						}),
						when(
							"[data-today]:not([aria-current='date']) > &",
							raw({
								color: "var(--ui-brand-fg)",
								boxShadow: "inset 0 0 0 1.5px currentColor",
							}),
						),
					]}
				>
					{number.format(instant)}
				</span>
				{children}
				<span mix={[visuallyHidden()]}>
					{full.format(instant)}
					{label === undefined ? "" : `, ${label}`}
				</span>
			</>
		);
		let cell = [
			raw({
				position: "relative",
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				gap: "0.125rem",
				boxSizing: "border-box",
				inlineSize: CELL,
				minBlockSize: "3.5rem",
				paddingBlock: "0.375rem",
				borderRadius: "0.75rem",
				color: "var(--ui-neutral-fg)",
				textDecoration: "none",
				outline: "none",
				transition: "background-color 120ms",
				WebkitTapHighlightColor: "transparent",
			}),
			when("&[href]:hover", raw({ backgroundColor: "var(--ui-neutral-bg-tint)" })),
			when(
				"&[aria-current='date']",
				raw({
					backgroundColor: "var(--ui-brand-bg-solid)",
					color: "var(--ui-brand-fg-on-solid, white)",
				}),
			),
			when("&:focus-visible", raw({ boxShadow: "0 0 0 2px var(--ui-brand-ring)" })),
			motionReduce(raw({ transition: "none" })),
		];
		let attributes = {
			"data-slot": "day-strip-day",
			"data-date": date,
			"data-today": date === strip.today ? "" : undefined,
			"data-weekend": weekend ? "" : undefined,
			"aria-current": current ? ("date" as const) : undefined,
		};
		return (
			<li {...rest} mix={mergeMix([raw({ scrollSnapAlign: "center" })], mix)}>
				{href === undefined ? (
					<span {...attributes} mix={cell}>
						{content}
					</span>
				) : (
					<a {...attributes} href={href} mix={cell}>
						{content}
					</a>
				)}
			</li>
		);
	};
};

/**
 * What a day carries under its number, such as event dots or an amount: two short lines at
 * most, centred and clipped to the cell. It is hidden from screen readers, so say what it means
 * in the day's `label`.
 *
 * @example <DayStrip.Note>€12</DayStrip.Note>
 */
DayStrip.Note = function DayStripNote(handle: Handle<DayStrip.NoteProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="day-strip-note"
				aria-hidden="true"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							justifyContent: "center",
							gap: "0.125rem",
							minBlockSize: "0.875rem",
							maxInlineSize: "100%",
							fontSize: "0.6875rem",
							lineHeight: "0.875rem",
							fontVariantNumeric: "tabular-nums",
							overflow: "hidden",
							textAlign: "center",
						}),
					],
					mix,
				)}
			/>
		);
	};
};
