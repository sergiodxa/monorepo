/**
 * Root HTML document layout for the uptime app. It renders the outer html/head/body shell with
 * charset and viewport meta tags, an optional page title, an indexable page's metadata and
 * structured data, the stylesheets imported below in cascade order, and the client entry with
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { isFailure, wrap } from "@sdxc/result";
import { Seo } from "@sdxc/seo";
import { bg, fg } from "@sdxc/u/color";
import { m } from "@sdxc/u/size";
import { font } from "@sdxc/u/typography";
import { ImportMap } from "remix/component/server";
import { getContext } from "remix/middleware/async-context";

import { SEO } from "~/app/initializers/seo";
import { marketingCardVersion, SOCIAL_CARD_SIZE, socialCardUrl } from "~/app/services/social-card";
import { getVisitedViewer } from "~/app/services/support/visited-viewer";
import { SITE_OWNER_PROFILES } from "~/config/site";
import SupportVisitBanner from "~/resources/components/support-visit-banner";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";
import "@sdxc/highlight/styles.css";

/**
 * Raw `@font-face` rule for Mona Sans, declared once so every page's `<head>`
 * gets it. Uses a plain `<style>` tag: the `css()` mixin scopes rules to a
 * generated class name, which can't express an unscoped `@font-face`.
 */
const FONT_FACE_CSS = `
	@font-face {
		font-family: "Mona Sans";
		font-display: swap;
		font-weight: 100 900;
		src:
			local("Mona Sans"),
			url("/fonts/mona-sans.woff2") format("woff2");
	}
`;

/**
 * The Cloudflare Web Analytics site token — public by construction, since
 * browsers read it straight off the rendered attribute. Change it and
 * Cloudflare treats it as a new property, losing the analytics history.
 */
const CF_BEACON_TOKEN = "2e915da0d572432eb502c32794ac1da6";

namespace DocumentLayout {
	/**
	 * One `<link rel="preload">` a page asks for on top of the document's own
	 * fixed set. Narrow on purpose — a page declares *what* to fetch early, not
	 * arbitrary `<head>` content.
	 */
	export interface Preload {
		href: string;
		/** The `as` destination, e.g. `"image"` for a hero screenshot. */
		as: string;
		/** Optional media condition, e.g. `"(prefers-color-scheme: dark)"` so only the matching variant is fetched. */
		media?: string;
	}

	export interface Props {
		children: RemixNode;
		/**
		 * The request's `ctx.assets`: the stylesheets and client entry the build emitted, and the
		 * CSP nonce the import map carries.
		 */
		assets: DocumentAssets;
		title?: string;
		/** The language the page is written in, set as `<html lang>`. Defaults to the request's own. */
		locale?: string;
		/**
		 * Page-specific assets to preload, emitted before the stylesheets so the
		 * browser fetches them as early as possible. Reserve this for assets that
		 * render above the fold, such as a hero screenshot; leave everything else off.
		 */
		preload?: Preload[];
		/**
		 * Description, canonical URL, Open Graph facts, and structured data for an
		 * indexable page. Build it with `SEO.canonical()` and `SEO.schema.*` so URLs
		 * stay consistent site-wide. Omit it in the app shell — nothing there talks to a crawler.
		 */
		seo?: Omit<Seo.Props, "title" | "site">;
		/**
		 * Whether the head claims the operator's profiles with `rel="me"`. On for a public
		 * product page, off for a customer's status page, which is theirs rather than the
		 * operator's.
		 * @default true
		 */
		profiles?: boolean;
		/**
		 * Whether the page loads the visit counter. A page shown away from the site turns it off,
		 * so only real visits are counted.
		 * @default true
		 */
		analytics?: boolean;
		/** What only this page adds at the end of its head. */
		head?: RemixNode;
	}
}

/**
 * The language the request in progress is answered in, which `ctx.intl` writes every page with.
 * Outside a request it is English, the language a layout rendered on its own is shown in.
 */
function requestLocale(): string {
	let locale = wrap(() => getContext().locale);
	return isFailure(locale) ? "en" : (locale.data ?? "en");
}

/**
 * Renders the outer `<html>`/`<head>`/`<body>` shell around `children`. The client entry
 * script loads `async`, so a non-blocking Frame's `<template>` is picked up the moment
 * that chunk of the streamed response arrives. During a support visit the body opens with the
 * strip naming who is acting as whom.
 */
export default function DocumentLayout(handle: Handle<DocumentLayout.Props>) {
	return () => {
		let {
			assets,
			title,
			locale = requestLocale(),
			preload = [],
			seo,
			profiles = true,
			analytics = true,
			head,
			children,
		} = handle.props;
		let { script, stylesheets, nonce } = assets;
		let visited = getVisitedViewer();

		return (
			<html lang={locale} class="system">
				<head>
					<meta charSet="utf-8" />
					<meta name="viewport" content="width=device-width, initial-scale=1" />
					<ImportMap value={script.importMap} nonce={nonce} />
					{seo ? (
						<>
							<Seo title={title} site={SEO.site} {...seo} og={withSocialCard(seo, title)} />
							{profiles
								? SITE_OWNER_PROFILES.map((href) => <link key={href} rel="me" href={href} />)
								: null}
						</>
					) : (
						title && <title>{title}</title>
					)}
					{script.preloads.map((href) => (
						<link key={href} rel="modulepreload" href={href} />
					))}
					{preload.map((asset) => (
						<link
							key={`${asset.href}-${asset.media ?? ""}`}
							rel="preload"
							href={asset.href}
							as={asset.as}
							media={asset.media}
						/>
					))}
					{stylesheets.map((href) => (
						<link key={href} rel="stylesheet" href={href} />
					))}
					<style>{FONT_FACE_CSS}</style>
					{head}
				</head>
				<body mix={[m(0), bg("neutral.bg-tint"), fg("neutral.emphasis"), font("mono")]}>
					{visited ? (
						<SupportVisitBanner
							intl={getContext().intl}
							locale={locale}
							viewer={visited}
							visit={visited.visit}
						/>
					) : null}
					{children}
					<script type="module" async src={script.href}></script>
					{analytics ? (
						<script
							type="module"
							src="https://static.cloudflareinsights.com/beacon.min.js"
							data-cf-beacon={`{"token": "${CF_BEACON_TOKEN}"}`}
						></script>
					) : null}
				</body>
			</html>
		);
	};
}

/**
 * The page's Open Graph facts with its social card added: a page that names its own image
 * keeps it, and any other indexable page advertises its `<page>.png` card at the size every
 * card is drawn. A page without a canonical URL advertises none.
 */
function withSocialCard(
	seo: Omit<Seo.Props, "title" | "site">,
	title: string | undefined,
): Seo.OpenGraph | undefined {
	let size = { imageWidth: SOCIAL_CARD_SIZE.width, imageHeight: SOCIAL_CARD_SIZE.height };
	if (seo.og?.image) return { ...size, ...seo.og };
	if (!seo.canonical) return seo.og;
	let path = new URL(seo.canonical).pathname;
	let version = marketingCardVersion(title ?? "", seo.description ?? "", path);
	return { ...size, image: socialCardUrl(path, version), imageAlt: title, ...seo.og };
}
