/**
 * The bar every landing page ends on: the collection's name and what it is, the places a
 * reader reaches once (including the Discord community), and a bottom row with the licence
 * and where to follow the work.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { BotIcon, RssIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { media } from "@sdxc/u/responsive";
import { m } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { leading, text, tracking, weight } from "@sdxc/u/typography";
import { SiteFooter as UiSiteFooter } from "@sdxc/ui/landing";

import { pkgHref } from "~/app/services/package-sites";
import {
	AUTHOR_URL,
	AUTHOR_X_URL,
	DISCORD_URL,
	NPM_ORG_URL,
	REPOSITORY_URL,
} from "~/config/constants";
import OwnerCard from "~/resources/components/owner-card";
import routes from "~/routes/web";

/** The year the copyright line names. */
const COPYRIGHT_YEAR = 2026;

/**
 * Renders the closing bar. Its column lines up with the page bands above it, and the
 * feed and `llms.txt` links load as documents, since the browser reads those files itself.
 */
export default function SiteFooter(_handle: Handle) {
	return () => (
		<UiSiteFooter
			mix={[
				raw({ "--site-footer-gutter": "1.25rem" }),
				media("(min-width: 48rem)", raw({ "--site-footer-gutter": "calc(3rem + 1px)" })),
				when(
					'& [data-slot="site-footer-content"]',
					raw({ paddingInline: "var(--site-footer-gutter) !important" }),
				),
			]}
		>
			<UiSiteFooter.Label>Footer</UiSiteFooter.Label>
			<UiSiteFooter.Brand>
				<UiSiteFooter.Mark>
					<a
						href={routes.home.href()}
						mix={[
							text("4xl"),
							weight("medium"),
							tracking("-0.04em"),
							leading("none"),
							fg("neutral.emphasis"),
						]}
					>
						sdxc
					</a>
				</UiSiteFooter.Mark>
				<UiSiteFooter.Tagline>
					TypeScript packages built on web standards, for Cloudflare Workers, Bun, Deno and Node.
				</UiSiteFooter.Tagline>
			</UiSiteFooter.Brand>
			<UiSiteFooter.Columns>
				{footerColumns().map((column) => (
					<UiSiteFooter.Column key={column.title}>
						<UiSiteFooter.ColumnTitle>{column.title}</UiSiteFooter.ColumnTitle>
						<UiSiteFooter.ColumnList>
							{column.links.map((link) => (
								<UiSiteFooter.ColumnLink key={link.href} href={link.href}>
									{link.label}
								</UiSiteFooter.ColumnLink>
							))}
						</UiSiteFooter.ColumnList>
					</UiSiteFooter.Column>
				))}
			</UiSiteFooter.Columns>
			<UiSiteFooter.Bottom>
				<UiSiteFooter.Legal>
					<p mix={[m(0)]}>
						© {COPYRIGHT_YEAR} <OwnerCard />. MIT licensed.
					</p>
				</UiSiteFooter.Legal>
				<UiSiteFooter.Social>
					<a href={REPOSITORY_URL} aria-label="GitHub" title="GitHub">
						<GitHubMark />
					</a>
					<a href={DISCORD_URL} aria-label="Discord" title="Discord">
						<DiscordMark />
					</a>
					<a href={AUTHOR_X_URL} rel="me" aria-label="X" title="X">
						<XMark />
					</a>
					<a href={routes.feed.href()} aria-label="RSS feed" title="RSS feed" data-rmx-document>
						<RssIcon aria-hidden="true" />
					</a>
					<a href={routes.llms.href()} aria-label="llms.txt" title="llms.txt" data-rmx-document>
						<BotIcon aria-hidden="true" />
					</a>
				</UiSiteFooter.Social>
			</UiSiteFooter.Bottom>
		</UiSiteFooter>
	);
}

/** The footer's titled link columns, in the order they read. */
function footerColumns() {
	return [
		{
			title: "Docs",
			links: [
				{ label: "Guides", href: routes.docs.index.href() },
				{
					label: "Conventions",
					href: routes.docs.show.href({ slug: "conventions/result-everywhere" }),
				},
				{ label: "Versioning", href: routes.docs.show.href({ slug: "releases/versioning" }) },
				{ label: "Changelog", href: routes.docs.changelog.href() },
			],
		},
		{
			title: "Packages",
			links: [
				{ label: "Every package", href: pkgHref.index() },
				{ label: "Utilities", href: pkgHref.site("u") },
				{ label: "Components", href: pkgHref.site("ui") },
				{ label: "MCP server", href: routes.mcp.href() },
				{ label: "JSON Schemas", href: routes.schemas.index.href() },
			],
		},
		{
			title: "Project",
			links: [
				{ label: "Philosophy", href: routes.philosophy.href() },
				{ label: "Showcase", href: routes.showcase.index.href() },
				{ label: "Maintenance", href: routes.maintenance.href() },
				{ label: "Security", href: routes.security.href() },
			],
		},
		{
			title: "Elsewhere",
			links: [
				{ label: "Source on GitHub", href: REPOSITORY_URL },
				{ label: "Discord community", href: DISCORD_URL },
				{ label: "Packages on npm", href: NPM_ORG_URL },
				{ label: "The author's blog", href: AUTHOR_URL },
				{ label: "Sponsor the work", href: routes.sponsors.href() },
			],
		},
	];
}

/** GitHub's mark, which the icon set leaves out with every other brand. */
function GitHubMark(_handle: Handle) {
	return () => (
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<path d="M12 .3a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1.1.9 2.3v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .3" />
		</svg>
	);
}

/** Discord's mark, drawn for the same reason as {@link GitHubMark}. */
function DiscordMark(_handle: Handle) {
	return () => (
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<path d="M19.27 5.33C17.94 4.71 16.5 4.26 15 4a.09.09 0 0 0-.07.03c-.18.33-.39.76-.53 1.09a16.09 16.09 0 0 0-4.8 0c-.14-.34-.35-.76-.54-1.09A.09.09 0 0 0 9 4c-1.5.27-2.93.72-4.27 1.33-.01.01-.02.01-.03.02C2.05 9.37.96 13.22 1.5 17.02c0 .02.01.03.03.04A16.16 16.16 0 0 0 6.46 19.6a.08.08 0 0 0 .08-.03c.38-.52.72-1.08 1.01-1.66a.08.08 0 0 0-.04-.11 10.4 10.4 0 0 1-1.54-.74.08.08 0 0 1 0-.13c.1-.08.21-.16.31-.23a.07.07 0 0 1 .08 0 11.64 11.64 0 0 0 9.3 0 .08.08 0 0 1 .08 0c.1.08.2.16.31.23a.08.08 0 0 1 0 .13 10.3 10.3 0 0 1-1.54.73.08.08 0 0 0-.04.11c.3.58.63 1.14 1.01 1.66a.08.08 0 0 0 .08.03 16.12 16.12 0 0 0 4.94-2.54.08.08 0 0 0 .03-.04c.64-4.38-.54-8.19-2.26-11.67a.08.08 0 0 0-.03-.03ZM8.52 14.91c-.99 0-1.8-.9-1.8-2 0-1.11.8-2.01 1.8-2.01s1.81.91 1.8 2.01c0 1.1-.8 2-1.8 2Zm6.97 0c-.99 0-1.8-.9-1.8-2 0-1.11.8-2.01 1.8-2.01s1.81.91 1.8 2.01c0 1.1-.8 2-1.8 2Z" />
		</svg>
	);
}

/** X's mark, drawn for the same reason as {@link GitHubMark}. */
function XMark(_handle: Handle) {
	return () => (
		<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
			<path d="M18.9 1.2h3.7l-8 9.2L24 22.8h-7.4l-5.8-7.6-6.6 7.6H.5L9 13 0 1.2h7.6l5.2 6.9 6.1-6.9Zm-1.3 19.4h2L6.5 3.3H4.3l13.3 17.3Z" />
		</svg>
	);
}
