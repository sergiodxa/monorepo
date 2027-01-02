/**
 * Root HTML document layout. Renders the html/head/body shell: the fixed head tags, the
 * page title, description and structured data, the author's `rel="me"` profiles, the
 * stylesheets imported below in cascade order (reset, palette, the tokens reading it,
 * code highlighting), the client runtime entry, and the analytics beacon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { SchemaOrg } from "@sdxc/seo";
import type { Handle, RemixNode } from "remix/component";

import { Seo } from "@sdxc/seo";
import { bg, colorScheme, fg } from "@sdxc/u/color";
import { vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { m, minBs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { font } from "@sdxc/u/typography";
import { ImportMap } from "remix/component/server";

import { seo } from "~/app/initializers/seo";
import { SOCIAL_CARD_SIZE, socialCardAlt, socialCardUrl } from "~/app/services/social-card";
import { AUTHOR_PROFILES, AUTHOR_URL, SITE_DESCRIPTION, SITE_URL } from "~/config/constants";
import { PACKAGE_MANAGER_SCRIPT } from "~/config/package-manager-script";
import { RememberedTabsScope } from "~/resources/components/markdown-blocks";
import SiteFooter from "~/resources/components/site-footer";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";
import "~/resources/css/marketing.css";
import "@sdxc/highlight/styles.css";

/**
 * The Cloudflare Web Analytics site token — public by construction, since
 * browsers read it straight off the rendered attribute. Change it and
 * Cloudflare treats it as a new property, losing the analytics history.
 */
const CF_BEACON_TOKEN = "b4283f4956eb4c7cb755a263acdf26fe";

namespace DocumentLayout {
	export interface Props {
		/** Whether opening the page counts as a visit; a sample of the layout turns it off. */
		analytics?: boolean;
		/** The request's `ctx.assets`: the stylesheets, import map and client entry the head links. */
		assets: DocumentAssets;
		/** The page's content, rendered inside `<body>`. */
		children: RemixNode;
		/** The document title. */
		title: string;
		/** Meta description for this page. */
		description?: string;
		/** The page's canonical absolute URL. */
		canonical?: string;
		/** What the page is, for a social card: an article rather than the site itself. */
		og?: Seo.OpenGraph;
		/**
		 * The request's `Cookie` header, which every remembered code-tab strip on the page
		 * opens on the reader's choice from. A page carrying no such strip leaves it out.
		 */
		cookie?: string | null;
		/** The `robots` meta directive, from `seo.robotsTag()`, for a page left out of results. */
		robots?: string;
		/**
		 * Structured data for the page. A page whose subject is the site, a guide, a package
		 * or another public document passes the nodes `@sdxc/seo` built for it.
		 */
		schema?: SchemaOrg.Node | SchemaOrg.Node[];
		/** Whether the site footer closes the page; a page carrying its own footer turns it off. */
		siteFooter?: boolean;
		/**
		 * Images the page paints above the fold, fetched at high priority from the head before
		 * the body is parsed. `media` limits one to a color scheme, so a reader downloads only
		 * the capture their scheme shows.
		 */
		preloadImages?: Array<{ href: string; media?: string }>;
	}
}

/**
 * Renders the outer `<html>`/`<head>`/`<body>` shell around `children`. Dark mode is
 * CSS-only: the `system` class is what the theme layer keys its system-preference
 * branch on, so no script decides the scheme and nothing flashes on first paint.
 */
export default function DocumentLayout(handle: Handle<DocumentLayout.Props>) {
	return () => {
		let {
			analytics,
			assets,
			canonical,
			children,
			cookie,
			description,
			og,
			preloadImages,
			robots,
			schema,
			siteFooter,
			title,
		} = handle.props;
		let { script, stylesheets } = assets;
		let canonicalUrl = seo.canonical(canonical ?? SITE_URL);
		let cardPage = {
			title,
			description: description ?? SITE_DESCRIPTION,
			path: new URL(canonicalUrl).pathname,
		};
		let card = canonical
			? {
					image: socialCardUrl(cardPage),
					imageAlt: socialCardAlt(cardPage),
					imageWidth: SOCIAL_CARD_SIZE.width,
					imageHeight: SOCIAL_CARD_SIZE.height,
				}
			: {};

		return (
			<html
				lang="en"
				class="system"
				mix={[
					colorScheme("light dark"),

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

					{stylesheets.map((href) => (
						<link key={href} rel="stylesheet" href={href} data-rmx-key={href} />
					))}

					{preloadImages?.map(({ href, media }) => (
						<link
							key={href}
							rel="preload"
							as="image"
							href={href}
							media={media}
							fetchpriority="high"
							data-rmx-key={`preload:${href}`}
						/>
					))}

					<Seo
						title={title}
						description={description}
						canonical={canonicalUrl}
						site={seo.site}
						og={{ locale: "en_US", ...card, ...og }}
						robots={robots}
						schema={schema}
					/>
					<link rel="author" href={AUTHOR_URL} data-rmx-key="author" />
					{AUTHOR_PROFILES.map((href) => (
						<link key={href} rel="me" href={href} data-rmx-key={`me:${href}`} />
					))}
					<ImportMap value={script.importMap} />
					{script.preloads.map((href) => (
						<link key={href} rel="modulepreload" href={href} data-rmx-key={href} />
					))}
				</head>
				<body mix={[m(0), vstack({ align: "center" }), minBs("100dvh"), font("sans"), bg(), fg()]}>
					<RememberedTabsScope cookie={cookie}>
						{children}
						{siteFooter === false ? null : <SiteFooter />}
					</RememberedTabsScope>
					<script>{PACKAGE_MANAGER_SCRIPT}</script>
					<script type="module" async src={script.href}></script>
					{analytics === false ? null : (
						<script
							type="module"
							src="https://static.cloudflareinsights.com/beacon.min.js"
							data-cf-beacon={`{"token": "${CF_BEACON_TOKEN}"}`}
						></script>
					)}
				</body>
			</html>
		);
	};
}
