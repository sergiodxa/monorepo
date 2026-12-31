/**
 * The cabinet's personal and catalogue pages: about Noor with her visitors' book, what she is
 * up to now, the accession register of every object by date, search across every drawer, and
 * the page for a drawer that does not exist.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { SpecimenLabel } from "@sdxc/ui";
import { Guestbook, NowPage, Pinned, Tape } from "@sdxc/ui/personal";

import type { DemoPersonalContext } from "~/resources/views/demo-personal";

import type { CollectionId } from "../data/collections";

import { Portrait } from "../art";
import { CATALOGUE, findAccession, register, searchCatalogue } from "../data/catalogue";
import { COLLECTIONS, collection, labelDate } from "../data/collections";
import {
	column,
	DISPLAY,
	display,
	labelKey,
	mono,
	objectLink,
	pathHref,
	quietLink,
	SERIF,
	Stamp,
	tint,
} from "../parts";

namespace PersonalPage {
	export interface Props {
		context: DemoPersonalContext;
	}
}

/** The words a visitor can try when they do not know what to search for. */
const SUGGESTIONS = ["fog", "piano", "tram", "bell", "sister", "snow", "harbour"] as const;

namespace PageTitle {
	export interface Props {
		eyebrow: string;
		children: RemixNode;
	}
}

/** A personal page's title over its mono eyebrow, ruled off like a room header. */
function PageTitle(handle: Handle<PageTitle.Props>) {
	return () => (
		<header
			mix={[
				vstack({ gap: 3, align: "start" }),
				raw({
					paddingBlock: "clamp(2rem, 5vw, 4rem) 1.5rem",
					borderBlockEnd: "2px solid var(--curio-ink)",
				}),
			]}
		>
			<span mix={[mono()]}>{handle.props.eyebrow}</span>
			<h1 mix={[display("clamp(3rem, 9vw, 7rem)")]}>{handle.props.children}</h1>
		</header>
	);
}

/**
 * About Noor: her portrait pinned up, who she is and how the cabinet works, and a visitors'
 * book that thanks a signer after the post redirects back here.
 */
export function AboutPage(handle: Handle<PersonalPage.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let signed = query.get("signed") === "1";
		return (
			<div mix={[column()]}>
				<PageTitle eyebrow="About · the keeper of the cabinet">
					Hello, I'm{" "}
					<span mix={[raw({ fontFamily: SERIF, fontStyle: "italic", fontWeight: 400 })]}>Noor</span>
					.
				</PageTitle>
				<div
					mix={[
						raw({ display: "grid", gap: "3rem", paddingBlockStart: "3rem" }),
						media(
							"(min-width: 56rem)",
							raw({ gridTemplateColumns: "18rem minmax(0, 1fr)", gap: "4.5rem" }),
						),
					]}
				>
					<Pinned
						tilt={-3}
						data-slot="curio-portrait"
						mix={[raw({ maxInlineSize: "18rem", alignSelf: "start" })]}
					>
						<Tape at="top" />
						<div
							mix={[
								raw({
									padding: "0.7rem 0.7rem 2.4rem",
									backgroundColor: "oklch(0.985 0.006 85)",
									boxShadow: "0 22px 36px -24px rgb(0 0 0 / 0.65)",
								}),
							]}
						>
							<Portrait />
						</div>
					</Pinned>
					<div
						mix={[
							vstack({ gap: 5, align: "stretch" }),
							raw({ maxInlineSize: "40rem", fontSize: "1.1rem", lineHeight: 1.65 }),
						]}
					>
						<p
							mix={[
								raw({
									margin: 0,
									fontFamily: SERIF,
									fontStyle: "italic",
									fontSize: "1.45rem",
									lineHeight: 1.4,
								}),
							]}
						>
							I tune pianos in Rotterdam: concert grands between rehearsals, school uprights with
							radiators under them, and one piano a year in a house where nobody plays.
						</p>
						<p mix={[raw({ margin: 0 })]}>
							The job trains you to notice small things: a string a few cents flat, a room that eats
							the high notes, a key nobody has pressed in years. Somewhere along the way I started
							keeping the small things I noticed. This site is where they live.
						</p>
						<p mix={[raw({ margin: 0 })]}>
							It is not a portfolio and there is nothing to buy. It is a cabinet: nine drawers of
							unrelated things I love, each kept its own way. Photographs go in albums, records
							stand on a shelf, journeys get a plotting sheet, keys lie in a felt tray.
						</p>
						<h2 mix={[display("1.8rem"), raw({ marginBlockStart: "1rem" })]}>
							How the cabinet works
						</h2>
						<ul
							mix={[
								raw({
									margin: 0,
									paddingInlineStart: "1.2rem",
									listStyle: "disc",
									display: "grid",
									gap: "0.6rem",
								}),
							]}
						>
							<li>
								Every object gets a catalogue number when it enters its drawer, and keeps it.
								Numbers are never reused.
							</li>
							<li>
								Every label is written by me. Where I do not know something, the label says so and
								makes a guess.
							</li>
							<li>
								Objects that belong together across drawers are kept near each other. Follow the{" "}
								<em>kept near</em> notes and you'll walk the cabinet the way I do.
							</li>
							<li>
								The <a href={href("register")}>accession register</a> lists everything by the day it
								came in.
							</li>
						</ul>
					</div>
				</div>
				<VisitorsBook signed={signed} action={href("about")} />
			</div>
		);
	};
}

namespace VisitorsBook {
	export interface Props {
		/** Whether the visitor has just signed, which swaps the form for a thank-you. */
		signed: boolean;
		action: string;
	}
}

/** The visitors' book: a POST form that redirects back with a thank-you, keeping nothing. */
function VisitorsBook(handle: Handle<VisitorsBook.Props>) {
	return () => {
		let { action, signed } = handle.props;
		let field = raw({
			inlineSize: "100%",
			padding: "0.6rem 0.7rem",
			border: "1.5px solid var(--curio-ink)",
			borderRadius: 0,
			backgroundColor: "var(--curio-paper)",
			color: "var(--curio-ink)",
			font: "inherit",
		});
		return (
			<Guestbook
				id="visitors-book"
				aria-labelledby="curio-visitors"
				data-slot="curio-visitors-book"
				mix={[
					raw({
						marginBlockStart: "4rem",
						border: "2px solid var(--curio-ink)",
						"--ui-guestbook-bg": "var(--curio-wall-deep)",
						"--ui-guestbook-gutter-color": "var(--curio-rule)",
						"--ui-guestbook-padding": "clamp(1.5rem, 4vw, 2.5rem)",
						"--ui-guestbook-rule-color": "var(--curio-rule)",
						"--ui-guestbook-thanks-bg": "var(--curio-paper)",
						"--ui-guestbook-thanks-edge-color": "var(--curio-records)",
					}),
				]}
			>
				<Guestbook.Page>
					<h2 id="curio-visitors" mix={[display("clamp(2rem, 4vw, 2.8rem)")]}>
						The visitors' book
					</h2>
					<p
						mix={[
							raw({
								margin: 0,
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "1.1rem",
								lineHeight: 1.45,
							}),
						]}
					>
						Museums keep one by the door. Tell me which drawer you lingered at, or what I should add
						to it.
					</p>
				</Guestbook.Page>
				<Guestbook.Page>
					{signed ? (
						<Guestbook.Thanks mix={[vstack({ gap: 3, align: "start" })]}>
							<Stamp>Signed, thank you</Stamp>
							<p mix={[raw({ fontFamily: SERIF, fontStyle: "italic", fontSize: "1.2rem" })]}>
								Your note is in the book. I read it on Sunday mornings, with coffee.
							</p>
						</Guestbook.Thanks>
					) : (
						<Guestbook.Form action={action}>
							<label mix={[vstack({ gap: 1, align: "stretch" }), mono("0.7rem")]}>
								Your name
								<input name="name" required autocomplete="name" mix={[field]} />
							</label>
							<label mix={[vstack({ gap: 1, align: "stretch" }), mono("0.7rem")]}>
								The drawer you lingered at
								<select name="drawer" mix={[field]}>
									{COLLECTIONS.map((entry) => (
										<option value={entry.id}>
											{entry.drawer} · {entry.label}
										</option>
									))}
								</select>
							</label>
							<label mix={[vstack({ gap: 1, align: "stretch" }), mono("0.7rem")]}>
								A note
								<textarea name="note" rows={3} mix={[field, raw({ resize: "vertical" })]} />
							</label>
							<button
								type="submit"
								mix={[
									mono("0.76rem"),
									raw({
										padding: "0.7rem 1.1rem",
										border: "2px solid var(--curio-ink)",
										backgroundColor: "var(--curio-ink)",
										color: "var(--curio-wall)",
										fontWeight: 700,
										cursor: "pointer",
									}),
									hover(
										raw({ backgroundColor: "var(--curio-records)", color: "var(--curio-on-key)" }),
									),
									focusVisible(
										raw({ outline: "3px solid var(--curio-records)", outlineOffset: "3px" }),
									),
								]}
							>
								Sign the book
							</button>
						</Guestbook.Form>
					)}
				</Guestbook.Page>
			</Guestbook>
		);
	};
}

/** What Noor is up to this month, each line linked into the drawer it comes from. */
export function NowRoom(handle: Handle<PersonalPage.Props>) {
	return () => {
		let { href } = handle.props.context;
		let lines: { label: string; collection: CollectionId; slug?: string; text: string }[] = [
			{
				label: "Working",
				collection: "workbench",
				slug: "harbour-horns",
				text: "Two hundred ships' horns logged from the balcony. Wind is winning; a furry microphone cover is on its way.",
			},
			{
				label: "Listening",
				collection: "records",
				slug: "saudade-for-machines",
				text: "Transcribing verse three of 'Miradouro' for my Portuguese homework. Two words still guessed.",
			},
			{
				label: "Playing",
				collection: "games",
				slug: "the-lighthouse-keepers-almanac",
				text: "Winter has come to the lighthouse. I lost the light in a gale and logged it honestly.",
			},
			{
				label: "Learning",
				collection: "learning",
				text: "Week 31 of the cello. Long bows on open strings, ten minutes a day, with a drone.",
			},
			{
				label: "Planning",
				collection: "journeys",
				text: "A spring trip to the Azores, for the whale-watching boats' engines and the tuning of church bells in Ponta Delgada.",
			},
			{
				label: "Collecting",
				collection: "keys",
				slug: "the-ferry-locker-key",
				text: "Still asking around about locker 31. The ferry office now knows me by name.",
			},
		];
		return (
			<div mix={[column()]}>
				<PageTitle eyebrow="Now · updated 24 November 2026 · Rotterdam">
					Now<span mix={[raw({ color: "var(--curio-records)" })]}>.</span>
				</PageTitle>
				<p
					mix={[
						raw({
							margin: "2rem 0 0",
							fontFamily: SERIF,
							fontStyle: "italic",
							fontSize: "1.3rem",
							lineHeight: 1.45,
							maxInlineSize: "40rem",
						}),
					]}
				>
					What has my attention this month. When it changes I rewrite this page rather than post
					about it.
				</p>
				<NowPage
					data-slot="curio-now"
					mix={[
						raw({
							marginBlockStart: "2.5rem",
							"--ui-now-page-rule-color": "var(--curio-rule)",
							"--ui-now-page-label-width": "12rem",
							"--ui-now-page-aside-width": "12rem",
							"--ui-now-page-label-fg": "var(--curio-ink)",
							"--ui-now-page-label-font-family": DISPLAY,
							"--ui-now-page-label-font-size": "clamp(1.6rem, 3vw, 2.2rem)",
							"--ui-now-page-label-font-weight": "850",
							"--ui-now-page-label-letter-spacing": "-0.035em",
							"--ui-now-page-label-text-transform": "none",
							"--ui-now-page-text-font-size": "1.12rem",
						}),
					]}
				>
					{lines.map((line) => (
						<NowPage.Row>
							<NowPage.Label>{line.label}</NowPage.Label>
							<NowPage.Text mix={[raw({ maxInlineSize: "38rem" })]}>{line.text}</NowPage.Text>
							<NowPage.Aside>
								<a
									href={href(
										line.slug === undefined ? line.collection : `${line.collection}/${line.slug}`,
									)}
									mix={[mono("0.7rem"), hstack({ gap: 2, align: "center" })]}
								>
									<span
										aria-hidden="true"
										mix={[
											raw({
												inlineSize: "0.7rem",
												blockSize: "0.7rem",
												backgroundColor: tint(line.collection),
											}),
										]}
									/>
									{line.slug === undefined
										? collection(line.collection).label
										: (findAccession(line.collection, line.slug)?.number ?? "")}{" "}
									→
								</a>
							</NowPage.Aside>
						</NowPage.Row>
					))}
				</NowPage>
			</div>
		);
	};
}

/** The accession register: every object by the date it came in, filterable by drawer. */
export function RegisterPage(handle: Handle<PersonalPage.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let param = query.get("drawer");
		let drawer = COLLECTIONS.find((entry) => entry.id === param)?.id ?? null;
		let rows = register().filter((entry) => drawer === null || entry.collection === drawer);
		let years = [...new Set(rows.map((entry) => entry.added.slice(0, 4)))];
		return (
			<div mix={[column()]}>
				<PageTitle eyebrow={`Accession register · ${CATALOGUE.length} objects since 2014`}>
					The register
				</PageTitle>
				<nav
					aria-label="Show one drawer"
					data-slot="curio-register-filter"
					mix={[raw({ paddingBlock: "1.5rem" })]}
				>
					<ul
						mix={[
							hstack({ gap: 2 }),
							raw({ listStyle: "none", margin: 0, padding: 0, flexWrap: "wrap" }),
						]}
					>
						{[{ id: null, label: "Every drawer", drawer: "·" }, ...COLLECTIONS].map((entry) => (
							<li>
								<a
									href={
										entry.id === null ? href("register") : `${href("register")}?drawer=${entry.id}`
									}
									aria-current={drawer === entry.id ? "page" : undefined}
									mix={[
										hstack({ gap: 1.5, align: "center" }),
										mono("0.68rem"),
										raw({
											padding: "0.35rem 0.6rem",
											border: "1px solid var(--curio-ink)",
											color: "inherit",
											textDecoration: "none",
											backgroundColor: "var(--curio-paper)",
										}),
										hover(raw({ backgroundColor: "var(--curio-wall-deep)" })),
										focusVisible(
											raw({ outline: "2px solid var(--curio-ink)", outlineOffset: "2px" }),
										),
										when(
											"&[aria-current]",
											raw({ backgroundColor: "var(--curio-ink)", color: "var(--curio-wall)" }),
										),
									]}
								>
									{entry.id === null ? null : (
										<span
											aria-hidden="true"
											mix={[
												raw({
													inlineSize: "0.6rem",
													blockSize: "0.6rem",
													backgroundColor: tint(entry.id),
												}),
											]}
										/>
									)}
									{entry.label}
								</a>
							</li>
						))}
					</ul>
				</nav>
				{years.map((year) => (
					<section
						aria-labelledby={`curio-year-${year}`}
						mix={[
							raw({
								display: "grid",
								gap: "0.5rem 2rem",
								paddingBlock: "1.5rem",
								borderBlockStart: "2px solid var(--curio-ink)",
							}),
							media("(min-width: 56rem)", raw({ gridTemplateColumns: "10rem minmax(0, 1fr)" })),
						]}
					>
						<h2
							id={`curio-year-${year}`}
							mix={[display("clamp(2.4rem, 5vw, 3.6rem)"), raw({ alignSelf: "start" })]}
						>
							{year}
						</h2>
						<ol mix={[raw({ listStyle: "none", margin: 0, padding: 0 })]}>
							{rows
								.filter((entry) => entry.added.startsWith(year))
								.map((entry) => (
									<li mix={[raw({ borderBlockEnd: "1px solid var(--curio-rule)" })]}>
										<a
											href={pathHref(href, entry.path)}
											mix={[
												raw({
													display: "grid",
													gridTemplateColumns: "5.5rem 5.5rem minmax(0, 1fr)",
													gap: "0.25rem 1rem",
													alignItems: "baseline",
													paddingBlock: "0.7rem",
													color: "inherit",
													textDecoration: "none",
												}),
												media(
													"(max-width: 36rem)",
													raw({ gridTemplateColumns: "5.5rem minmax(0, 1fr)" }),
												),
												hover(raw({ backgroundColor: "var(--curio-wall-deep)" })),
												focusVisible(raw({ outline: "2px solid var(--curio-ink)" })),
											]}
										>
											<span mix={[mono("0.66rem"), raw({ color: "var(--curio-muted)" })]}>
												{labelDate(entry.added).slice(0, -5)}
											</span>
											<span
												mix={[
													hstack({ gap: 1.5, align: "center" }),
													mono("0.66rem"),
													raw({ fontWeight: 700 }),
												]}
											>
												<span
													aria-hidden="true"
													mix={[
														raw({
															inlineSize: "0.6rem",
															blockSize: "0.6rem",
															backgroundColor: tint(entry.collection),
															flex: "none",
														}),
													]}
												/>
												{entry.number}
											</span>
											<span
												mix={[
													raw({ fontWeight: 650 }),
													media("(max-width: 36rem)", raw({ gridColumn: "1 / -1" })),
												]}
											>
												{entry.title}{" "}
												<span mix={[raw({ fontWeight: 400, color: "var(--curio-muted)" })]}>
													— {entry.byline}
												</span>
											</span>
										</a>
									</li>
								))}
						</ol>
					</section>
				))}
			</div>
		);
	};
}

/** Search across every drawer: the query field, suggestions, and results grouped by drawer. */
export function SearchPage(handle: Handle<PersonalPage.Props>) {
	return () => {
		let { href, query } = handle.props.context;
		let q = query.get("q")?.trim() ?? "";
		let results = searchCatalogue(q);
		let drawers = COLLECTIONS.filter((entry) =>
			results.some((result) => result.collection === entry.id),
		);
		return (
			<div mix={[column()]}>
				<PageTitle
					eyebrow={
						q === ""
							? "Search · every drawer at once"
							: `Search · ${results.length} ${results.length === 1 ? "object" : "objects"} found`
					}
				>
					{q === "" ? "Find a thing" : `“${q}”`}
				</PageTitle>
				<form
					method="get"
					action={href("search")}
					role="search"
					data-slot="curio-search"
					mix={[raw({ display: "flex", marginBlock: "2rem 1rem", maxInlineSize: "40rem" })]}
				>
					<input
						id="curio-search-page"
						aria-label="Search the cabinet"
						type="search"
						name="q"
						value={q}
						placeholder="A word, a place, a feeling"
						mix={[
							raw({
								flex: 1,
								minInlineSize: 0,
								padding: "0.9rem 1rem",
								fontSize: "1.2rem",
								border: "2px solid var(--curio-ink)",
								borderInlineEnd: 0,
								borderRadius: 0,
								backgroundColor: "var(--curio-paper)",
								color: "var(--curio-ink)",
							}),
							focusVisible(
								raw({ outline: "3px solid var(--curio-records)", outlineOffset: "1px" }),
							),
						]}
					/>
					<button
						type="submit"
						mix={[
							mono("0.8rem"),
							raw({
								padding: "0 1.3rem",
								border: "2px solid var(--curio-ink)",
								backgroundColor: "var(--curio-ink)",
								color: "var(--curio-wall)",
								fontWeight: 700,
								cursor: "pointer",
							}),
							hover(raw({ backgroundColor: "var(--curio-records)", color: "var(--curio-on-key)" })),
							focusVisible(
								raw({ outline: "3px solid var(--curio-records)", outlineOffset: "2px" }),
							),
						]}
					>
						Search
					</button>
				</form>
				<p mix={[hstack({ gap: 2, align: "center" }), raw({ flexWrap: "wrap", margin: 0 })]}>
					<span mix={[mono("0.68rem"), raw({ color: "var(--curio-muted)" })]}>Try</span>
					{SUGGESTIONS.map((word) => (
						<a
							href={`${href("search")}?q=${word}`}
							mix={[
								mono("0.7rem"),
								raw({
									padding: "0.25rem 0.55rem",
									border: "1px solid var(--curio-rule)",
									color: "inherit",
									textDecoration: "none",
									backgroundColor: "var(--curio-paper)",
								}),
								hover(raw({ borderColor: "var(--curio-ink)" })),
							]}
						>
							{word}
						</a>
					))}
				</p>
				{q !== "" && results.length === 0 ? (
					<p
						mix={[
							raw({
								marginBlockStart: "3rem",
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "1.4rem",
								maxInlineSize: "34rem",
							}),
						]}
					>
						Nothing in any drawer mentions “{q}”. That might mean I should go and find one.
					</p>
				) : null}
				{drawers.map((entry) => (
					<section
						aria-labelledby={`curio-found-${entry.id}`}
						data-slot="curio-search-results"
						mix={[raw({ paddingBlockStart: "2.5rem" })]}
					>
						<h2
							id={`curio-found-${entry.id}`}
							mix={[
								hstack({ gap: 3, align: "baseline" }),
								raw({
									margin: "0 0 1rem",
									paddingBlockEnd: "0.5rem",
									borderBlockEnd: "2px solid var(--curio-ink)",
								}),
							]}
						>
							<span mix={[display("1.8rem")]}>{entry.label}</span>
							<span mix={[mono()]}>Drawer {entry.drawer}</span>
						</h2>
						<ul
							mix={[
								raw({
									listStyle: "none",
									margin: 0,
									padding: 0,
									display: "grid",
									gap: "1.25rem",
									gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 17rem), 1fr))",
								}),
							]}
						>
							{results
								.filter((result) => result.collection === entry.id)
								.map((result) => (
									<li>
										<a href={pathHref(href, result.path)} mix={[objectLink()]}>
											<SpecimenLabel style={labelKey(result.collection)}>
												<SpecimenLabel.Number>{result.number}</SpecimenLabel.Number>
												<SpecimenLabel.Title>{result.title}</SpecimenLabel.Title>
												<SpecimenLabel.Meta>{result.byline}</SpecimenLabel.Meta>
												<SpecimenLabel.Note>{result.summary}</SpecimenLabel.Note>
											</SpecimenLabel>
										</a>
									</li>
								))}
						</ul>
					</section>
				))}
			</div>
		);
	};
}

/** The page for a drawer or object the cabinet does not hold: an empty label and ways back. */
export function NotFoundPage(handle: Handle<PersonalPage.Props>) {
	return () => {
		let { href } = handle.props.context;
		return (
			<div
				mix={[
					column(),
					raw({ display: "grid", gap: "3rem", paddingBlockStart: "clamp(3rem, 8vw, 6rem)" }),
					media(
						"(min-width: 56rem)",
						raw({ gridTemplateColumns: "minmax(0, 1fr) 20rem", alignItems: "center" }),
					),
				]}
			>
				<div mix={[vstack({ gap: 5, align: "start" })]}>
					<span mix={[mono()]}>Error 404 · no such drawer</span>
					<h1 mix={[display("clamp(3rem, 9vw, 7rem)")]}>This drawer is empty.</h1>
					<p
						mix={[
							raw({
								margin: 0,
								fontFamily: SERIF,
								fontStyle: "italic",
								fontSize: "1.3rem",
								lineHeight: 1.45,
								maxInlineSize: "34rem",
							}),
						]}
					>
						Whatever was here has no catalogue number, or never had one. Try the front wall, or
						search every drawer at once.
					</p>
					<div mix={[hstack({ gap: 4, align: "center" }), raw({ flexWrap: "wrap" })]}>
						<a
							href={href()}
							mix={[
								mono("0.8rem"),
								raw({
									padding: "0.7rem 1.1rem",
									backgroundColor: "var(--curio-ink)",
									color: "var(--curio-wall)",
									textDecoration: "none",
									fontWeight: 700,
								}),
								focusVisible(
									raw({ outline: "3px solid var(--curio-records)", outlineOffset: "3px" }),
								),
							]}
						>
							Back to the front wall
						</a>
						<a href={href("search")} mix={[mono("0.8rem"), quietLink()]}>
							Search the cabinet →
						</a>
					</div>
				</div>
				<Pinned tilt={4}>
					<Tape at="top" />
					<SpecimenLabel style={labelKey("keys")} mix={[raw({ minBlockSize: "12rem" })]}>
						<SpecimenLabel.Number>??·000</SpecimenLabel.Number>
						<SpecimenLabel.Title>Object unknown</SpecimenLabel.Title>
						<SpecimenLabel.Meta>Provenance unknown · function unknown</SpecimenLabel.Meta>
						<SpecimenLabel.Note>
							A museum would write “function unknown”. I would write a story, but there is nothing
							here to tell one about.
						</SpecimenLabel.Note>
					</SpecimenLabel>
				</Pinned>
			</div>
		);
	};
}
