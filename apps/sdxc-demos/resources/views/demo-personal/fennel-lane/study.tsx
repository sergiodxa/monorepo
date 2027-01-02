/**
 * The Study: essays shelved by topic, each shelf a contents page with the newest essay left
 * open on the desk, and an essay page set for long reading with the garden notes it grew
 * from and its neighbours on the shelf.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { Essay, Topic } from "~/resources/views/demo-personal/fennel-lane/writing";

import { longDate } from "~/resources/views/demo-personal/fennel-lane/content";
import { annotation, RoomPlate, Trail } from "~/resources/views/demo-personal/fennel-lane/frame";
import {
	Band,
	inlineLink,
	Paragraphs,
	prose,
	RoomFilters,
} from "~/resources/views/demo-personal/fennel-lane/parts";
import { ESSAYS, NOTES, STAGES, TOPICS } from "~/resources/views/demo-personal/fennel-lane/writing";

/** The topics in shelf order. */
const TOPIC_KEYS = Object.keys(TOPICS) as Topic[];

/**
 * Reads the shelf a query asks for.
 *
 * @returns The topic, or `null` for every shelf.
 */
function readTopic(query: URLSearchParams): Topic | null {
	let value = query.get("topic");
	return TOPIC_KEYS.find((topic) => topic === value) ?? null;
}

namespace StudyPage {
	export interface Props {
		href: (page?: string) => string;
		query: URLSearchParams;
	}
}

/** The Study's index: the newest essay open on the desk, then every shelf, or the one asked for. */
export function StudyPage(handle: Handle<StudyPage.Props>) {
	return () => {
		let { href, query } = handle.props;
		let topic = readTopic(query);
		let shelves = TOPIC_KEYS.filter((key) => topic === null || key === topic);
		let open = ESSAYS[0]!;
		return (
			<>
				<RoomPlate slug="study">
					<RoomFilters
						label="Shelves in the study"
						filters={[
							{
								label: "Every shelf",
								href: href("study"),
								count: ESSAYS.length,
								current: topic === null,
							},
							...TOPIC_KEYS.map((key) => ({
								label: TOPICS[key],
								href: `${href("study")}?topic=${key}`,
								count: ESSAYS.filter((essay) => essay.topic === key).length,
								current: topic === key,
							})),
						]}
					/>
				</RoomPlate>
				{topic === null ? (
					<Band label="On the desk">
						<article
							data-slot="fennel-lane-desk"
							mix={[
								raw({
									display: "grid",
									gap: "1rem 3rem",
									padding: "clamp(1.5rem, 4vw, 2.75rem)",
									backgroundColor: "light-dark(oklch(0.99 0.006 90), oklch(0.25 0.015 160))",
									border: "1px solid var(--room-line)",
									boxShadow: "6px 6px 0 var(--room-line)",
									"@media (min-width: 56rem)": { gridTemplateColumns: "12rem minmax(0, 1fr)" },
								}),
							]}
						>
							<div>
								<p mix={[annotation(), raw({ margin: 0, color: "var(--room-ink)" })]}>
									On the desk
								</p>
								<p
									mix={[
										raw({
											margin: "0.5rem 0 0",
											color: "var(--ui-neutral-fg-muted)",
											fontFamily: "var(--fl-serif)",
											fontStyle: "italic",
										}),
									]}
								>
									Shelved {longDate(open.date)}, {open.minutes} minutes
								</p>
							</div>
							<div>
								<h2
									mix={[
										raw({
											margin: 0,
											fontSize: "clamp(1.75rem, 4vw, 2.6rem)",
											lineHeight: 1.1,
											textWrap: "balance",
										}),
									]}
								>
									<a
										href={href(`study/${open.slug}`)}
										mix={[inlineLink(), raw({ textDecorationLine: "none" })]}
									>
										{open.title}
									</a>
								</h2>
								<p
									mix={[
										raw({
											margin: "0.85rem 0 0",
											maxInlineSize: "38rem",
											fontFamily: "var(--fl-serif)",
											fontSize: "1.15rem",
											lineHeight: 1.55,
											color: "var(--ui-neutral-fg)",
										}),
									]}
								>
									{open.dek}
								</p>
								<p
									mix={[
										raw({
											margin: "1rem 0 0",
											fontFamily: "var(--fl-serif)",
											lineHeight: 1.65,
											maxInlineSize: "38rem",
											color: "var(--ui-neutral-fg-emphasis)",
										}),
									]}
								>
									{open.body[0]}{" "}
									<a
										href={href(`study/${open.slug}`)}
										mix={[inlineLink(), raw({ fontWeight: 600 })]}
									>
										Keep reading
									</a>
								</p>
							</div>
						</article>
					</Band>
				) : null}
				<Band label="The shelves">
					<div mix={[raw({ display: "grid", gap: "3rem" })]}>
						{shelves.map((key) => (
							<Shelf topic={key} href={href} />
						))}
					</div>
				</Band>
			</>
		);
	};
}

namespace Shelf {
	export interface Props {
		topic: Topic;
		href: (page?: string) => string;
	}
}

/** One shelf: the topic's name on the shelf edge and its essays as a contents page with leaders. */
function Shelf(handle: Handle<Shelf.Props>) {
	return () => {
		let { href, topic } = handle.props;
		let essays = ESSAYS.filter((essay) => essay.topic === topic);
		return (
			<section aria-labelledby={`shelf-${topic}`} data-slot="fennel-lane-shelf">
				<h2
					id={`shelf-${topic}`}
					mix={[
						raw({
							margin: 0,
							paddingBlockEnd: "0.6rem",
							fontSize: "1.5rem",
							borderBlockEnd: "6px solid var(--room-accent)",
							boxShadow: "0 5px 0 -1px var(--room-line)",
						}),
					]}
				>
					{TOPICS[topic]}
				</h2>
				<ol mix={[raw({ listStyle: "none", margin: 0, padding: 0 })]}>
					{essays.map((essay) => (
						<li
							mix={[
								raw({
									display: "grid",
									gap: "0.3rem 1rem",
									paddingBlock: "1.1rem",
									borderBlockEnd: "1px dotted var(--room-line)",
									"@media (min-width: 48rem)": { gridTemplateColumns: "minmax(0, 1fr) auto" },
								}),
							]}
						>
							<div>
								<a
									href={href(`study/${essay.slug}`)}
									mix={[
										inlineLink(),
										raw({
											fontFamily: "var(--fl-serif)",
											fontSize: "1.3rem",
											textDecorationLine: "none",
											"&:hover": { textDecorationLine: "underline" },
										}),
									]}
								>
									{essay.title}
								</a>
								<p
									mix={[
										raw({
											margin: "0.3rem 0 0",
											color: "var(--ui-neutral-fg)",
											maxInlineSize: "42rem",
											textWrap: "pretty",
										}),
									]}
								>
									{essay.dek}
								</p>
							</div>
							<p
								mix={[
									raw({
										margin: 0,
										fontFamily: "var(--fl-serif)",
										fontStyle: "italic",
										fontVariantNumeric: "oldstyle-nums",
										color: "var(--ui-neutral-fg-muted)",
										whiteSpace: "nowrap",
									}),
								]}
							>
								{longDate(essay.date)} · {essay.minutes} min
							</p>
						</li>
					))}
				</ol>
			</section>
		);
	};
}

namespace EssayPage {
	export interface Props {
		essay: Essay;
		href: (page?: string) => string;
	}
}

/** One essay: the reading column, the garden notes it grew from, and its neighbours on the shelf. */
export function EssayPage(handle: Handle<EssayPage.Props>) {
	return () => {
		let { essay, href } = handle.props;
		let shelf = ESSAYS.filter((other) => other.topic === essay.topic);
		let index = shelf.findIndex((other) => other.slug === essay.slug);
		let newer = shelf[index - 1];
		let older = shelf[index + 1];
		let notes = NOTES.filter((note) => essay.notes.includes(note.slug));
		return (
			<>
				<RoomPlate
					slug="study"
					title={essay.title}
					lede={<p mix={[raw({ margin: 0 })]}>{essay.dek}</p>}
					trail={<Trail href={href} slug="study" />}
				>
					<p
						mix={[annotation(), raw({ margin: "0.5rem 0 0", color: "var(--ui-neutral-fg-muted)" })]}
					>
						<time datetime={essay.date}>{longDate(essay.date)}</time> · {essay.minutes} minutes ·{" "}
						<a href={`${href("study")}?topic=${essay.topic}`} mix={[inlineLink()]}>
							{TOPICS[essay.topic]}
						</a>
					</p>
				</RoomPlate>
				<Band>
					<div
						mix={[
							raw({
								display: "grid",
								gap: "3rem",
								"@media (min-width: 60rem)": {
									gridTemplateColumns: "minmax(0, 38rem) minmax(0, 16rem)",
									justifyContent: "space-between",
								},
							}),
						]}
					>
						<article data-slot="fennel-lane-essay" mix={[prose()]}>
							<Paragraphs paragraphs={essay.body} />
							<p mix={[raw({ fontStyle: "italic", color: "var(--ui-neutral-fg-muted)" })]}>
								— O. B.
							</p>
						</article>
						<aside
							aria-label="Where this essay came from"
							mix={[raw({ display: "grid", alignContent: "start", gap: "2rem" })]}
						>
							<div>
								<h2
									mix={[
										annotation(),
										raw({ margin: 0, fontFamily: "var(--fl-sans)", color: "var(--room-ink)" }),
									]}
								>
									Grew from these garden notes
								</h2>
								<ul
									mix={[
										raw({
											listStyle: "none",
											margin: "0.75rem 0 0",
											padding: 0,
											display: "grid",
											gap: "0.6rem",
										}),
									]}
								>
									{notes.map((note) => (
										<li mix={[raw({ fontFamily: "var(--fl-serif)", lineHeight: 1.4 })]}>
											<a href={href(`garden/${note.slug}`)} mix={[inlineLink()]}>
												{note.title}
											</a>
											<span
												mix={[
													raw({
														display: "block",
														fontSize: "0.85rem",
														color: "var(--ui-neutral-fg-muted)",
														fontStyle: "italic",
													}),
												]}
											>
												{STAGES[note.stage]}
											</span>
										</li>
									))}
								</ul>
							</div>
							<nav aria-label="On the same shelf">
								<h2
									mix={[
										annotation(),
										raw({ margin: 0, fontFamily: "var(--fl-sans)", color: "var(--room-ink)" }),
									]}
								>
									On the same shelf
								</h2>
								<ul
									mix={[
										raw({
											listStyle: "none",
											margin: "0.75rem 0 0",
											padding: 0,
											display: "grid",
											gap: "0.6rem",
										}),
									]}
								>
									{newer === undefined ? null : (
										<li mix={[raw({ fontFamily: "var(--fl-serif)", lineHeight: 1.4 })]}>
											<span
												mix={[
													raw({
														display: "block",
														fontSize: "0.85rem",
														color: "var(--ui-neutral-fg-muted)",
													}),
												]}
											>
												Newer
											</span>
											<a href={href(`study/${newer.slug}`)} mix={[inlineLink()]}>
												{newer.title}
											</a>
										</li>
									)}
									{older === undefined ? null : (
										<li mix={[raw({ fontFamily: "var(--fl-serif)", lineHeight: 1.4 })]}>
											<span
												mix={[
													raw({
														display: "block",
														fontSize: "0.85rem",
														color: "var(--ui-neutral-fg-muted)",
													}),
												]}
											>
												Older
											</span>
											<a href={href(`study/${older.slug}`)} mix={[inlineLink()]}>
												{older.title}
											</a>
										</li>
									)}
									{newer === undefined && older === undefined ? (
										<li
											mix={[
												raw({
													fontFamily: "var(--fl-serif)",
													fontStyle: "italic",
													color: "var(--ui-neutral-fg-muted)",
												}),
											]}
										>
											Alone on its shelf, for now.
										</li>
									) : null}
								</ul>
							</nav>
						</aside>
					</div>
				</Band>
			</>
		);
	};
}
