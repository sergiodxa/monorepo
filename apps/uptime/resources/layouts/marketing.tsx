/**
 * Shared header and footer chrome that every public marketing page composes its content
 * into: the home, features, comparisons, use cases, docs and legal pages share this layout,
 * so a visitor finds the same destinations, in the same places, on every page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Translate } from "@sdxc/i18n";
import type { Handle, RemixNode } from "remix/component";

import {
	ActivityIcon,
	AppWindowIcon,
	BellIcon,
	BotIcon,
	ChartLineIcon,
	CirclePauseIcon,
	ClockIcon,
	FileTextIcon,
	GlobeIcon,
	KeyIcon,
	LinkIcon,
	LockIcon,
	MessageSquareIcon,
	UsersIcon,
	WorkflowIcon,
} from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, shrink, vstack } from "@sdxc/u/layout";
import { bs, is, minBs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { font, text, tracking, weight } from "@sdxc/u/typography";
import { DialogDismiss } from "@sdxc/ui";
import { SiteFooter, SiteHeader } from "@sdxc/ui/landing";
import { landingContainer } from "@sdxc/ui/styles";

import type { PrefixedKey } from "~/app/services/prefixed-translate";

import { withPrefix } from "~/app/services/prefixed-translate";
import { BRAND_MARK_PATHS } from "~/config/brand";
import AuthCta from "~/resources/components/marketing/auth-cta";
import SiteOwnerCard from "~/resources/components/site-owner-card";
import routes from "~/routes/web";

/**
 * Uptime's marketing register over its own palette, which `colors.css` already declares on
 * the root: mono uppercase eyebrows in the brand ink, like the product's own labels, and
 * the shared marketing defaults for everything else. Pages inside the layout inherit these.
 */
export const MARKETING_TOKENS = {
	"--ui-landing-eyebrow-font": "var(--ui-font-mono)",
	"--ui-landing-eyebrow-weight": "500",
	"--ui-landing-eyebrow-transform": "uppercase",
	"--ui-landing-eyebrow-tracking": "0.08em",
	"--ui-landing-eyebrow-color": "var(--ui-brand-fg)",
} as const;

namespace MarketingLayout {
	/**
	 * One destination the header's menus and the footer's columns share. The description and
	 * icon show in a mega panel only; the footer and the phone sheet use the label alone.
	 */
	export interface Link {
		label: string;
		href: string;
		description?: string;
		icon?: RemixNode;
	}

	/** A titled column of links, in a mega panel or in the footer. */
	export interface Column {
		title: string;
		links: Link[];
	}

	/** A header menu that opens a mega panel of columns. */
	export interface Group {
		label: string;
		columns: Column[];
	}

	/** A header entry: a plain link or a menu. */
	export type Item = Link | Group;

	export interface Props {
		isSignedIn: boolean;
		/** Wordmark beside the brand mark, linking home (`landing.header.title`). */
		brandLabel: string;
		/** Header destinations, already translated and pointed at their `routes.*` hrefs. */
		headerItems: MarketingLayout.Item[];
		/** Accessible names for the header's navigation, menu button and sheet close button. */
		headerLabels: { nav: string; open: string; close: string };
		/** Label for the header CTA's signed-in state (`landing.header.nav.cta.in`). */
		dashboardLabel: string;
		/** Label for the header CTA's signed-out state (`landing.header.nav.cta.out`). */
		startLabel: string;
		/** Footer columns, already translated and pointed at their `routes.*` hrefs. */
		footerColumns: MarketingLayout.Column[];
		/** Terms, privacy and trust, set in the footer's bottom row beside the copyright. */
		legalLinks: MarketingLayout.Link[];
		/** One line under the footer's brand mark (`landing.footer.description`). */
		tagline: string;
		/** Fully formatted copyright line (`landing.footer.copyright`, year already interpolated). */
		copyrightLine: string;
		/**
		 * Whether the site footer closes the page; the docs turn it off and draw a compact
		 * footer beside their sidebar instead.
		 * @default true
		 */
		siteFooter?: boolean;
		/**
		 * The local development login, linked beside the signed-out CTA. A controller sets it
		 * only where the login answers, so a deployed page never carries the link.
		 */
		devLogin?: { href: string; label: string };
		children: RemixNode;
	}
}

/**
 * Builds every translated prop {@link MarketingLayout} needs from a controller's own
 * `ctx.intl.t`, so which label pairs with which `routes.*` href is decided once, here.
 *
 * @example
 * let chrome = buildMarketingChrome(ctx.intl.t);
 * return ctx.render(
 * 	<DocumentLayout assets={ctx.assets} title={...}>
 * 		<MarketingLayout isSignedIn={isSignedIn} {...chrome}>
 * 			{...}
 * 		</MarketingLayout>
 * 	</DocumentLayout>,
 * );
 */
export function buildMarketingChrome(
	t: Translate,
): Omit<MarketingLayout.Props, "isSignedIn" | "children"> {
	let feature = (slug: string) => routes.marketing.feature.href({ slug });
	let useCase = (slug: string) => routes.marketing.useCase.href({ slug });
	let audience = (slug: string) => routes.marketing.audience.href({ slug });
	let comparison = (slug: string) => routes.marketing.comparison.href({ slug });
	let label = withPrefix(t, "landing.footer.sections");
	/**
	 * Pairs a footer label with its one-line header description, so every mega-panel item
	 * sets a second line beside its icon tile and the footer reuses the same label and href.
	 */
	let entry = (
		key: PrefixedKey<"landing.footer.sections"> & PrefixedKey<"landing.header.descriptions">,
		href: string,
	): MarketingLayout.Link => ({
		label: label(key),
		href,
		description: t(`landing.header.descriptions.${key}`),
	});

	let featureLinks = {
		monitors: entry("features.monitors", feature("monitors")),
		alerts: entry("features.alerts", feature("alerts")),
		statusPages: entry("features.statusPages", feature("status-pages")),
		ssl: entry("features.ssl", feature("ssl")),
		dns: entry("features.dns", feature("dns")),
		cronJobs: entry("features.cronJobs", feature("cron-jobs")),
		content: entry("features.contentMonitoring", feature("content-monitoring")),
		maintenance: entry("features.maintenance", feature("maintenance")),
		integrations: entry("features.integrations", feature("integrations")),
		teams: entry("features.teams", feature("teams")),
		analytics: entry("features.analytics", feature("analytics")),
		api: entry("features.api", feature("api")),
		flows: entry("features.flowMonitors", feature("flows")),
		browserFlows: entry("features.browserFlows", routes.browserFlows.href()),
	};

	let useCaseLinks: MarketingLayout.Link[] = [
		entry("useCases.websiteMonitoring", useCase("website-monitoring")),
		entry("useCases.apiMonitoring", useCase("api-monitoring")),
		entry("useCases.saas", useCase("saas")),
		entry("useCases.ecommerce", useCase("ecommerce")),
		entry("useCases.cronJobs", useCase("cron-jobs")),
		entry("useCases.microservices", useCase("microservices")),
		entry("useCases.healthChecks", useCase("healthcheck")),
		entry("useCases.loginFlows", useCase("login-flow-monitoring")),
	];

	let audienceLinks: MarketingLayout.Link[] = [
		entry("solutions.indieHackers", audience("indie-hackers")),
		entry("solutions.soloDevs", audience("solo-devs")),
		entry("solutions.startups", audience("startups")),
		entry("solutions.agencies", audience("agencies")),
		entry("solutions.enterprises", audience("enterprises")),
		entry("solutions.devops", audience("devops")),
	];

	let mcpLink = entry("docs.mcp", routes.mcp.index.href());

	let headerItems: MarketingLayout.Item[] = [
		{
			label: t("landing.header.nav.features"),
			columns: [
				{
					title: t("landing.header.groups.features.checks"),
					links: [
						{ ...featureLinks.monitors, icon: <ActivityIcon size={20} aria-hidden="true" /> },
						{ ...featureLinks.dns, icon: <LinkIcon size={20} aria-hidden="true" /> },
						{ ...featureLinks.ssl, icon: <LockIcon size={20} aria-hidden="true" /> },
						{ ...featureLinks.cronJobs, icon: <ClockIcon size={20} aria-hidden="true" /> },
						{ ...featureLinks.content, icon: <FileTextIcon size={20} aria-hidden="true" /> },
						{ ...featureLinks.flows, icon: <WorkflowIcon size={20} aria-hidden="true" /> },
						{
							...featureLinks.browserFlows,
							icon: <AppWindowIcon size={20} aria-hidden="true" />,
						},
					],
				},
				{
					title: t("landing.header.groups.features.respond"),
					links: [
						{ ...featureLinks.alerts, icon: <BellIcon size={20} aria-hidden="true" /> },
						{
							...featureLinks.integrations,
							icon: <MessageSquareIcon size={20} aria-hidden="true" />,
						},
						{ ...featureLinks.statusPages, icon: <GlobeIcon size={20} aria-hidden="true" /> },
						{
							...featureLinks.maintenance,
							icon: <CirclePauseIcon size={20} aria-hidden="true" />,
						},
					],
				},
				{
					title: t("landing.header.groups.features.platform"),
					links: [
						{ ...featureLinks.teams, icon: <UsersIcon size={20} aria-hidden="true" /> },
						{ ...featureLinks.analytics, icon: <ChartLineIcon size={20} aria-hidden="true" /> },
						{ ...featureLinks.api, icon: <KeyIcon size={20} aria-hidden="true" /> },
						{ ...mcpLink, icon: <BotIcon size={20} aria-hidden="true" /> },
					],
				},
			],
		},
		{
			label: t("landing.header.groups.solutions.label"),
			columns: [
				{ title: t("landing.header.groups.solutions.useCases"), links: useCaseLinks },
				{ title: t("landing.header.groups.solutions.audiences"), links: audienceLinks },
			],
		},
		{ label: t("landing.header.nav.compare"), href: comparison("uptimerobot") },
		{ label: t("landing.header.nav.pricing"), href: `${routes.home.href()}#pricing` },
		{ label: t("landing.header.nav.docs"), href: routes.docs.index.href() },
	];

	/**
	 * The trust page sits with the legal pages: like them, it is a standing statement about
	 * how the service is run, and a reader looking for accountability checks this corner first.
	 */
	let legalLinks: MarketingLayout.Link[] = [
		{ label: label("legal.terms"), href: routes.legal.terms.href() },
		{ label: label("legal.privacy"), href: routes.legal.privacy.href() },
		{ label: t("trust.footerLink"), href: routes.trust.href() },
	];

	/**
	 * Four columns, so each keeps its longest label, "Cron Job Monitoring", on one line beside
	 * the brand block at laptop widths. Solutions lists the use cases, then the audiences,
	 * in the order the header's Solutions menu groups them.
	 */
	let footerColumns: MarketingLayout.Column[] = [
		{ title: label("features.title"), links: Object.values(featureLinks) },
		{ title: label("solutions.title"), links: [...useCaseLinks, ...audienceLinks] },
		{
			title: label("compare.title"),
			links: [
				{ label: label("compare.uptimerobot"), href: comparison("uptimerobot") },
				{ label: label("compare.pingdom"), href: comparison("pingdom") },
				{ label: label("compare.betterUptime"), href: comparison("better-uptime") },
				{ label: label("compare.healthchecks"), href: comparison("healthchecks") },
				{ label: label("compare.cronitor"), href: comparison("cronitor") },
				{ label: label("compare.checkly"), href: comparison("checkly") },
				{ label: label("compare.statuscake"), href: comparison("statuscake") },
				{ label: label("compare.datadog"), href: comparison("datadog") },
				{ label: label("compare.site24x7"), href: comparison("site24x7") },
				{ label: label("compare.ohdear"), href: comparison("ohdear") },
			],
		},
		{
			title: label("docs.title"),
			links: [
				{ label: label("docs.overview"), href: routes.docs.index.href() },
				{ label: label("docs.quickstart"), href: "/docs/quickstart" },
				{ label: label("docs.apiReference"), href: "/docs/api/overview" },
				mcpLink,
			],
		},
	];

	return {
		brandLabel: t("landing.header.title"),
		headerItems,
		headerLabels: {
			nav: t("landing.header.menu.label"),
			open: t("landing.header.menu.open"),
			close: t("landing.header.menu.close"),
		},
		dashboardLabel: t("landing.header.nav.cta.in"),
		startLabel: t("landing.header.nav.cta.out"),
		footerColumns,
		legalLinks,
		tagline: t("landing.footer.description"),
		copyrightLine: t("landing.footer.copyright", { year: new Date().getFullYear() }),
	};
}

/**
 * Renders the sticky header and the footer around `children`. The header's call to action
 * switches on {@link MarketingLayout.Props.isSignedIn}: a one-click sign-in form when signed
 * out, which is why it rides the bar's tools and the sheet's own closing content rather
 * than a link-only header action. Every chrome link prefetches its page on intent.
 */
export default function MarketingLayout(handle: Handle<MarketingLayout.Props>) {
	return () => {
		let {
			isSignedIn,
			brandLabel,
			headerItems,
			headerLabels,
			dashboardLabel,
			startLabel,
			footerColumns,
			legalLinks,
			tagline,
			copyrightLine,
			siteFooter = true,
			devLogin,
			children,
		} = handle.props;

		return (
			<div
				data-slot="marketing-layout"
				mix={[vstack(), minBs("100vh"), font("sans"), raw(MARKETING_TOKENS)]}
			>
				<SiteHeader
					id="site-header"
					prefetch="intent"
					collapseAt="xl"
					navLabel={headerLabels.nav}
					menuLabel={headerLabels.open}
					closeLabel={headerLabels.close}
				>
					<SiteHeader.Brand>
						<BrandLink label={brandLabel} />
					</SiteHeader.Brand>
					<SiteHeader.Nav>
						{headerItems.map((item) =>
							"columns" in item ? (
								<MenuGroup key={item.label} label={item.label} columns={item.columns} />
							) : (
								<SiteHeader.Link key={item.href} href={item.href}>
									{item.label}
								</SiteHeader.Link>
							),
						)}
					</SiteHeader.Nav>
					<SiteHeader.Actions>
						<SiteHeader.Tools>
							{devLogin && !isSignedIn ? (
								<a href={devLogin.href} mix={[text("sm"), fg("neutral.muted"), shrink(0)]}>
									{devLogin.label}
								</a>
							) : null}
							<AuthCta
								isSignedIn={isSignedIn}
								dashboardLabel={dashboardLabel}
								startLabel={startLabel}
								size="sm"
							/>
						</SiteHeader.Tools>
					</SiteHeader.Actions>
					<SiteHeader.Sheet>
						<div
							data-slot="marketing-sheet-cta"
							mix={[
								landingContainer(),
								raw({
									display: "grid",
									boxSizing: "border-box",
									inlineSize: "100%",
									paddingBlockStart: "1rem",
									paddingBlockEnd: "max(1rem, env(safe-area-inset-bottom))",
									borderBlockStart: "1px solid var(--ui-landing-hairline)",
								}),
								when(
									"& :is(form, a, button)",
									raw({ inlineSize: "100%", justifyContent: "center" }),
								),
							]}
						>
							<AuthCta
								isSignedIn={isSignedIn}
								dashboardLabel={dashboardLabel}
								startLabel={startLabel}
							/>
						</div>
						<DialogDismiss />
					</SiteHeader.Sheet>
				</SiteHeader>

				<main mix={[raw({ flexGrow: "1" })]}>{children}</main>

				{siteFooter ? (
					<SiteFooter prefetch="intent">
						<SiteFooter.Label>Footer</SiteFooter.Label>
						<SiteFooter.Brand>
							<SiteFooter.Mark>
								<BrandLink label={brandLabel} />
							</SiteFooter.Mark>
							<SiteFooter.Tagline>{tagline}</SiteFooter.Tagline>
						</SiteFooter.Brand>
						<SiteFooter.Columns>
							{footerColumns.map((column) => (
								<SiteFooter.Column key={column.title}>
									<SiteFooter.ColumnTitle>{column.title}</SiteFooter.ColumnTitle>
									<SiteFooter.ColumnList>
										{column.links.map((link) => (
											<SiteFooter.ColumnLink key={link.href} href={link.href}>
												{link.label}
											</SiteFooter.ColumnLink>
										))}
									</SiteFooter.ColumnList>
								</SiteFooter.Column>
							))}
						</SiteFooter.Columns>
						<SiteFooter.Bottom>
							<SiteFooter.Legal>
								<SiteOwnerCard />
								<p>{copyrightLine}</p>
								{legalLinks.map((link) => (
									<a key={link.href} href={link.href} data-rmx-prefetch="intent">
										{link.label}
									</a>
								))}
							</SiteFooter.Legal>
						</SiteFooter.Bottom>
					</SiteFooter>
				) : null}
			</div>
		);
	};
}

/** A header menu whose columns open as a mega panel on the bar and a disclosure in the sheet. */
function MenuGroup(handle: Handle<MarketingLayout.Group>) {
	return () => (
		<SiteHeader.Group>
			<SiteHeader.GroupTrigger>{handle.props.label}</SiteHeader.GroupTrigger>
			<SiteHeader.Panel>
				{handle.props.columns.map((column) => (
					<SiteHeader.Column key={column.title}>
						<SiteHeader.ColumnTitle>{column.title}</SiteHeader.ColumnTitle>
						<SiteHeader.ColumnList>
							{column.links.map((link) => (
								<SiteHeader.ColumnLink key={link.href} href={link.href}>
									{link.icon ? (
										<SiteHeader.ColumnLinkIcon>{link.icon}</SiteHeader.ColumnLinkIcon>
									) : null}
									{link.label}
									{link.description ? (
										<SiteHeader.ColumnLinkDescription>
											{link.description}
										</SiteHeader.ColumnLinkDescription>
									) : null}
								</SiteHeader.ColumnLink>
							))}
						</SiteHeader.ColumnList>
					</SiteHeader.Column>
				))}
			</SiteHeader.Panel>
		</SiteHeader.Group>
	);
}

namespace BrandLink {
	export interface Props {
		label: string;
	}
}

/**
 * The home link: the brand mark in the brand ink beside the wordmark. The mark is
 * decorative, so the link's accessible name is the wordmark alone.
 */
function BrandLink(handle: Handle<BrandLink.Props>) {
	return () => (
		<a
			href={routes.home.href()}
			data-rmx-prefetch="intent"
			mix={[
				hstack({ align: "center", gap: 2 }),
				text("lg"),
				weight("bold"),
				tracking("tight"),
				fg("neutral.emphasis"),
			]}
		>
			<svg
				viewBox="0 0 1024 1024"
				width={32}
				height={32}
				fill="currentColor"
				aria-hidden="true"
				mix={[fg("brand"), is("32px"), bs("32px"), shrink(0)]}
			>
				<g transform="matrix(.1 0 0 -.1 0 1024)">
					{BRAND_MARK_PATHS.map((d) => (
						<path key={d} d={d} />
					))}
				</g>
			</svg>
			{handle.props.label}
		</a>
	);
}
