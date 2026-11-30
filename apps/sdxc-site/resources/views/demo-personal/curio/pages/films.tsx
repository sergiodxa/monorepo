/**
 * Drawer E, films: recommendations as programme rows, each poster beside when to watch it and
 * a first moment to catch, filtered by mood; and per film a runtime strip with every annotated
 * moment marked at its minute, the notes themselves, and what to pair it with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, hover } from "@sdxc/u/state";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { Film, Mood } from "../data/films";

import { Poster } from "../art";
import { findAccession } from "../data/catalogue";
import { FILMS, MOODS } from "../data/films";
import {
	BackTo,
	column,
	display,
	Filters,
	KeptNear,
	mono,
	Pinned,
	Prose,
	quietLink,
	RoomHead,
	SERIF,
	SpecimenLabel,
	Tape,
} from "../parts";

/** Minutes into a film a `h:mm:ss` timecode falls at. */
function minutesAt(timecode: string): number {
	let [hours = 0, minutes = 0, seconds = 0] = timecode.split(":").map(Number);
	return hours * 60 + minutes + seconds / 60;
}

namespace FilmsRoom {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The mood filter and the recommendations as a programme, one row per film. */
export function FilmsRoom(handle: Handle<FilmsRoom.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let moodParam = query.get("mood");
		let mood = moodParam !== null && Object.hasOwn(MOODS, moodParam) ? (moodParam as Mood) : null;
		let shown = FILMS.filter((film) => mood === null || film.mood === mood);
		return (
			<div mix={[column()]}>
				<RoomHead collection="films" count={FILMS.length}>
					<Filters
						collection="films"
						label="In the mood for"
						links={[
							{
								label: "Anything",
								href: href("films"),
								current: mood === null,
								count: FILMS.length,
							},
							...(Object.keys(MOODS) as Mood[]).map((key) => ({
								label: MOODS[key],
								href: `${href("films")}?mood=${key}`,
								current: mood === key,
								count: FILMS.filter((film) => film.mood === key).length,
							})),
						]}
					/>
				</RoomHead>
				<ol data-slot="curio-programme" mix={[raw({ listStyle: "none", margin: 0, padding: 0 })]}>
					{shown.map((film, index) => (
						<ProgrammeRow film={film} href={href(`films/${film.slug}`)} index={index} />
					))}
				</ol>
			</div>
		);
	};
}

namespace ProgrammeRow {
	export interface Props {
		film: Film;
		href: string;
		index: number;
	}
}

/**
 * One film in the programme: a tilted poster, the title and credits, when to watch it in
 * Noor's hand, and the first moment she wants you to catch, as a note pinned at the side.
 */
function ProgrammeRow(handle: Handle<ProgrammeRow.Props>) {
	return () => {
		let { film, href, index } = handle.props;
		let moment = film.moments[0]!;
		return (
			<li mix={[raw({ borderBlockEnd: "1px solid var(--curio-rule)" })]}>
				<a
					href={href}
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "6.5rem minmax(0, 1fr)",
							gap: "1.25rem 2rem",
							alignItems: "center",
							paddingBlock: "2rem",
							color: "inherit",
							textDecoration: "none",
						}),
						media("(min-width: 60rem)", raw({ gridTemplateColumns: "9rem minmax(0, 1fr) 17rem" })),
						hover(raw({ "--curio-straighten": "0deg" })),
						focusVisible(raw({ outline: "3px solid var(--curio-films)", outlineOffset: "4px" })),
					]}
				>
					<span
						mix={[
							raw({
								display: "block",
								rotate: `var(--curio-straighten, ${index % 2 === 0 ? -3 : 2.5}deg)`,
								transition: "rotate 240ms ease",
								boxShadow: "0 18px 28px -18px rgb(0 0 0 / 0.65)",
							}),
						]}
					>
						<Poster film={film} />
					</span>
					<span mix={[vstack({ gap: 2, align: "start" }), raw({ minInlineSize: 0 })]}>
						<span mix={[mono("0.64rem"), raw({ color: "var(--curio-muted)" })]}>
							{findAccession("films", film.slug)?.number} · {MOODS[film.mood]} · {film.country}
						</span>
						<span mix={[display("clamp(1.7rem, 4vw, 3rem)")]}>{film.title}</span>
						<span mix={[mono("0.66rem")]}>
							{film.director} · {film.year} · {film.minutes} min
						</span>
						<span
							mix={[
								raw({
									fontFamily: SERIF,
									fontStyle: "italic",
									fontSize: "clamp(1.05rem, 1.8vw, 1.3rem)",
									lineHeight: 1.35,
									marginBlockStart: "0.3rem",
								}),
							]}
						>
							Watch it {film.watchWhen.charAt(0).toLowerCase() + film.watchWhen.slice(1)}
						</span>
					</span>
					<span
						mix={[
							raw({
								gridColumn: "1 / -1",
								padding: "0.9rem 1rem",
								backgroundColor: "var(--curio-paper)",
								borderInlineStart: "4px solid var(--curio-films)",
								boxShadow: "0 10px 20px -16px rgb(0 0 0 / 0.5)",
							}),
							media("(min-width: 60rem)", raw({ gridColumn: "auto", rotate: "1.5deg" })),
						]}
					>
						<span mix={[mono("0.62rem"), raw({ display: "block", fontWeight: 700 })]}>
							Catch it at {moment.at}
						</span>
						<span mix={[raw({ fontSize: "0.95rem", lineHeight: 1.4 })]}>{moment.note}</span>
					</span>
				</a>
			</li>
		);
	};
}

namespace FilmPage {
	export interface Props {
		context: DemoPersonalContext;
		slug: string;
	}
}

/**
 * One film: the poster and its credits label, the case for it, the runtime strip with each
 * annotated moment marked where it falls, the notes, and what to pair it with.
 */
export function FilmPage(handle: Handle<FilmPage.Props>) {
	return () => {
		let { context, slug } = handle.props;
		let { href } = context;
		let index = FILMS.findIndex((entry) => entry.slug === slug);
		let film = FILMS[index]!;
		let next = FILMS[(index + 1) % FILMS.length]!;
		return (
			<div mix={[column()]}>
				<BackTo href={href("films")} label="the programme" />
				<div
					mix={[
						raw({ display: "grid", gap: "3rem", paddingBlockStart: "1.5rem" }),
						media(
							"(min-width: 56rem)",
							raw({ gridTemplateColumns: "17rem minmax(0, 1fr)", gap: "4rem" }),
						),
					]}
				>
					<div mix={[vstack({ gap: 6, align: "stretch" }), raw({ maxInlineSize: "20rem" })]}>
						<Pinned tilt={-2}>
							<Tape at="top" />
							<div mix={[raw({ boxShadow: "0 26px 40px -26px rgb(0 0 0 / 0.75)" })]}>
								<Poster film={film} />
							</div>
						</Pinned>
						<SpecimenLabel collection="films">
							<SpecimenLabel.Number>
								{findAccession("films", film.slug)?.number}
							</SpecimenLabel.Number>
							<SpecimenLabel.Title>{film.director}</SpecimenLabel.Title>
							<SpecimenLabel.Meta>
								{film.country} · {film.year} · {film.minutes} min · {MOODS[film.mood]}
							</SpecimenLabel.Meta>
						</SpecimenLabel>
					</div>
					<div mix={[vstack({ gap: 7, align: "stretch" }), raw({ minInlineSize: 0 })]}>
						<header mix={[vstack({ gap: 4, align: "start" })]}>
							<h1 mix={[display("clamp(2.6rem, 7vw, 5.6rem)")]}>{film.title}</h1>
							<p
								mix={[
									raw({
										margin: 0,
										padding: "0.7rem 1rem",
										backgroundColor: "var(--curio-films)",
										color: "var(--curio-on-key)",
										fontFamily: SERIF,
										fontStyle: "italic",
										fontSize: "1.3rem",
										lineHeight: 1.35,
										rotate: "-0.8deg",
									}),
								]}
							>
								Watch it: {film.watchWhen}
							</p>
						</header>
						<Prose paragraphs={film.why} />
						<Moments film={film} />
					</div>
				</div>
				<div mix={[raw({ display: "grid", gap: "3rem", paddingBlockStart: "4rem" })]}>
					<KeptNear refs={film.related} href={href} />
					<a
						href={href(`films/${next.slug}`)}
						mix={[
							hstack({ gap: 4, align: "center", justify: "between" }),
							quietLink(),
							raw({ borderBlock: "2px solid var(--curio-ink)", paddingBlock: "1.25rem" }),
						]}
					>
						<span mix={[mono()]}>Next in the programme</span>
						<span mix={[display("clamp(1.6rem, 4vw, 2.6rem)")]}>{next.title} →</span>
					</a>
				</div>
			</div>
		);
	};
}

namespace Moments {
	export interface Props {
		film: Film;
	}
}

/**
 * The film's runtime as a strip of sprocketed film with a mark at every annotated moment,
 * each mark a link to its note in the list below.
 */
function Moments(handle: Handle<Moments.Props>) {
	return () => {
		let { film } = handle.props;
		return (
			<section
				aria-labelledby="curio-moments"
				data-slot="curio-moments"
				mix={[vstack({ gap: 4, align: "stretch" })]}
			>
				<h2 id="curio-moments" mix={[mono("0.8rem"), raw({ margin: 0, fontWeight: 700 })]}>
					Moments to catch
				</h2>
				<div
					mix={[
						raw({
							position: "relative",
							blockSize: "3.2rem",
							marginBlock: "1.5rem 0.5rem",
							backgroundColor: "#151515",
							backgroundImage:
								"radial-gradient(circle, #f2efe6 0 2px, transparent 2.4px), radial-gradient(circle, #f2efe6 0 2px, transparent 2.4px)",
							backgroundSize: "11px 11px",
							backgroundPosition: "0 0, 0 100%",
							backgroundRepeat: "repeat-x",
						}),
					]}
				>
					{film.moments.map((moment, index) => (
						<a
							href={`#moment-${index + 1}`}
							aria-label={`Moment ${index + 1} at ${moment.at}`}
							style={`inset-inline-start: ${((minutesAt(moment.at) / film.minutes) * 100).toFixed(1)}%`}
							mix={[
								raw({
									position: "absolute",
									insetBlock: "-1.4rem 0.2rem",
									translate: "-50% 0",
									display: "flex",
									flexDirection: "column",
									alignItems: "center",
									textDecoration: "none",
									color: "var(--curio-ink)",
								}),
								focusVisible(
									raw({ outline: "2px solid var(--curio-films)", outlineOffset: "2px" }),
								),
							]}
						>
							<span mix={[mono("0.6rem"), raw({ fontWeight: 700 })]}>{index + 1}</span>
							<span
								aria-hidden="true"
								mix={[raw({ flex: 1, inlineSize: "3px", backgroundColor: "var(--curio-films)" })]}
							/>
						</a>
					))}
				</div>
				<div
					mix={[
						hstack({ justify: "between" }),
						mono("0.6rem"),
						raw({ color: "var(--curio-muted)" }),
					]}
				>
					<span>0:00</span>
					<span>{`${Math.floor(film.minutes / 60)}:${String(film.minutes % 60).padStart(2, "0")}:00`}</span>
				</div>
				<ol
					mix={[raw({ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: "0.75rem" })]}
				>
					{film.moments.map((moment, index) => (
						<li
							id={`moment-${index + 1}`}
							mix={[
								raw({
									display: "grid",
									gridTemplateColumns: "1.6rem 5.5rem minmax(0, 1fr)",
									gap: "0.75rem",
									alignItems: "baseline",
									paddingBlock: "0.6rem",
									borderBlockEnd: "1px solid var(--curio-rule)",
									scrollMarginBlockStart: "2rem",
								}),
							]}
						>
							<span mix={[mono(), raw({ fontWeight: 700 })]}>{index + 1}</span>
							<span mix={[mono(), raw({ color: "var(--curio-annotate)", fontWeight: 700 })]}>
								{moment.at}
							</span>
							<span
								mix={[
									raw({
										fontFamily: SERIF,
										fontStyle: "italic",
										fontSize: "1.1rem",
										lineHeight: 1.4,
									}),
								]}
							>
								{moment.note}
							</span>
						</li>
					))}
				</ol>
			</section>
		);
	};
}
