/**
 * Curio, the cabinet of curiosities of Noor Achterberg, an invented piano tuner in Rotterdam:
 * nine drawers of unrelated things she loves, each with its own layout, catalogued with
 * numbers and labels. This module routes every page of the site to the drawer that draws it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import type {
	DemoPersonalContext,
	DemoPersonalPage,
	DemoPersonalSite,
} from "~/resources/views/demo-personal";

import { COLLECTIONS } from "./data/collections";
import { FILMS } from "./data/films";
import { GAMES } from "./data/games";
import { JOURNEYS } from "./data/journeys";
import { KEYS } from "./data/keys";
import { ALBUMS } from "./data/photographs";
import { RECORDS } from "./data/records";
import { PROJECTS } from "./data/workbench";
import { PIECES } from "./data/writing";
import { BRAND, CurioShell, NEUTRAL, TOKENS } from "./frame";
import { FilmPage, FilmsRoom } from "./pages/films";
import { GamePage, GamesRoom } from "./pages/games";
import { HomePage } from "./pages/home";
import { JourneyPage, JourneysRoom } from "./pages/journeys";
import { KeyPage, KeysRoom } from "./pages/keys";
import { LearningRoom } from "./pages/learning";
import { AboutPage, NotFoundPage, NowRoom, RegisterPage, SearchPage } from "./pages/personal";
import { AlbumPage, PhotographsRoom } from "./pages/photographs";
import { RecordPage, RecordsRoom } from "./pages/records";
import { ProjectPage, WorkbenchRoom } from "./pages/workbench";
import { PiecePage, WritingRoom } from "./pages/writing";

/** The slugs of every object with its own page, by the drawer that holds it. */
const OBJECT_SLUGS: Record<string, readonly string[]> = {
	photographs: ALBUMS.map((album) => album.slug),
	records: RECORDS.map((record) => record.slug),
	games: GAMES.map((game) => game.slug),
	journeys: JOURNEYS.map((journey) => journey.slug),
	films: FILMS.map((film) => film.slug),
	keys: KEYS.map((key) => key.slug),
	writing: PIECES.map((piece) => piece.slug),
	workbench: PROJECTS.map((project) => project.slug),
};

/** Wraps a page in the cabinet's frame, marking the drawer or page it belongs to. */
function page(
	context: DemoPersonalContext,
	title: string,
	current: string | undefined,
	body: RemixNode,
): DemoPersonalPage {
	return {
		title,
		body: (
			<CurioShell context={context} current={current}>
				{body}
			</CurioShell>
		),
	};
}

/**
 * Draws a drawer's room for a one-segment path, or `null` for a name no drawer or personal
 * page answers to.
 */
function roomPage(context: DemoPersonalContext, name: string): DemoPersonalPage | null {
	switch (name) {
		case "photographs":
			return page(context, "Photographs", name, <PhotographsRoom context={context} />);
		case "records":
			return page(context, "Records", name, <RecordsRoom context={context} />);
		case "games":
			return page(context, "Games", name, <GamesRoom context={context} />);
		case "journeys":
			return page(context, "Journeys", name, <JourneysRoom context={context} />);
		case "films":
			return page(context, "Films", name, <FilmsRoom context={context} />);
		case "keys":
			return page(context, "Orphan keys", name, <KeysRoom context={context} />);
		case "writing":
			return page(context, "Writing", name, <WritingRoom context={context} />);
		case "workbench":
			return page(context, "Workbench", name, <WorkbenchRoom context={context} />);
		case "learning":
			return page(context, "Learning", name, <LearningRoom context={context} />);
		case "about":
			return page(context, "About Noor", name, <AboutPage context={context} />);
		case "now":
			return page(context, "Now", name, <NowRoom context={context} />);
		case "register":
			return page(context, "Accession register", name, <RegisterPage context={context} />);
		case "search": {
			let query = context.query.get("q")?.trim() ?? "";
			return page(
				context,
				query === "" ? "Search" : `“${query}” in the cabinet`,
				name,
				<SearchPage context={context} />,
			);
		}
		default:
			return null;
	}
}

/**
 * Draws one object's page for a two-segment path, or `null` when the drawer holds no object
 * by that slug.
 */
function objectPage(
	context: DemoPersonalContext,
	drawer: string,
	slug: string,
): DemoPersonalPage | null {
	if (!OBJECT_SLUGS[drawer]?.includes(slug)) return null;
	switch (drawer) {
		case "photographs":
			return page(
				context,
				ALBUMS.find((album) => album.slug === slug)!.title,
				drawer,
				<AlbumPage context={context} slug={slug} />,
			);
		case "records": {
			let record = RECORDS.find((entry) => entry.slug === slug)!;
			return page(
				context,
				`${record.title} by ${record.artist}`,
				drawer,
				<RecordPage context={context} slug={slug} />,
			);
		}
		case "games":
			return page(
				context,
				GAMES.find((game) => game.slug === slug)!.title,
				drawer,
				<GamePage context={context} slug={slug} />,
			);
		case "journeys":
			return page(
				context,
				JOURNEYS.find((journey) => journey.slug === slug)!.title,
				drawer,
				<JourneyPage context={context} slug={slug} />,
			);
		case "films":
			return page(
				context,
				FILMS.find((film) => film.slug === slug)!.title,
				drawer,
				<FilmPage context={context} slug={slug} />,
			);
		case "keys":
			return page(
				context,
				KEYS.find((key) => key.slug === slug)!.name,
				drawer,
				<KeyPage context={context} slug={slug} />,
			);
		case "writing":
			return page(
				context,
				PIECES.find((piece) => piece.slug === slug)!.title,
				drawer,
				<PiecePage context={context} slug={slug} />,
			);
		case "workbench":
			return page(
				context,
				PROJECTS.find((project) => project.slug === slug)!.name,
				drawer,
				<ProjectPage context={context} slug={slug} />,
			);
		default:
			return null;
	}
}

/**
 * The cabinet: a scrapbook front wall, nine drawers each with its own layout and filters,
 * a page per object, search across every drawer, and the personal pages.
 */
const CURIO: DemoPersonalSite = {
	name: "Curio",
	kind: "Cabinet of curiosities",
	tagline: "Noor Achterberg's cabinet of things loved, kept and labelled.",
	artDirection: "Gallery-white wall, specimen labels, tape and loud drawer colours",
	description:
		"The invented cabinet of curiosities of a Rotterdam piano tuner: photographs, records, games, travel journals, films, orphan keys, writing, software and what she is learning.",
	theme: { brand: BRAND, neutral: NEUTRAL, tokens: TOKENS },
	render(context) {
		let [first, second, ...rest] = context.segments;
		if (first === undefined)
			return page(context, "Curio", undefined, <HomePage context={context} />);
		if (rest.length > 0) return null;
		if (second === undefined) return roomPage(context, first);
		return objectPage(context, first, second);
	},
	pages() {
		return [
			"",
			...COLLECTIONS.map((entry) => entry.id),
			...Object.entries(OBJECT_SLUGS).flatMap(([drawer, slugs]) =>
				slugs.map((slug) => `${drawer}/${slug}`),
			),
			"about",
			"now",
			"register",
			"search",
		];
	},
	submit(submission) {
		if (submission.path !== "about") return null;
		return `${submission.href("about")}?signed=1#visitors-book`;
	},
	notFound(context) {
		return (
			<CurioShell context={context}>
				<NotFoundPage context={context} />
			</CurioShell>
		);
	},
};

export default CURIO;
