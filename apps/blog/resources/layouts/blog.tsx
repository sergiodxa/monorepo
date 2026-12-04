/**
 * Layout component for public blog pages. Composes the shared document shell, forwarding
 * the page's title, description, canonical and social tags, and draws the silvered body,
 * the site's `h-card`, the main navigation bar and the search dialog before the page c
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { mf } from "@sdxc/microformats/ui";
import { bg, fg, radialGradient } from "@sdxc/u/color";
import { rounded, transition, transitionBehavior } from "@sdxc/u/effects";
import { raw } from "@sdxc/u/general";
import {
	flexWrap,
	grid,
	gridArea,
	gridTemplate,
	hstack,
	items,
	self,
	vstack,
} from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { light, media } from "@sdxc/u/responsive";
import { is, m, maxBs, maxIs, mbe, mi, minBs, p, pbe, pbs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { color } from "@sdxc/u/tokens";
import { font, text, textDecoration, textTransform, tracking } from "@sdxc/u/typography";
import { Dialog } from "@sdxc/ui";
import { landingContainer } from "@sdxc/ui/styles";
import { Frame } from "remix/component";

import type { SocialCard } from "~/app/services/social-card";
import type { RoomSlug } from "~/config/rooms";

import { KINDS, POST_KINDS } from "~/app/models/kinds";
import { SOCIAL_CARD_SIZE, socialCardUrl, socialCardVersion } from "~/app/services/social-card";
import { PROFILE } from "~/config/profile";
import { ROOM_SLUGS, ROOMS } from "~/config/rooms";
import { BlogFooter } from "~/resources/components/blog-footer";
import { NavPill, WIDE_SCREEN } from "~/resources/components/nav-pill";
import { PillLabel } from "~/resources/components/pill-label";
import { searchFrameSrc } from "~/resources/components/search-box";
import { SearchQuickLinks } from "~/resources/components/search-quick-links";
import { SEARCH_EXIT_MS } from "~/resources/components/search-surface";
import { SEARCH_DIALOG_ID, SearchTrigger } from "~/resources/components/search-trigger";
import DocumentLayout from "~/resources/layouts/document";
import { shelvedRooms } from "~/resources/layouts/hallway";
import routes from "~/routes/web";

/**
 * Groups the layout props and related metadata types.
 */
export namespace BlogLayout {
	/**
	 * Describes a meta tag rendered in the document head.
	 */
	export interface MetaTag {
		property?: string;
		name?: string;
		content: string;
	}

	/**
	 * Supplies document metadata and content needed to render the public blog shell.
	 */
	export interface Props {
		title: string;
		description: string;
		/** BCP 47 tag for the page's own language, defaulting to the site's English. */
		locale?: string;
		activePath?: string;
		/**
		 * Marks a page inside `activePath`'s section rather than the section's own page, so
		 * the search dialog keeps offering the section among its quick links.
		 */
		insideSection?: boolean;
		canonical?: string;
		/** The page's ActivityStreams representation, advertised as an `alternate` link. */
		activity?: string;
		meta?: Array<MetaTag>;
		/**
		 * The page's social card. When omitted, the layout builds one from `activePath` (or
		 * the canonical path) and the title and description, so every public URL advertises
		 * a unique large image. Pass an explicit reference when the version must follow more
		 * than the title — a feed's newest entries, a post's publish date.
		 */
		card?: SocialCard.Reference;
		/**
		 * Text the search dialog opens holding, with its results already rendered; the
		 * `/search` page passes its own query so the dialog continues that search.
		 */
		searchQuery?: string;
		/**
		 * Hands the page the layout's full width so landing bands paint edge to edge; each band
		 * centres its own column. Reading pages keep their content to an `85ch` column centred
		 * under the header, which spans the same width on every page.
		 */
		wide?: boolean;
		children: RemixNode;
		/** The request's document assets, which the renderer hands every view. */
		assets: DocumentAssets;
		/**
		 * The room this page stands in: it paints the room's floor behind the whole page and
		 * lights the room's hallway entry. Every other page takes its palette from the room its
		 * section belongs to, or the Foyer's.
		 */
		room?: RoomSlug | "foyer";
	}

	/**
	 * One link in the blog's main navigation bar.
	 */
	export interface NavigationItem {
		href: string;
		label: string;
	}
}

/**
 * The rooms the author's own posts keep furnished, which the hallway always leads to; the
 * rooms outside shelves furnish join them on the pages where those shelves have something.
 */
const FURNISHED_ROOMS: ReadonlyArray<RoomSlug> = ["study", "workshop", "schoolroom", "living-room"];

/**
 * The Foyer, then the hallway's rooms in house order; each kind's listing stays linked from
 * the footer.
 *
 * @param shelved The rooms whose outside shelves have something to show on this request.
 */
function navigationItems(shelved: ReadonlyArray<RoomSlug>): Array<BlogLayout.NavigationItem> {
	return [
		{ href: routes.feed.href(), label: "Foyer" },
		...ROOM_SLUGS.filter((slug) => FURNISHED_ROOMS.includes(slug) || shelved.includes(slug)).map(
			(slug) => ({ href: `/${slug}`, label: ROOMS[slug].name.replace(/^The /, "") }),
		),
	];
}

/**
 * The navigation entry a page sits under: its own path when the hallway lists it, else the room
 * of the kind whose listing or post the path is under, so `/articles` lights up the Study.
 *
 * @param path The page's `activePath`.
 * @param items The hallway this page draws.
 */
function hallwayPathOf(
	path: string | undefined,
	items: Array<BlogLayout.NavigationItem>,
): string | undefined {
	if (path === undefined) return undefined;
	if (items.some((item) => item.href === path)) return path;
	let segment = path.split("/")[1] ?? "";
	let kind = KINDS.find((candidate) => POST_KINDS[candidate].topic === segment);
	if (kind === undefined) return undefined;
	let room = ROOM_SLUGS.find((slug) => ROOMS[slug].kinds.includes(kind));
	return room === undefined ? undefined : `/${room}`;
}

/**
 * The room a page belongs to by the hallway entry it sits under; pages outside every room,
 * such as About or search, belong to the Foyer.
 *
 * @param hallwayPath The hallway entry the page lights up.
 */
function roomOfPath(hallwayPath: string | undefined): RoomSlug | "foyer" {
	return ROOM_SLUGS.find((slug) => hallwayPath === `/${slug}`) ?? "foyer";
}

/**
 * How many of the hallway's first entries prefetch their page from every page: home and
 * the two long-form sections, the destinations a reader leaves a page for most.
 */
const PREFETCHED_SECTIONS = 3;

/**
 * Fixed attachment holds the sheen's light source still while content scrolls,
 * its base color repeats the gradient's outer stop so wide viewports stay seamless,
 * and the wash spans the two neutral steps brand 600 link text clears AA against.
 *
 * @returns A renderer that wraps page content with head metadata, navigation and search.
 */
export function BlogLayout(handle: Handle<BlogLayout.Props>) {
	return () => {
		let {
			activePath,
			activity,
			assets,
			canonical,
			card,
			children,
			description,
			insideSection,
			locale,
			meta = [],
			room,
			searchQuery,
			title,
			wide,
		} = handle.props;
		let navigation = navigationItems(shelvedRooms());
		let hallwayPath =
			room === undefined || room === "foyer" ? hallwayPathOf(activePath, navigation) : `/${room}`;
		let resolvedCard = resolveCard({ activePath, canonical, card, description, locale, title });

		return (
			<DocumentLayout
				assets={assets}
				locale={locale}
				title={title}
				description={description}
				canonical={canonical}
				activity={activity}
				meta={resolvedCard ? withCard(meta, resolvedCard, title) : meta}
				scope={`room room-${room ?? roomOfPath(hallwayPath)}`}
				bodyMix={[
					m(0),
					minBs("100vh"),
					font("serif"),
					fg("neutral.emphasis"),
					bg({
						color: "neutral.bg-tint-hover",
						image: radialGradient(
							"circle at 10% 10%",
							{ color: color("neutral.tint"), position: "0" },
							{ color: color("neutral.tint"), position: "20%" },
							{ color: color("neutral.bg-tint-hover"), position: "100%" },
						),
						repeat: "no-repeat",
						size: "150vmax 150vmax",
						attachment: "fixed",
					}),
				]}
			>
				<div
					data-room-floor={room ? "" : undefined}
					mix={[
						is("100%"),
						pbs(8),
						pbe(12),
						room ? [minBs("100vh"), raw({ background: "var(--room-floor)" })] : [],
					]}
				>
					<header
						mix={[
							landingContainer(),
							mbe(8),
							grid(),
							gridTemplate({
								columns: "minmax(0, 1fr) auto",
								areas: '"name search" "nav nav"',
							}),
							items("center"),
							raw({ columnGap: "0.5rem", rowGap: "0.75rem" }),
							media(WIDE_SCREEN, gridTemplate({ areas: '"name name" "nav search"' })),
						]}
					>
						<p
							mix={[
								gridArea("name"),
								mf("h-card"),
								m(0),
								text("xs"),
								textTransform("uppercase"),
								tracking("widest"),
								fg("neutral.muted"),
							]}
						>
							<a
								href={PROFILE.canonical.origin}
								mix={[mf("p-name", "u-url", "u-uid"), fg("neutral.muted"), textDecoration("none")]}
							>
								{PROFILE.name}
							</a>
							<data mix={[mf("u-photo")]} value={PROFILE.github.avatar} />
							<data mix={[mf("p-note")]} value={PROFILE.summary} />
						</p>
						<nav aria-label="Main" mix={[gridArea("nav"), hstack({ gap: 2 }), flexWrap("wrap")]}>
							{navigation.map((item, index) => {
								let isActive = hallwayPath === item.href;

								return (
									<NavPill
										key={item.href}
										href={item.href}
										active={isActive}
										prefetch={!isActive && index < PREFETCHED_SECTIONS ? "render" : "none"}
									>
										<PillLabel>{item.label}</PillLabel>
									</NavPill>
								);
							})}
						</nav>
						<SearchTrigger mix={[gridArea("search"), media(WIDE_SCREEN, self("start"))]} />
						<Dialog
							id={SEARCH_DIALOG_ID}
							aria-label="Search"
							closedby="any"
							mix={[
								p(0),
								bg("transparent"),
								rounded("none"),
								overflow("visible"),
								raw({ boxShadow: "none" }),
								transitionBehavior("allow-discrete"),
								transition("display, overlay", { duration: SEARCH_EXIT_MS }),
								light(when("&::backdrop", bg("rgb(0 0 0 / 0.12)"))),
								is("min(40rem, 100% - 2rem)"),
								maxIs("none"),
								maxBs("calc(100dvh - min(12vh, 6rem) - 1rem)"),
								raw({ marginBlock: "min(12vh, 6rem) auto" }),
							]}
						>
							<div mix={[vstack({ gap: 2 }), minBs(0)]}>
								<Frame
									name="search"
									src={searchFrameSrc(routes.searchFrame.href(), searchQuery ?? "")}
								/>
								<SearchQuickLinks currentPath={insideSection ? undefined : activePath} />
							</div>
						</Dialog>
					</header>
					{wide ? (
						children
					) : (
						<div mix={[landingContainer()]}>
							<div mix={[maxIs("85ch"), mi("auto")]}>{children}</div>
						</div>
					)}
					<div mix={[landingContainer()]}>
						<BlogFooter />
					</div>
				</div>
			</DocumentLayout>
		);
	};
}

/**
 * The card a page advertises: the explicit one when the view passed it, otherwise one keyed
 * on `activePath` or the canonical path and versioned from the title and description so a
 * copy change fetches a fresh image.
 */
function resolveCard(input: {
	activePath?: string;
	canonical?: string;
	card?: SocialCard.Reference;
	description: string;
	locale?: string;
	title: string;
}): SocialCard.Reference | undefined {
	if (input.card) return input.card;
	let path =
		input.activePath ??
		(input.canonical ? new URL(input.canonical, PROFILE.canonical.origin).pathname : undefined);
	if (!path) return undefined;
	return {
		path,
		version: socialCardVersion(input.title, input.description, input.locale),
	};
}

/**
 * The page's meta tags with its social card advertised: the image, its alt text and size,
 * and a large-image Twitter card in place of whatever card type the page set.
 */
function withCard(
	meta: Array<BlogLayout.MetaTag>,
	card: SocialCard.Reference,
	title: string,
): Array<BlogLayout.MetaTag> {
	let image = socialCardUrl(card);
	return [
		...meta.filter((tag) => (tag.property ?? tag.name) !== "twitter:card"),
		{ property: "og:image", content: image },
		{ property: "og:image:alt", content: title },
		{ property: "og:image:width", content: String(SOCIAL_CARD_SIZE.width) },
		{ property: "og:image:height", content: String(SOCIAL_CARD_SIZE.height) },
		{ name: "twitter:card", content: "summary_large_image" },
		{ name: "twitter:image", content: image },
	];
}
