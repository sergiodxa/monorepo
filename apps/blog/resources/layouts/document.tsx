/**
 * Root HTML document shell for the blog app: the html/head/body frame with charset,
 * viewport, title, SEO tags, every stylesheet the app ships and the client entry
 * that hydrates its islands.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { SchemaOrg } from "@sdxc/seo";
import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { Seo } from "@sdxc/seo";
import { bg, colorScheme } from "@sdxc/u/color";
import { overflow } from "@sdxc/u/overflow";
import { when } from "@sdxc/u/state";
import { ImportMap } from "remix/component/server";

import { PROFILE } from "~/config/profile";
import routes from "~/routes/web";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";
import "@sdxc/highlight/styles.css";
import "~/resources/css/highlight.css";
import "~/resources/css/encore.css";
import "~/resources/css/wakaba.css";
import "~/resources/css/malfoid.css";
import "~/resources/css/malfoid-puzzle.css";
import "~/resources/css/stories.css";
import "~/resources/css/stories-downloads.css";
import "~/resources/css/story-comments.css";

/**
 * The profiles `rel="me"` claims as the site owner's, which is how an IndieWeb reader
 * (or a profile page linking back) verifies the identity across sites.
 */
const REL_ME = [PROFILE.github.profile, PROFILE.x.profile, PROFILE.youtube.profile];

/**
 * Cloudflare Web Analytics' site settings for the beacon. The token is public by design: it
 * names the site whose page views the cookieless beacon counts, and grants no access.
 */
const WEB_ANALYTICS_BEACON = JSON.stringify({ token: "5ef19f0dee5344c796e17792dd7481e7" });

/**
 * The blog's `theme-color` pair, tracking `--ui-color-neutral-50`/`-950` by hand, since
 * `content` takes a bare color.
 */
const BLOG_THEME_COLORS: DocumentLayout.ThemeColors = {
	light: "oklch(0.98 0.004 250)",
	dark: "oklch(0.16 0.006 250)",
};

/**
 * The site owner's avatar, cropped to the head, as every page's icon unless the page
 * brings its own; `/favicon.ico` sits beside them for clients that only request that path.
 */
const AVATAR_ICONS: Array<DocumentLayout.IconLink> = [
	{ rel: "icon", href: "/favicon.png", type: "image/png", sizes: "32x32" },
	{ rel: "apple-touch-icon", href: "/apple-touch-icon.png", sizes: "180x180" },
];

/**
 * The key a meta tag is reconciled by: its property or name, plus its value for an Open Graph
 * array such as `og:locale:alternate`, whose every entry repeats the same property.
 */
function metaIdentity(tag: DocumentLayout.MetaTag): string {
	let identity = tag.property ?? tag.name ?? tag.content;
	return tag.property?.endsWith(":alternate") ? `${identity}:${tag.content}` : identity;
}

export namespace DocumentLayout {
	/**
	 * A tag rendered in `<head>` beyond the document's own fixed set. Either
	 * `property` (which Open Graph and Twitter both use here) or `name` identifies
	 * it, and `content` carries the value.
	 */
	export interface MetaTag {
		property?: string;
		name?: string;
		content: string;
	}

	/** A `<link>` naming the page's icon, such as an SVG favicon or an Apple touch icon. */
	export interface IconLink {
		rel: "icon" | "apple-touch-icon";
		href: string;
		type?: string;
		sizes?: string;
	}

	/** The same page in another language, which search engines list in its place there. */
	export interface Alternate {
		/** A BCP 47 tag, or `x-default` for the page readers without a match get. */
		hreflang: string;
		href: string;
	}

	/** An RSS feed a reader's feed reader finds from the page's address. */
	export interface Feed {
		title: string;
		href: string;
	}

	/** The colours the browser paints its chrome with, one per colour scheme. */
	export interface ThemeColors {
		light: string;
		dark: string;
	}

	export interface Props {
		children: RemixNode;
		/** The request's `ctx.assets`: the stylesheets, import map and client entry it links. */
		assets: DocumentAssets;
		title: string;
		/** The document's language, set as `<html lang>`. Defaults to `"en"`. */
		locale?: string;
		/** Meta description, supplied by the pages that crawlers index. */
		description?: string;
		/** The page's canonical absolute URL, when it differs from the request URL. */
		canonical?: string;
		/**
		 * Where the page's ActivityStreams representation lives, advertised as an
		 * `alternate`, which Mastodon follows when someone pastes the page URL into search.
		 */
		activity?: string;
		/**
		 * Open Graph and Twitter card tags. The page's view model builds them: it
		 * owns the URL and title strings they carry, and knows which set the page
		 * type needs.
		 */
		meta?: Array<MetaTag>;
		/**
		 * Styling for `<body>` itself, where the two shells diverge: a serif face
		 * over the silver sheen, or a sans face on a flat tint. Landing it on
		 * `<body>` keeps the gradient covering the viewport for short pages.
		 */
		bodyMix?: TagProps<"body">["mix"];
		/**
		 * A class beside `system` on `<html>` that re-themes the whole page from a stylesheet
		 * keyed on it, as `wakaba` does for the Wakaba pages: their palette replaces the blog's
		 * on the root, so every semantic token derives from it.
		 */
		scope?: string;
		/** The page's icons, replacing the site owner's avatar. */
		icons?: Array<IconLink>;
		/** The page's translations, advertised as `alternate` links with their language. */
		alternates?: Array<Alternate>;
		/** Feeds that follow what the page shows, advertised as RSS `alternate` links. */
		feeds?: Array<Feed>;
		/** The chrome colours, for a page whose ground is not the blog's. */
		themeColors?: ThemeColors;
		/** What the page is about as schema.org structured data, written as JSON-LD in `<head>`. */
		schema?: SchemaOrg.Node | Array<SchemaOrg.Node>;
		/**
		 * Same-origin scripts that run in `<head>` before the page paints, for state the first
		 * frame must already show; each blocks rendering, so a page lists only what it needs.
		 */
		blockingScripts?: Array<string>;
	}
}

/**
 * `class="system"` gates the theme layer's dark blocks and `color-scheme` reaches
 * the chrome the browser paints itself, in the page's `theme-color` pair.
 */
export default function DocumentLayout(handle: Handle<DocumentLayout.Props>) {
	return () => {
		let {
			activity,
			alternates = [],
			assets,
			blockingScripts = [],
			bodyMix,
			canonical,
			children,
			description,
			feeds = [],
			icons = AVATAR_ICONS,
			locale = "en",
			meta = [],
			schema,
			scope,
			themeColors = BLOG_THEME_COLORS,
			title,
		} = handle.props;
		let { script, stylesheets } = assets;

		return (
			<html
				lang={locale}
				class={scope ? `system ${scope}` : "system"}
				mix={[
					colorScheme("light dark"),
					/**
					 * The canvas color the browser shows past the page's edges, as when pulling to
					 * reload: the lightest neutral, matching the top of the body's sheen and the
					 * `theme-color` below, so the page reads as continuous with the browser.
					 */
					bg("neutral.tint"),
					/** A modal holds the reader's attention, so the page behind it stays where it was left. */
					when("&:has(dialog:modal)", overflow("hidden")),
				]}
			>
				<head>
					<meta charSet="utf-8" data-rmx-key="charset" />
					<meta
						name="viewport"
						content="width=device-width, initial-scale=1"
						data-rmx-key="viewport"
					/>
					<meta
						name="theme-color"
						media="(prefers-color-scheme: light)"
						content={themeColors.light}
						data-rmx-key="theme-color-light"
					/>
					<meta
						name="theme-color"
						media="(prefers-color-scheme: dark)"
						content={themeColors.dark}
						data-rmx-key="theme-color-dark"
					/>
					<ImportMap value={script.importMap} />
					{script.preloads.map((href) => (
						<link key={href} rel="modulepreload" href={href} data-rmx-key={href} />
					))}
					{stylesheets.map((href) => (
						<link key={href} rel="stylesheet" href={href} data-rmx-key={href} />
					))}
					<title data-rmx-key="title">{title}</title>
					{icons.map((icon) => (
						<link
							key={icon.href}
							rel={icon.rel}
							href={icon.href}
							type={icon.type}
							sizes={icon.sizes}
							data-rmx-key={`icon:${icon.href}`}
						/>
					))}
					{description && (
						<meta name="description" content={description} data-rmx-key="description" />
					)}
					{canonical && <link rel="canonical" href={canonical} data-rmx-key="canonical" />}
					{alternates.map((alternate) => (
						<link
							key={alternate.hreflang}
							rel="alternate"
							hreflang={alternate.hreflang}
							href={alternate.href}
							data-rmx-key={`alternate:${alternate.hreflang}`}
						/>
					))}
					{feeds.map((feed) => (
						<link
							key={feed.href}
							rel="alternate"
							type="application/rss+xml"
							title={feed.title}
							href={feed.href}
							data-rmx-key={`feed:${feed.href}`}
						/>
					))}
					{activity && (
						<link
							rel="alternate"
							type="application/activity+json"
							href={activity}
							data-rmx-key="activity"
						/>
					)}
					<link rel="webmention" href={routes.webmention.href()} data-rmx-key="webmention" />
					{REL_ME.map((href) => (
						<link key={href} rel="me" href={href} data-rmx-key={`me:${href}`} />
					))}
					{meta.map((tag) => {
						let identity = metaIdentity(tag);

						return (
							<meta
								key={identity}
								data-rmx-key={`meta:${identity}`}
								property={tag.property}
								name={tag.name}
								content={tag.content}
							/>
						);
					})}
					{schema && <Seo.JsonLd schema={schema} />}
					{blockingScripts.map((src) => (
						<script key={src} src={src} data-rmx-key={`blocking:${src}`}></script>
					))}
				</head>
				<body mix={bodyMix}>
					{children}
					<script type="module" async src={script.href}></script>
					{import.meta.env.PROD && (
						<script
							defer
							src="https://static.cloudflareinsights.com/beacon.min.js"
							data-cf-beacon={WEB_ANALYTICS_BEACON}
						></script>
					)}
				</body>
			</html>
		);
	};
}
