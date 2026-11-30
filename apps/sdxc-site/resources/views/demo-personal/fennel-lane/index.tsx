/**
 * No. 9 Fennel Lane, the invented home of Odile Brannock, drawn as a house: a cutaway on the
 * front page and seven rooms that each keep their things in their own way. This module is the
 * site's record and its router, turning a path into a room, a thing in a room, or the 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { raw } from "@sdxc/u/general";

import type {
	DemoPersonalContext,
	DemoPersonalPage,
	DemoPersonalSite,
} from "~/resources/views/demo-personal";
import type { RoomSlug } from "~/resources/views/demo-personal/fennel-lane/content";
import type { ExtraPage } from "~/resources/views/demo-personal/fennel-lane/frame";

import { AtticPage, BoxPage } from "~/resources/views/demo-personal/fennel-lane/attic";
import { room, ROOMS } from "~/resources/views/demo-personal/fennel-lane/content";
import {
	annotation,
	HouseFrame,
	measure,
	roomVars,
	THEME,
} from "~/resources/views/demo-personal/fennel-lane/frame";
import { AlbumPage, GalleryPage } from "~/resources/views/demo-personal/fennel-lane/gallery";
import { GardenPage, NotePage } from "~/resources/views/demo-personal/fennel-lane/garden";
import { HomePage } from "~/resources/views/demo-personal/fennel-lane/home";
import { KitchenPage, RecipePage } from "~/resources/views/demo-personal/fennel-lane/kitchen";
import { ChangesPage, SearchPage } from "~/resources/views/demo-personal/fennel-lane/logbook";
import { inlineLink, SearchBox } from "~/resources/views/demo-personal/fennel-lane/parts";
import {
	GuestbookPage,
	DoorNotePage,
	PorchPage,
	signGuestbook,
} from "~/resources/views/demo-personal/fennel-lane/porch";
import { EssayPage, StudyPage } from "~/resources/views/demo-personal/fennel-lane/study";
import {
	ALBUMS,
	BOXES,
	PROJECTS,
	RECIPES,
} from "~/resources/views/demo-personal/fennel-lane/things";
import { ProjectPage, WorkshopPage } from "~/resources/views/demo-personal/fennel-lane/workshop";
import { ESSAYS, NOTES } from "~/resources/views/demo-personal/fennel-lane/writing";

/** The site's name, which every document title carries. */
const NAME = "No. 9 Fennel Lane";

/** What a route draws: the page's title, the header entry it lights, and its body. */
interface Drawn {
	title: string;
	current?: RoomSlug | ExtraPage;
	body: RemixNode;
}

/**
 * Finds the page inside one room a second path segment names.
 *
 * @returns The drawn page, or `null` when the room has nothing by that name.
 */
function roomDetail(slug: RoomSlug, item: string, href: DemoPersonalContext["href"]): Drawn | null {
	if (slug === "study") {
		let essay = ESSAYS.find((entry) => entry.slug === item);
		return essay === undefined
			? null
			: { title: essay.title, body: <EssayPage essay={essay} href={href} /> };
	}
	if (slug === "workshop") {
		let project = PROJECTS.find((entry) => entry.slug === item);
		return project === undefined
			? null
			: { title: project.name, body: <ProjectPage project={project} href={href} /> };
	}
	if (slug === "garden") {
		let note = NOTES.find((entry) => entry.slug === item);
		return note === undefined
			? null
			: { title: note.title, body: <NotePage note={note} href={href} /> };
	}
	if (slug === "kitchen") {
		let recipe = RECIPES.find((entry) => entry.slug === item);
		return recipe === undefined
			? null
			: { title: recipe.title, body: <RecipePage recipe={recipe} href={href} /> };
	}
	if (slug === "gallery") {
		let album = ALBUMS.find((entry) => entry.slug === item);
		return album === undefined
			? null
			: { title: album.title, body: <AlbumPage album={album} href={href} /> };
	}
	if (slug === "attic") {
		let box = BOXES.find((entry) => entry.slug === item);
		return box === undefined ? null : { title: box.label, body: <BoxPage box={box} href={href} /> };
	}
	return null;
}

/**
 * Draws a room's own index page, with the filters its query asks for.
 *
 * @returns The drawn page.
 */
function roomIndex(slug: RoomSlug, context: DemoPersonalContext): Drawn {
	let { href, query } = context;
	let pages: Record<RoomSlug, () => RemixNode> = {
		porch: () => <PorchPage href={href} />,
		study: () => <StudyPage href={href} query={query} />,
		workshop: () => <WorkshopPage href={href} query={query} />,
		garden: () => <GardenPage href={href} query={query} />,
		kitchen: () => <KitchenPage href={href} query={query} />,
		gallery: () => <GalleryPage href={href} />,
		attic: () => <AtticPage href={href} />,
	};
	return { title: room(slug).name, body: pages[slug]() };
}

/**
 * Turns a path into what it draws: the home, the logbook, search, a room, or a thing inside
 * a room. The porch's two inner pages are the only third-level rooms.
 *
 * @returns The drawn page, or `null` for a path the house has no page at.
 */
function route(context: DemoPersonalContext): Drawn | null {
	let { href, query, segments } = context;
	let [first, second, ...rest] = segments;
	if (first === undefined) return { title: NAME, body: <HomePage href={href} /> };
	if (rest.length > 0) return null;
	if (first === "changes" && second === undefined) {
		return {
			title: "The logbook",
			current: "changes",
			body: <ChangesPage href={href} query={query} />,
		};
	}
	if (first === "search" && second === undefined) {
		let asked = query.get("q")?.trim();
		return {
			title: asked ? `Search for “${asked}”` : "Search the house",
			current: "search",
			body: <SearchPage href={href} query={query} />,
		};
	}
	let slug = ROOMS.find((entry) => entry.slug === first)?.slug;
	if (slug === undefined) return null;
	let drawn = roomPage(slug, second, context);
	if (drawn === null) return null;
	return {
		...drawn,
		current: slug,
		body: <div mix={[roomVars(room(slug).hue)]}>{drawn.body}</div>,
	};
}

/**
 * Draws the page one room answers for an optional item: its index, the porch's note and
 * guestbook, or a thing on its shelves.
 *
 * @returns The drawn page, or `null` when the room has no such thing.
 */
function roomPage(
	slug: RoomSlug,
	item: string | undefined,
	context: DemoPersonalContext,
): Drawn | null {
	if (item === undefined) return roomIndex(slug, context);
	if (slug === "porch" && item === "now")
		return { title: "The note on the door", body: <DoorNotePage href={context.href} /> };
	if (slug === "porch" && item === "guestbook") {
		return {
			title: "The guestbook",
			body: <GuestbookPage href={context.href} query={context.query} />,
		};
	}
	return roomDetail(slug, item, context.href);
}

/** The page for a path the house has no room at: a sign on a locked door, and the ways back in. */
function NotFound(handle: Handle<{ href: DemoPersonalContext["href"] }>) {
	return () => {
		let { href } = handle.props;
		return (
			<div
				mix={[
					measure(),
					raw({
						paddingBlock: "clamp(3rem, 8vw, 6rem)",
						display: "grid",
						gap: "1.25rem",
						maxInlineSize: "46rem",
					}),
				]}
			>
				<p mix={[annotation(), raw({ margin: 0, color: "var(--ui-brand-fg)" })]}>Not on the plan</p>
				<h1 mix={[raw({ margin: 0, fontSize: "clamp(2.4rem, 6vw, 3.75rem)", lineHeight: 1.05 })]}>
					This door opens onto a wall.
				</h1>
				<p
					mix={[
						raw({
							margin: 0,
							fontFamily: "var(--fl-serif)",
							fontSize: "1.2rem",
							lineHeight: 1.55,
							color: "var(--ui-neutral-fg)",
						}),
					]}
				>
					There is no room here. It may have been carried up to the{" "}
					<a href={href("attic")} mix={[inlineLink()]}>
						attic
					</a>
					, or it was never built. Try one of these, or search for it.
				</p>
				<ul
					mix={[
						raw({
							margin: 0,
							padding: 0,
							listStyle: "none",
							display: "flex",
							flexWrap: "wrap",
							gap: "0.5rem 1.25rem",
							fontFamily: "var(--fl-serif)",
							fontSize: "1.1rem",
						}),
					]}
				>
					<li>
						<a href={href()} mix={[inlineLink()]}>
							The front of the house
						</a>
					</li>
					{ROOMS.map((entry) => (
						<li>
							<a href={href(entry.slug)} mix={[inlineLink()]}>
								{entry.name}
							</a>
						</li>
					))}
				</ul>
				<SearchBox action={href("search")} id="fennel-lane-search-404" />
			</div>
		);
	};
}

/** The house: seven rooms, a logbook by the gate, and a search through all of it. */
const FENNEL_LANE: DemoPersonalSite = {
	name: NAME,
	kind: "Digital house",
	tagline: "Odile Brannock's home, one room for each thing she makes.",
	artDirection: "An architect's cutaway in lime plaster, terracotta and a bookish serif",
	description:
		"The invented home of a writer, weekend programmer and baker, drawn as a house whose rooms each keep essays, software, notes, recipes, photographs or archives their own way.",
	theme: THEME,
	render(context): DemoPersonalPage | null {
		let drawn = route(context);
		if (drawn === null) return null;
		return {
			title: drawn.title,
			body: (
				<HouseFrame href={context.href} current={drawn.current}>
					{drawn.body}
				</HouseFrame>
			),
		};
	},
	pages() {
		return [
			"",
			"changes",
			"search",
			...ROOMS.map((entry) => entry.slug),
			"porch/now",
			"porch/guestbook",
			...ESSAYS.map((essay) => `study/${essay.slug}`),
			...PROJECTS.map((project) => `workshop/${project.slug}`),
			...NOTES.map((note) => `garden/${note.slug}`),
			...RECIPES.map((recipe) => `kitchen/${recipe.slug}`),
			...ALBUMS.map((album) => `gallery/${album.slug}`),
			...BOXES.map((box) => `attic/${box.slug}`),
		];
	},
	notFound(context) {
		return (
			<HouseFrame href={context.href}>
				<NotFound href={context.href} />
			</HouseFrame>
		);
	},
	submit(submission) {
		if (submission.path !== "porch/guestbook") return null;
		return signGuestbook(submission.form, submission.href);
	},
};

export default FENNEL_LANE;
