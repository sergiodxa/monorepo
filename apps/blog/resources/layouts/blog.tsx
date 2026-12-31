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
	container,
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
import { is, m, maxBs, maxIs, mbe, mi, minBs, p, pbe, pbs, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { color } from "@sdxc/u/tokens";
import { font, text, textDecoration, textTransform, tracking } from "@sdxc/u/typography";
import { Dialog } from "@sdxc/ui";
import { landingContainer } from "@sdxc/ui/styles";
import { Frame } from "remix/component";

import type { SocialCard } from "~/app/services/social-card";
import type { DocumentLayout as DocumentShell } from "~/resources/layouts/document";

import { KINDS, POST_KINDS } from "~/app/models/kinds";
import { PAGE_LOCALES } from "~/app/services/page-locale";
import { SOCIAL_CARD_SIZE, socialCardUrl, socialCardVersion } from "~/app/services/social-card";
import { PROFILE } from "~/config/profile";
import { BlogFooter } from "~/resources/components/blog-footer";
import { NavPill, WIDE_SCREEN } from "~/resources/components/nav-pill";
import { PillLabel } from "~/resources/components/pill-label";
import { searchFrameSrc } from "~/resources/components/search-box";
import { SearchQuickLinks } from "~/resources/components/search-quick-links";
import { SEARCH_EXIT_MS } from "~/resources/components/search-surface";
import { SEARCH_DIALOG_ID, SearchTrigger } from "~/resources/components/search-trigger";
import DocumentLayout from "~/resources/layouts/document";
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
		/**
		 * Marks a page written in every language at `activePath?lang=`: its canonical URL then
		 * names the language shown, and each translation is advertised as an `alternate`.
		 */
		translated?: boolean;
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
		 * Drops the reading measure so landing bands paint edge to edge; each band still
		 * centres its own column. Reading pages stay on the tighter reading column.
		 */
		wide?: boolean;
		children: RemixNode;
		/** The request's document assets, which the renderer hands every view. */
		assets: DocumentAssets;
	}

	/**
	 * One link in the blog's main navigation bar.
	 */
	export interface NavigationItem {
		href: string;
		label: string;
	}
}

/** Width of a reading page's column: `85ch`, or the room its navigation takes on one line. */
const READING_COLUMN = "max(85ch, 52rem)";

/** Home, then every kind's topic page in registry order, so a new kind joins the bar. */
const NAVIGATION_ITEMS: Array<BlogLayout.NavigationItem> = [
	{ href: routes.feed.href(), label: "Home" },
	...KINDS.map((kind) => ({ href: `/${POST_KINDS[kind].topic}`, label: POST_KINDS[kind].plural })),
];

/**
 * How many of the first {@link NAVIGATION_ITEMS} prefetch their page from every page: home and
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
			searchQuery,
			title,
			translated,
			wide,
		} = handle.props;
		let languages = translated && activePath ? translations(activePath, locale) : undefined;
		let pageUrl = languages?.canonical ?? canonical;
		let resolvedCard = resolveCard({ activePath, canonical, card, description, locale, title });
		let tags = pageTags(meta, { description, locale, title, translated, url: pageUrl });

		return (
			<DocumentLayout
				assets={assets}
				locale={locale}
				title={title}
				description={description}
				canonical={pageUrl}
				alternates={languages?.alternates}
				activity={activity}
				meta={resolvedCard ? withCard(tags, resolvedCard, title) : tags}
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
					mix={[wide ? is("100%") : [maxIs(READING_COLUMN), mi("auto"), pi(4)], pbs(8), pbe(12)]}
				>
					<ChromeColumn wide={wide}>
						<header
							mix={[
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
									mix={[
										mf("p-name", "u-url", "u-uid"),
										fg("neutral.muted"),
										textDecoration("none"),
									]}
								>
									{PROFILE.name}
								</a>
								<data mix={[mf("u-photo")]} value={PROFILE.github.avatar} />
								<data mix={[mf("p-note")]} value={PROFILE.summary} />
							</p>
							<nav aria-label="Main" mix={[gridArea("nav"), hstack({ gap: 2 }), flexWrap("wrap")]}>
								{NAVIGATION_ITEMS.map((item, index) => {
									let isActive = activePath === item.href;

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
					</ChromeColumn>
					{children}
					<ChromeColumn wide={wide}>
						<BlogFooter />
					</ChromeColumn>
				</div>
			</DocumentLayout>
		);
	};
}

/**
 * The column the header and the footer sit in. On a wide page it is a landing band's column,
 * whose gutters grow with the band, so it is measured against its own container and both share
 * their edges with the bands between them.
 */
function ChromeColumn(handle: Handle<{ wide?: boolean; children: RemixNode }>) {
	return () => {
		let { children, wide } = handle.props;
		if (!wide) return children;
		return (
			<div mix={[container("chrome")]}>
				<div mix={[landingContainer()]}>{children}</div>
			</div>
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
 * A translated page's canonical URL in the language shown, English at the bare path, and the
 * `alternate` of every language with English as the default for readers matching none.
 */
function translations(
	path: string,
	locale = "en",
): { canonical: string; alternates: Array<DocumentShell.Alternate> } {
	let at = (query: string) => new URL(`${path}${query}`, PROFILE.canonical.origin).href;
	return {
		canonical: at(locale === "en" ? "" : `?lang=${locale}`),
		alternates: [
			...PAGE_LOCALES.map((language) => ({
				hreflang: language.split("-")[0] ?? language,
				href: at(`?lang=${language}`),
			})),
			{ hreflang: "x-default", href: at("") },
		],
	};
}

/**
 * The page's own tags after the title and description every share preview reads, as Open
 * Graph and Twitter text; a tag the page sets itself, as a post does for `og:type`, wins.
 */
function pageTags(
	meta: Array<BlogLayout.MetaTag>,
	page: { description: string; locale?: string; title: string; translated?: boolean; url?: string },
): Array<BlogLayout.MetaTag> {
	let defaults: Array<BlogLayout.MetaTag> = [
		{ property: "og:type", content: "website" },
		{ property: "og:site_name", content: PROFILE.name },
		{ property: "og:locale", content: ogLocale(page.locale) },
		...(page.translated
			? PAGE_LOCALES.filter((language) => language !== (page.locale ?? "en")).map((language) => ({
					property: "og:locale:alternate",
					content: ogLocale(language),
				}))
			: []),
		{ property: "og:title", content: page.title },
		{ property: "og:description", content: page.description },
		...(page.url ? [{ property: "og:url", content: page.url }] : []),
		{ name: "twitter:title", content: page.title },
		{ name: "twitter:description", content: page.description },
	];
	let own = new Set(meta.map((tag) => tag.property ?? tag.name));
	return [...defaults.filter((tag) => !own.has(tag.property ?? tag.name)), ...meta];
}

/** The Open Graph spelling of a BCP 47 tag: `es-AR` as `es_AR`, bare English as `en_US`. */
function ogLocale(locale = "en"): string {
	return locale === "en" ? "en_US" : locale.replace("-", "_");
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
		{ name: "twitter:image:alt", content: title },
	];
}
