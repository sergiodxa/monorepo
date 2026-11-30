/**
 * Drawer D, journeys: a plotting sheet with every trip pinned and its course plotted from
 * home, the journals as luggage tags, and per journal a route map whose numbered stops link
 * down to the day-by-day entries beside it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, hover } from "@sdxc/u/state";
import { Pinned, Tape } from "@sdxc/ui/personal";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Journey, JournalDay } from "../data/journeys";

import { JourneyRoute, JourneysChart } from "../chart";
import { findAccession } from "../data/catalogue";
import { labelDate } from "../data/collections";
import { JOURNEYS } from "../data/journeys";
import {
	BackTo,
	column,
	display,
	KeptNear,
	mono,
	quietLink,
	RoomHead,
	SERIF,
	Stamp,
} from "../parts";

/** The ISO date a given number of days after another. */
function addDays(iso: string, days: number): string {
	let date = new Date(`${iso}T12:00:00Z`);
	date.setUTCDate(date.getUTCDate() + days);
	return date.toISOString().slice(0, 10);
}

namespace JourneysRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The plotting sheet, then the journals as a row of luggage tags. */
export function JourneysRoom(handle: Handle<JourneysRoom.Props>) {
	return () => {
		let { href } = handle.props.context;
		let days = JOURNEYS.reduce((sum, journey) => sum + journey.days.length, 0);
		return (
			<div mix={[column()]}>
				<RoomHead collection="journeys" count={JOURNEYS.length}>
					<p mix={[mono("0.78rem"), raw({ margin: 0, fontWeight: 700 })]}>
						{days} days written up · {new Set(JOURNEYS.map((journey) => journey.country)).size}{" "}
						countries · every course plotted from Rotterdam
					</p>
				</RoomHead>
				<figure
					data-slot="curio-plotting-sheet"
					mix={[raw({ margin: "2.5rem 0 0", display: "grid", gap: "0.75rem" })]}
				>
					<div mix={[raw({ boxShadow: "0 24px 40px -30px rgb(0 0 0 / 0.6)" })]}>
						<JourneysChart journeys={JOURNEYS} hrefFor={(slug) => href(`journeys/${slug}`)} />
					</div>
					<figcaption
						mix={[
							raw({
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "1.05rem",
								color: "var(--curio-muted)",
							}),
						]}
					>
						A blank plotting sheet, the kind navigators use: only the grid, no coastlines. I fill
						those in from memory.
					</figcaption>
				</figure>
				<ul
					mix={[
						raw({
							listStyle: "none",
							margin: 0,
							padding: "3.5rem 0 0",
							display: "grid",
							gap: "3rem 2.5rem",
							gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 19rem), 1fr))",
						}),
					]}
				>
					{JOURNEYS.map((journey, index) => (
						<li>
							<Pinned tilt={[-2, 1.5, -1][index % 3]!}>
								<LuggageTag journey={journey} href={href(`journeys/${journey.slug}`)} />
							</Pinned>
						</li>
					))}
				</ul>
			</div>
		);
	};
}

namespace LuggageTag {
	export interface Props {
		journey: Journey;
		href: string;
	}
}

/** One journal as a luggage tag: a reinforced hole and string, the stamp, dates and the intro. */
function LuggageTag(handle: Handle<LuggageTag.Props>) {
	return () => {
		let { href, journey } = handle.props;
		let end = addDays(journey.start, journey.days.length - 1);
		return (
			<a
				href={href}
				style={`--curio-stamp: ${journey.color}`}
				mix={[
					vstack({ gap: 3, align: "start" }),
					raw({
						position: "relative",
						padding: "1.4rem 1.4rem 1.4rem 3.8rem",
						backgroundColor: "oklch(0.86 0.06 75)",
						color: "oklch(0.2 0.02 60)",
						textDecoration: "none",
						clipPath:
							"polygon(2.2rem 0, 100% 0, 100% 100%, 2.2rem 100%, 0 calc(100% - 2.2rem), 0 2.2rem)",
						filter: "drop-shadow(0 14px 16px rgb(0 0 0 / 0.25))",
					}),
					hover(raw({ backgroundColor: "oklch(0.9 0.06 75)" })),
					focusVisible(raw({ outline: "3px solid var(--curio-ink)", outlineOffset: "4px" })),
				]}
			>
				<span
					aria-hidden="true"
					mix={[
						raw({
							position: "absolute",
							insetInlineStart: "1.05rem",
							insetBlockStart: "50%",
							translate: "0 -50%",
							inlineSize: "1.3rem",
							blockSize: "1.3rem",
							borderRadius: "50%",
							backgroundColor: "var(--curio-wall)",
							boxShadow: "0 0 0 4px oklch(0.75 0.05 75)",
						}),
					]}
				/>
				<span mix={[mono("0.64rem")]}>
					{findAccession("journeys", journey.slug)?.number} · {journey.days.length} days
				</span>
				<span mix={[display("clamp(1.8rem, 3vw, 2.4rem)")]}>{journey.title}</span>
				<Stamp
					color="var(--curio-stamp)"
					mix={[raw({ color: "oklch(0.35 0.1 40)", borderColor: "var(--curio-stamp)" })]}
				>
					{journey.country} · {labelDate(journey.start)} – {labelDate(end)}
				</Stamp>
				<span
					mix={[
						raw({ fontFamily: SERIF, fontStyle: "italic", fontSize: "1rem", lineHeight: 1.45 }),
					]}
				>
					{journey.intro}
				</span>
			</a>
		);
	};
}

namespace JourneyPage {
	export interface Props {
		context: DemoPersonalContext;
		slug: string;
	}
}

/** One journal: its title and stamp, the route map held beside the days, and the days. */
export function JourneyPage(handle: Handle<JourneyPage.Props>) {
	return () => {
		let { context, slug } = handle.props;
		let { href } = context;
		let index = JOURNEYS.findIndex((entry) => entry.slug === slug);
		let journey = JOURNEYS[index]!;
		let next = JOURNEYS[(index + 1) % JOURNEYS.length]!;
		return (
			<div mix={[column()]}>
				<BackTo href={href("journeys")} label="the plotting sheet" />
				<header
					mix={[
						vstack({ gap: 4, align: "start" }),
						raw({ paddingBlock: "1.5rem 2.5rem", borderBlockEnd: "2px solid var(--curio-ink)" }),
					]}
				>
					<span mix={[mono()]}>
						{findAccession("journeys", journey.slug)?.number} · {journey.region} ·{" "}
						{journey.days.length} days from {labelDate(journey.start)}
					</span>
					<h1 mix={[display("clamp(3rem, 9vw, 7rem)")]}>{journey.title}</h1>
					<p
						mix={[
							raw({
								margin: 0,
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "1.25rem",
								lineHeight: 1.45,
								maxInlineSize: "40rem",
							}),
						]}
					>
						{journey.intro}
					</p>
				</header>
				<div
					mix={[
						raw({ display: "grid", gap: "2.5rem", paddingBlockStart: "2.5rem" }),
						media(
							"(min-width: 60rem)",
							raw({ gridTemplateColumns: "minmax(0, 0.8fr) minmax(0, 1fr)", gap: "4rem" }),
						),
					]}
				>
					<div
						data-slot="curio-route-map"
						mix={[
							raw({ alignSelf: "start" }),
							media("(min-width: 60rem)", raw({ position: "sticky", insetBlockStart: "1.5rem" })),
						]}
					>
						<Pinned tilt={-1}>
							<Tape at="start" />
							<Tape at="end" />
							<JourneyRoute journey={journey} />
						</Pinned>
						<p
							mix={[
								mono("0.64rem"),
								raw({ color: "var(--curio-muted)", marginBlockStart: "1rem" }),
							]}
						>
							Press a stop to read that day
						</p>
					</div>
					<ol
						data-slot="curio-days"
						mix={[raw({ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "3rem" })]}
					>
						{journey.days.map((day, dayIndex) => (
							<DayEntry
								day={day}
								number={dayIndex + 1}
								date={addDays(journey.start, dayIndex)}
								color={journey.color}
							/>
						))}
					</ol>
				</div>
				<div mix={[raw({ display: "grid", gap: "3rem", paddingBlockStart: "4rem" })]}>
					<KeptNear refs={journey.related} href={href} />
					<a
						href={href(`journeys/${next.slug}`)}
						mix={[
							hstack({ gap: 4, align: "center", justify: "between" }),
							quietLink(),
							raw({ borderBlock: "2px solid var(--curio-ink)", paddingBlock: "1.25rem" }),
						]}
					>
						<span mix={[mono()]}>Next journal</span>
						<span mix={[display("clamp(1.6rem, 4vw, 2.6rem)")]}>{next.title} →</span>
					</a>
				</div>
			</div>
		);
	};
}

namespace DayEntry {
	export interface Props {
		day: JournalDay;
		number: number;
		date: string;
		color: string;
	}
}

/**
 * One day of the journal, addressable as `#day-n` from the route map: the day's number and
 * place, the weather, the entry, and what went into the envelope at the back.
 */
function DayEntry(handle: Handle<DayEntry.Props>) {
	return () => {
		let { color, date, day, number } = handle.props;
		return (
			<li
				id={`day-${number}`}
				mix={[
					raw({
						scrollMarginBlockStart: "1.5rem",
						display: "grid",
						gridTemplateColumns: "auto minmax(0, 1fr)",
						gap: "0 1.25rem",
					}),
				]}
			>
				<span
					aria-hidden="true"
					mix={[
						display("clamp(3rem, 6vw, 4.5rem)"),
						raw({
							color,
							WebkitTextStroke: "1.5px var(--curio-ink)",
							minInlineSize: "2.6ch",
							textAlign: "end",
						}),
					]}
				>
					{number}
				</span>
				<article mix={[vstack({ gap: 3, align: "stretch" }), raw({ paddingBlockStart: "0.3rem" })]}>
					<span mix={[mono("0.66rem")]}>
						Day {number} · {labelDate(date)} · {day.place} · {day.weather}
					</span>
					<h2 mix={[display("clamp(1.5rem, 3vw, 2.1rem)")]}>{day.title}</h2>
					{day.entry.map((paragraph) => (
						<p
							mix={[
								raw({
									margin: 0,
									fontSize: "1.06rem",
									lineHeight: 1.65,
									maxInlineSize: "36rem",
									textWrap: "pretty",
								}),
							]}
						>
							{paragraph}
						</p>
					))}
					{day.kept === undefined ? null : (
						<p
							mix={[
								raw({
									margin: "0.5rem 0 0",
									justifySelf: "start",
									padding: "0.6rem 0.8rem",
									backgroundColor: "var(--curio-paper)",
									border: "1px dashed var(--curio-ink)",
									fontFamily: SERIF,
									fontStyle: "italic",
									rotate: "-1deg",
									maxInlineSize: "30rem",
								}),
							]}
						>
							<span mix={[mono("0.6rem"), raw({ display: "block", fontStyle: "normal" })]}>
								In the envelope
							</span>
							{day.kept}
						</p>
					)}
				</article>
			</li>
		);
	};
}
