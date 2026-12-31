/**
 * The top bar over a page long enough to scroll, which fills the bar: with a wide menu, floating,
 * and with a collection's section tabs. A narrow window folds the links behind the menu button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";
import {
	BellRingIcon,
	CalendarClockIcon,
	GaugeIcon,
	GlobeIcon,
	NewspaperIcon,
	UsersIcon,
} from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { hstack } from "@sdxc/u/layout";
import { text, tracking, weight } from "@sdxc/u/typography";

import { displayHeading } from "../styles/landing.js";
import { StoryPage } from "../test/story-page.js";

import { SiteHeader } from "./site-header.js";

/** One link of the wide menu: a glyph, the label and one line under it. */
interface PanelLink {
	label: string;
	href: string;
	description: string;
	icon: RemixNode;
}

/** The Product menu's three columns. */
const PRODUCT_COLUMNS: { title: string; links: PanelLink[] }[] = [
	{
		title: "Monitor",
		links: [
			{
				label: "Uptime",
				href: "/uptime",
				description: "Probes from 12 regions",
				icon: <GaugeIcon />,
			},
			{
				label: "Cron jobs",
				href: "/cron",
				description: "Heartbeats for every schedule",
				icon: <CalendarClockIcon />,
			},
		],
	},
	{
		title: "Respond",
		links: [
			{
				label: "On-call",
				href: "/on-call",
				description: "Rotas that page the right person",
				icon: <BellRingIcon />,
			},
			{
				label: "Teams",
				href: "/teams",
				description: "Roles, escalation and handover",
				icon: <UsersIcon />,
			},
		],
	},
	{
		title: "Share",
		links: [
			{
				label: "Status pages",
				href: "/status",
				description: "On your own domain",
				icon: <GlobeIcon />,
			},
			{
				label: "Changelog",
				href: "/changelog",
				description: "What shipped this month",
				icon: <NewspaperIcon />,
			},
		],
	},
];

/** A museum's collections and the color each tab is keyed by. */
const COLLECTIONS = [
	{ key: "A", label: "Records", color: "var(--ui-danger-bg-solid)" },
	{ key: "B", label: "Photographs", color: "var(--ui-brand-bg-solid)" },
	{ key: "C", label: "Games", color: "var(--ui-success-bg-solid)" },
	{ key: "D", label: "Journeys", color: "var(--ui-chart-6)" },
	{ key: "E", label: "Keys", color: "var(--ui-chart-5)" },
];

/** The home link with the company's logo. */
function BeaconHome() {
	return () => (
		<a href="/" aria-label="Beacon home" mix={fg("neutral.emphasis")}>
			<span mix={hstack({ gap: 2, align: "center" })}>
				<svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
					<circle cx="11" cy="11" r="9" stroke="var(--ui-brand-fg)" stroke-width="2.5" />
					<circle cx="11" cy="11" r="3.5" fill="var(--ui-brand-fg)" />
				</svg>
				<span mix={[text("lg"), weight("semibold"), tracking("tight")]}>Beacon</span>
			</span>
		</a>
	);
}

/** The page under the bar, tall enough to scroll. */
function PageUnder(handle: Handle<{ title: string }>) {
	return () => (
		<main mix={css({ minBlockSize: "150vh", padding: "6rem 1.5rem", textAlign: "center" })}>
			<h1 mix={displayHeading(2)}>{handle.props.title}</h1>
			<p mix={[fg("neutral"), css({ marginBlockStart: "0.75rem" })]}>Scroll to see the bar fill.</p>
		</main>
	);
}

/** The bar with the wide Product menu, opened on load when `open` is set. */
function ProductHeader(handle: Handle<{ open?: boolean }>) {
	return () => (
		<SiteHeader>
			<SiteHeader.Brand>
				<BeaconHome />
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Group>
					<SiteHeader.GroupTrigger data-story-press={handle.props.open ? "" : undefined}>
						Product
					</SiteHeader.GroupTrigger>
					<SiteHeader.Panel>
						{PRODUCT_COLUMNS.map((column) => (
							<SiteHeader.Column key={column.title}>
								<SiteHeader.ColumnTitle>{column.title}</SiteHeader.ColumnTitle>
								<SiteHeader.ColumnList>
									{column.links.map((link) => (
										<SiteHeader.ColumnLink key={link.href} href={link.href}>
											<SiteHeader.ColumnLinkIcon>{link.icon}</SiteHeader.ColumnLinkIcon>
											{link.label}
											<SiteHeader.ColumnLinkDescription>
												{link.description}
											</SiteHeader.ColumnLinkDescription>
										</SiteHeader.ColumnLink>
									))}
								</SiteHeader.ColumnList>
							</SiteHeader.Column>
						))}
						<SiteHeader.PanelFooter href="/features">Browse every feature</SiteHeader.PanelFooter>
					</SiteHeader.Panel>
				</SiteHeader.Group>
				<SiteHeader.Link href="/customers">Customers</SiteHeader.Link>
				<SiteHeader.Link href="/pricing">Pricing</SiteHeader.Link>
				<SiteHeader.Link href="/docs">Docs</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="/login">Log in</SiteHeader.Action>
				<SiteHeader.Action href="/signup" variant="primary">
					Start free
				</SiteHeader.Action>
			</SiteHeader.Actions>
		</SiteHeader>
	);
}

export default {
	wideMenu: () => (
		<StoryPage>
			<ProductHeader />
			<PageUnder title="Know it is down before your users do" />
		</StoryPage>
	),
	menuOpen: () => (
		<StoryPage>
			<ProductHeader open />
			<PageUnder title="Know it is down before your users do" />
		</StoryPage>
	),
	phoneMenuOpen: () => (
		<StoryPage>
			<div data-story-press="[data-slot=site-header-menu-button]">
				<ProductHeader />
			</div>
			<PageUnder title="Know it is down before your users do" />
		</StoryPage>
	),
	floating: () => (
		<StoryPage>
			<SiteHeader variant="floating" collapseAt="lg">
				<SiteHeader.Brand>
					<BeaconHome />
				</SiteHeader.Brand>
				<SiteHeader.Nav>
					<SiteHeader.Link href="/features">Features</SiteHeader.Link>
					<SiteHeader.Link href="/pricing" aria-current="page">
						Pricing
					</SiteHeader.Link>
					<SiteHeader.Link href="/changelog">Changelog</SiteHeader.Link>
				</SiteHeader.Nav>
				<SiteHeader.Actions>
					<SiteHeader.Action href="/login">Log in</SiteHeader.Action>
					<SiteHeader.Action href="/signup" variant="primary">
						Start free
					</SiteHeader.Action>
				</SiteHeader.Actions>
			</SiteHeader>
			<PageUnder title="Plans that grow with your pager" />
		</StoryPage>
	),
	sectionTabs: () => (
		<StoryPage>
			<SiteHeader>
				<SiteHeader.Brand>
					<BeaconHome />
				</SiteHeader.Brand>
				<SiteHeader.Tabs aria-label="Collections">
					<SiteHeader.TabsSummary>Open the collections</SiteHeader.TabsSummary>
					<SiteHeader.TabsSearch>
						<form method="get" action="/search" role="search" mix={css({ display: "flex" })}>
							<input
								type="search"
								name="q"
								aria-label="Search the collections"
								placeholder="Search every collection"
								mix={css({
									flex: "1 1 auto",
									minInlineSize: "0",
									minBlockSize: "2.75rem",
									paddingInline: "0.75rem",
									border: "1px solid var(--ui-neutral-border)",
									borderRadius: "0.5rem",
									backgroundColor: "var(--ui-bg)",
									color: "var(--ui-neutral-fg-emphasis)",
									font: "inherit",
								})}
							/>
						</form>
					</SiteHeader.TabsSearch>
					{COLLECTIONS.map((collection) => (
						<SiteHeader.Tab
							key={collection.key}
							href={`/${collection.label.toLowerCase()}`}
							color={collection.color}
							aria-current={collection.key === "B" ? "page" : undefined}
						>
							<SiteHeader.TabKey>{collection.key}</SiteHeader.TabKey>
							{collection.label}
						</SiteHeader.Tab>
					))}
				</SiteHeader.Tabs>
			</SiteHeader>
			<PageUnder title="Photographs" />
		</StoryPage>
	),
} satisfies Stories;
