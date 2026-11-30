/**
 * The logbook by the gate and the search through every room. The logbook records what changed
 * in the house, month by month and narrowable to one room; search reads every room's things
 * and answers grouped by the room each one lives in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";

import type { RoomSlug } from "~/resources/views/demo-personal/fennel-lane/content";

import {
	CHANGES,
	GUESTBOOK,
	NOW,
	ROOMS,
} from "~/resources/views/demo-personal/fennel-lane/content";
import { annotation, measure, roomVars } from "~/resources/views/demo-personal/fennel-lane/frame";
import {
	Band,
	Ledger,
	RoomFilters,
	SearchBox,
} from "~/resources/views/demo-personal/fennel-lane/parts";
import {
	ALBUMS,
	BOXES,
	PROJECTS,
	RECIPES,
} from "~/resources/views/demo-personal/fennel-lane/things";
import { ESSAYS, NOTES, plainText } from "~/resources/views/demo-personal/fennel-lane/writing";

namespace PageHead {
	export interface Props {
		eyebrow: string;
		title: string;
		children: RemixNode;
	}
}

/** The heading band of a page that belongs to the whole house rather than one room. */
function PageHead(handle: Handle<PageHead.Props>) {
	return () => {
		let { children, eyebrow, title } = handle.props;
		return (
			<header mix={[raw({ borderBlockEnd: "1px solid var(--ui-neutral-border)" })]}>
				<div
					mix={[
						measure(),
						raw({ display: "grid", gap: "0.9rem", paddingBlock: "clamp(2rem, 5vw, 3.5rem)" }),
					]}
				>
					<p mix={[annotation(), raw({ margin: 0, color: "var(--ui-brand-fg)" })]}>{eyebrow}</p>
					<h1
						mix={[
							raw({
								margin: 0,
								fontSize: "clamp(2.4rem, 6vw, 4rem)",
								lineHeight: 1.05,
								letterSpacing: "-0.015em",
							}),
						]}
					>
						{title}
					</h1>
					{children}
				</div>
			</header>
		);
	};
}

/**
 * Reads the room a query narrows the logbook to.
 *
 * @returns The room, or `null` for the whole house.
 */
function readRoom(query: URLSearchParams): RoomSlug | null {
	let value = query.get("room");
	return ROOMS.find((entry) => entry.slug === value)?.slug ?? null;
}

/** The logbook: every change in the house, month by month, or only one room's. */
export function ChangesPage(
	handle: Handle<{ href: (page?: string) => string; query: URLSearchParams }>,
) {
	return () => {
		let { href, query } = handle.props;
		let only = readRoom(query);
		let entries = CHANGES.filter((change) => only === null || change.room === only);
		let months = [...new Set(entries.map((change) => change.date.slice(0, 7)))];
		return (
			<>
				<PageHead eyebrow="Pinned to the gatepost" title="The logbook">
					<p
						mix={[
							raw({
								margin: 0,
								maxInlineSize: "40rem",
								fontFamily: "var(--fl-serif)",
								fontSize: "1.15rem",
								lineHeight: 1.55,
								color: "var(--ui-neutral-fg)",
							}),
						]}
					>
						Everything that changed in the house, newest first: what was planted, tended, shelved,
						hung or carried up to the attic. It is a record of the house, not the way around it.
					</p>
					<RoomFilters
						label="Changes by room"
						filters={[
							{
								label: "Whole house",
								href: href("changes"),
								count: CHANGES.length,
								current: only === null,
							},
							...ROOMS.map((entry) => ({
								label: entry.name,
								href: `${href("changes")}?room=${entry.slug}`,
								count: CHANGES.filter((change) => change.room === entry.slug).length,
								current: only === entry.slug,
							})),
						]}
					/>
				</PageHead>
				<Band label="Entries">
					<div
						data-slot="fennel-lane-logbook"
						mix={[raw({ display: "grid", gap: "2.5rem", maxInlineSize: "48rem" })]}
					>
						{months.map((month) => (
							<section aria-labelledby={`month-${month}`}>
								<h2
									id={`month-${month}`}
									mix={[raw({ margin: 0, fontSize: "1.4rem", fontStyle: "italic" })]}
								>
									{new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en-GB", {
										month: "long",
										year: "numeric",
										timeZone: "UTC",
									})}
								</h2>
								<Ledger
									entries={entries.filter((change) => change.date.startsWith(month))}
									href={href}
								/>
							</section>
						))}
					</div>
				</Band>
			</>
		);
	};
}

/** One thing in the house search can find, with the words it is found by. */
interface Findable {
	room: RoomSlug;
	kind: string;
	title: string;
	page: string;
	text: string;
}

/** Everything in every room, flattened once into what search reads. */
const FINDABLE: readonly Findable[] = [
	...ESSAYS.map((essay) => ({
		room: "study" as const,
		kind: "Essay",
		title: essay.title,
		page: `study/${essay.slug}`,
		text: [essay.dek, ...essay.body].join(" "),
	})),
	...NOTES.map((note) => ({
		room: "garden" as const,
		kind: "Garden note",
		title: note.title,
		page: `garden/${note.slug}`,
		text: note.body.map(plainText).join(" "),
	})),
	...PROJECTS.map((project) => ({
		room: "workshop" as const,
		kind: "Project",
		title: project.name,
		page: `workshop/${project.slug}`,
		text: [
			project.tag,
			project.purpose,
			project.lesson,
			...project.materials,
			...project.log.map((line) => line.text),
		].join(" "),
	})),
	...RECIPES.map((recipe) => ({
		room: "kitchen" as const,
		kind: "Recipe",
		title: recipe.title,
		page: `kitchen/${recipe.slug}`,
		text: [
			recipe.intro,
			...recipe.ingredients.map((line) => line.item),
			...recipe.method,
			...recipe.margin.map((line) => line.text),
		].join(" "),
	})),
	...ALBUMS.map((album) => ({
		room: "gallery" as const,
		kind: "Album",
		title: album.title,
		page: `gallery/${album.slug}`,
		text: [album.place, album.note, ...album.photos.map((photo) => photo.caption)].join(" "),
	})),
	...BOXES.map((box) => ({
		room: "attic" as const,
		kind: "Box",
		title: box.label,
		page: `attic/${box.slug}`,
		text: [
			...box.letter,
			...box.items.map((item) => `${item.name} ${item.kind} ${item.note}`),
		].join(" "),
	})),
	{
		room: "porch",
		kind: "Note on the door",
		title: "What I'm doing now",
		page: "porch/now",
		text: NOW.flatMap((entry) => entry.lines).join(" "),
	},
	{
		room: "porch",
		kind: "Guestbook",
		title: "The guestbook",
		page: "porch/guestbook",
		text: GUESTBOOK.map((entry) => `${entry.name} ${entry.from} ${entry.message}`).join(" "),
	},
];

/** One search result, with the stretch of text around the first word found. */
interface Found extends Findable {
	before: string;
	match: string;
	after: string;
}

/**
 * Finds every thing whose title or text holds every word of the query, case aside, and cuts
 * a snippet around the first word found in its text.
 */
function search(query: string): Found[] {
	let words = query
		.toLowerCase()
		.split(/\s+/)
		.filter((word) => word.length > 1);
	if (words.length === 0) return [];
	return FINDABLE.flatMap((thing) => {
		let haystack = `${thing.title} ${thing.text}`.toLowerCase();
		if (!words.every((word) => haystack.includes(word))) return [];
		let lower = thing.text.toLowerCase();
		let at = lower.indexOf(words[0]!);
		if (at === -1)
			return [
				{
					...thing,
					before: thing.text.slice(0, 150),
					match: "",
					after: thing.text.length > 150 ? "…" : "",
				},
			];
		let start = Math.max(0, at - 70);
		let end = at + words[0]!.length;
		return [
			{
				...thing,
				before: `${start > 0 ? "…" : ""}${thing.text.slice(start, at)}`,
				match: thing.text.slice(at, end),
				after: `${thing.text.slice(end, end + 90)}${end + 90 < thing.text.length ? "…" : ""}`,
			},
		];
	});
}

/** The search page: the box, and what it found grouped by the room each thing lives in. */
export function SearchPage(
	handle: Handle<{ href: (page?: string) => string; query: URLSearchParams }>,
) {
	return () => {
		let { href, query } = handle.props;
		let asked = (query.get("q") ?? "").trim();
		let found = search(asked);
		let rooms = ROOMS.filter((entry) => found.some((thing) => thing.room === entry.slug));
		return (
			<>
				<PageHead eyebrow="Looking for something?" title="Search the house">
					<SearchBox action={href("search")} value={asked} id="fennel-lane-search-page" />
				</PageHead>
				<Band label="Results">
					<div data-slot="fennel-lane-results" mix={[raw({ maxInlineSize: "48rem" })]}>
						<SearchSummary asked={asked} count={found.length} rooms={rooms.length} />
						{rooms.map((entry) => (
							<section
								aria-labelledby={`found-${entry.slug}`}
								mix={[roomVars(entry.hue), raw({ marginBlockStart: "2.25rem" })]}
							>
								<h2
									id={`found-${entry.slug}`}
									mix={[
										raw({
											margin: 0,
											fontSize: "1.35rem",
											display: "flex",
											alignItems: "center",
											gap: "0.6rem",
										}),
									]}
								>
									<span
										aria-hidden="true"
										mix={[
											raw({
												inlineSize: "0.75rem",
												blockSize: "0.75rem",
												borderRadius: "50%",
												backgroundColor: "var(--room-accent)",
											}),
										]}
									/>
									In the {entry.name}
								</h2>
								<ol
									mix={[
										raw({
											listStyle: "none",
											margin: "0.75rem 0 0",
											padding: 0,
											borderBlockStart: "1px solid var(--ui-neutral-border)",
										}),
									]}
								>
									{found
										.filter((thing) => thing.room === entry.slug)
										.map((thing) => (
											<li
												mix={[
													raw({
														paddingBlock: "1rem",
														borderBlockEnd: "1px solid var(--ui-neutral-border)",
													}),
												]}
											>
												<p
													mix={[
														annotation(),
														raw({ margin: 0, fontSize: "0.62rem", color: "var(--room-ink)" }),
													]}
												>
													{thing.kind}
												</p>
												<a
													href={href(thing.page)}
													mix={[
														raw({
															display: "inline-block",
															marginBlockStart: "0.2rem",
															fontFamily: "var(--fl-serif)",
															fontSize: "1.25rem",
															color: "var(--ui-neutral-fg-emphasis)",
															textDecorationColor: "var(--room-accent)",
															textUnderlineOffset: "0.2em",
															"&:focus-visible": {
																outline: "2px solid var(--ui-brand-ring)",
																outlineOffset: "2px",
															},
														}),
													]}
												>
													{thing.title}
												</a>
												<p
													mix={[
														raw({
															margin: "0.35rem 0 0",
															color: "var(--ui-neutral-fg)",
															lineHeight: 1.55,
														}),
													]}
												>
													{thing.before}
													{thing.match === "" ? null : (
														<mark
															mix={[
																raw({
																	backgroundColor:
																		"light-dark(oklch(0.9 0.1 90), oklch(0.45 0.08 90))",
																	color: "inherit",
																	paddingInline: "0.1em",
																}),
															]}
														>
															{thing.match}
														</mark>
													)}
													{thing.after}
												</p>
											</li>
										))}
								</ol>
							</section>
						))}
					</div>
				</Band>
			</>
		);
	};
}

/** The line above the results saying what was looked for and where it was found. */
function SearchSummary(handle: Handle<{ asked: string; count: number; rooms: number }>) {
	return () => {
		let { asked, count, rooms } = handle.props;
		let style = raw({
			margin: 0,
			fontFamily: "var(--fl-serif)",
			fontSize: "1.15rem",
			fontStyle: "italic",
			color: "var(--ui-neutral-fg-muted)",
		});
		if (asked === "") {
			return <p mix={[style]}>Type a word above. Try fennel, signatures, timezones or tide.</p>;
		}
		if (count === 0) {
			return (
				<p role="status" mix={[style]}>
					Nothing in the house mentions “{asked}”. Try a shorter word, or walk the rooms from the
					plan.
				</p>
			);
		}
		return (
			<p role="status" mix={[style]}>
				{count === 1 ? "One thing" : `${count} things`} mention “{asked}”, in{" "}
				{rooms === 1 ? "one room" : `${rooms} rooms`}.
			</p>
		);
	};
}
