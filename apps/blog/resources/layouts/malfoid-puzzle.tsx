/**
 * The shell of Malfoid Puzzle's pages on sergiodxa.com: the document in the game's own scope,
 * light or dark with the visitor's system, with its icons, canonical URL, both languages
 * advertised and a social card, under a header and footer of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { SchemaOrg } from "@sdxc/seo";
import type { Handle, RemixNode } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { grow, vstack } from "@sdxc/u/layout";
import { m, minBs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { font } from "@sdxc/u/typography";

import type { PuzzleListing } from "~/config/malfoid-puzzle";
import type { PuzzleCopy } from "~/resources/content/malfoid/puzzle";
import type { DocumentLayout as DocumentShell } from "~/resources/layouts/document";
import type { FooterColumn } from "~/resources/views/app-pages/footer";

import { seo } from "~/app/initializers/seo";
import { PUZZLE_APP_STORE, PUZZLE_THEME_COLORS } from "~/config/malfoid-puzzle";
import { PROFILE } from "~/config/profile";
import DocumentLayout from "~/resources/layouts/document";
import { AppFooter } from "~/resources/views/app-pages/footer";
import { inLocale } from "~/resources/views/malfoid/parts";
import {
	PUZZLE_ASSETS,
	PuzzleHeader,
	PuzzleWordmark,
	puzzleHref,
} from "~/resources/views/malfoid/puzzle/parts";
import routes from "~/routes/web";

/** Types used by the game's page shell. */
export namespace MalfoidPuzzleLayout {
	export interface Props {
		title: string;
		description: string;
		/** The page's path, which its canonical URL, `og:url` and hreflang alternates are built from. */
		path: string;
		/** The page's words, which also set its language. */
		copy: PuzzleCopy;
		/** The request's document assets, which the renderer hands every view. */
		assets: DocumentAssets;
		children: RemixNode;
	}
}

/** The pages with a social card of their own, each naming the page in the reader's language. */
type PuzzleCard = "landing" | "support" | "privacy";

/** Each card's file name in `branding/`, before the language suffix and `.jpg`. */
const CARD_FILES: Record<PuzzleCard, string> = {
	landing: "social-card",
	support: "social-card-support",
	privacy: "social-card-privacy",
};

/** The card a page shares with: its own for support and privacy, the landing's for any other. */
function cardOf(path: string): PuzzleCard {
	if (path === routes.malfoidPuzzle.support.index.href()) return "support";
	if (path === routes.malfoidPuzzle.privacy.href()) return "privacy";
	return "landing";
}

/**
 * The tags that describe a page off the site: Open Graph and Twitter with the page's own card
 * in its language, and the Safari smart banner, which appears only once the listing
 * is live so it never offers an app that cannot be downloaded yet.
 *
 * @param title The page's title.
 * @param description The page's description.
 * @param url The page's canonical URL.
 * @param copy The page's words, for the card's alt text and the page's locale.
 * @param listing The App Store listing, the configured one by default.
 * @returns The meta tags, in the order the document writes them.
 */
export function puzzleMeta(
	title: string,
	description: string,
	url: string,
	copy: PuzzleCopy,
	listing: PuzzleListing = PUZZLE_APP_STORE,
): Array<DocumentShell.MetaTag> {
	let page = cardOf(new URL(url).pathname);
	let file = copy.locale === "en" ? CARD_FILES[page] : `${CARD_FILES[page]}.${copy.locale}`;
	let image = new URL(`${PUZZLE_ASSETS}/branding/${file}.jpg`, PROFILE.canonical.origin).href;
	let alt = {
		landing: copy.meta.socialCardAlt,
		support: copy.meta.supportCardAlt,
		privacy: copy.meta.privacyCardAlt,
	}[page];
	let tags: Array<DocumentShell.MetaTag> = [
		{ property: "og:type", content: "website" },
		{ property: "og:site_name", content: "Malfoid Puzzle" },
		{ property: "og:locale", content: copy.locale === "en" ? "en_US" : "es_AR" },
		{
			property: "og:locale:alternate",
			content: copy.locale === "en" ? "es_AR" : "en_US",
		},
		{ property: "og:title", content: title },
		{ property: "og:description", content: description },
		{ property: "og:url", content: url },
		{ property: "og:image", content: image },
		{ property: "og:image:alt", content: alt },
		{ property: "og:image:width", content: "1200" },
		{ property: "og:image:height", content: "630" },
		{ name: "twitter:card", content: "summary_large_image" },
		{ name: "twitter:title", content: title },
		{ name: "twitter:description", content: description },
		{ name: "twitter:image", content: image },
		{ name: "twitter:image:alt", content: alt },
	];
	if (listing.live) tags.push({ name: "apple-itunes-app", content: `app-id=${listing.id}` });
	return tags;
}

/**
 * Malfoid Puzzle as schema.org structured data for its landing once the listing is live, so a
 * search engine reads the page as a free iPhone game only when there is a game to download.
 */
function puzzleApplication(
	description: string,
	url: string,
	listing: PuzzleListing = PUZZLE_APP_STORE,
): SchemaOrg.SoftwareApplication | undefined {
	if (!listing.live) return undefined;
	return seo.schema.softwareApplication({
		name: "Malfoid Puzzle",
		applicationCategory: "GameApplication",
		operatingSystem: "iOS",
		description,
		url,
		offers: { price: "0", priceCurrency: "USD" },
	});
}

/** The icons every page names: the game's tile-grid icon. */
const ICONS: Array<DocumentShell.IconLink> = [
	{ rel: "icon", href: `${PUZZLE_ASSETS}/branding/favicon.png`, type: "image/png", sizes: "64x64" },
	{
		rel: "apple-touch-icon",
		href: `${PUZZLE_ASSETS}/branding/apple-touch-icon.png`,
		sizes: "180x180",
	},
];

/**
 * The footer's columns in the page's language: the game's own pages, the author's other apps
 * and where to find him.
 */
function footerColumns(copy: PuzzleCopy): Array<FooterColumn> {
	return [
		{
			title: "Malfoid Puzzle",
			links: [
				{ href: `${puzzleHref(copy.locale)}#download`, label: copy.chrome.download },
				{
					href: inLocale(routes.malfoidPuzzle.support.index.href(), copy.locale),
					label: copy.chrome.support,
				},
				{
					href: inLocale(routes.malfoidPuzzle.privacy.href(), copy.locale),
					label: copy.chrome.privacy,
				},
			],
		},
		{
			title: copy.chrome.moreFrom,
			links: [
				{ href: routes.feed.href(), label: copy.chrome.blog },
				{ href: routes.apps.href(), label: "Apps" },
				{ href: routes.wakaba.landing.href(), label: "Wakaba" },
				{ href: routes.encore.landing.href(), label: "Encore" },
			],
		},
		{
			title: copy.chrome.elsewhere,
			links: [
				{ href: PROFILE.github.profile, label: "GitHub" },
				{ href: PROFILE.x.profile, label: "X" },
				{ href: PROFILE.youtube.profile, label: "YouTube" },
			],
		},
	];
}

/**
 * The page in the game's scope: soft black fading up into emerald behind the header, the
 * header and footer around the page's `main`. English is canonical at the bare path and
 * Spanish at `?lang=es-AR`; the bare path also answers Spanish browsers, as `x-default`.
 *
 * @param handle Runtime handle carrying the page's metadata, assets and content.
 * @returns The render function producing the whole document.
 */
export function MalfoidPuzzleLayout(handle: Handle<MalfoidPuzzleLayout.Props>) {
	return () => {
		let { assets, children, copy, description, path, title } = handle.props;
		let origin = PROFILE.canonical.origin;
		let canonical = new URL(copy.locale === "en" ? path : `${path}?lang=${copy.locale}`, origin)
			.href;
		let alternates = [
			{ hreflang: "en", href: new URL(`${path}?lang=en`, origin).href },
			{ hreflang: "es", href: new URL(`${path}?lang=es-AR`, origin).href },
			{ hreflang: "x-default", href: new URL(path, origin).href },
		];

		return (
			<DocumentLayout
				assets={assets}
				scope="malfoid-puzzle"
				locale={copy.locale}
				title={title}
				description={description}
				canonical={canonical}
				icons={ICONS}
				alternates={alternates}
				themeColors={PUZZLE_THEME_COLORS}
				meta={puzzleMeta(title, description, canonical, copy)}
				schema={
					path === routes.malfoidPuzzle.landing.href()
						? puzzleApplication(description, canonical)
						: undefined
				}
				bodyMix={[
					m(0),
					minBs("100dvh"),
					vstack({ gap: 0, align: "stretch" }),
					font("sans"),
					bg(),
					fg("neutral.emphasis"),
					raw({
						overflowX: "clip",
						backgroundImage: "var(--puzzle-glow)",
						backgroundRepeat: "no-repeat",
						backgroundSize: "100% 48rem",
					}),
					when("& [id]", raw({ scrollMarginBlockStart: "1.5rem" })),
				]}
			>
				<PuzzleHeader copy={copy} />
				<div mix={[grow(1), vstack({ gap: 0, align: "stretch" })]}>{children}</div>
				<AppFooter
					brand={<PuzzleWordmark copy={copy} />}
					tagline={copy.chrome.tagline}
					columns={footerColumns(copy)}
					madeBy={copy.chrome.madeBy}
				/>
			</DocumentLayout>
		);
	};
}
