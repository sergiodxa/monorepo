/**
 * Live preview for `SiteHeader`: a product bar with a three-column Product panel, two plain
 * links, a log-in action and the primary call to action. On a phone frame the links fold
 * into the full-screen sheet behind the menu button.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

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
import { SiteHeader } from "@sdxc/ui/landing";

/** One panel link: a glyph, the label and one line under it. */
interface PanelLink {
	label: string;
	href: string;
	description: string;
	icon: RemixNode;
}

/** The Product group's columns: three titled columns, the shape a mega panel suits. */
const PRODUCT_COLUMNS: { title: string; links: PanelLink[] }[] = [
	{
		title: "Monitor",
		links: [
			{
				label: "Uptime",
				href: "#uptime",
				description: "Probes from 12 regions",
				icon: <GaugeIcon />,
			},
			{
				label: "Cron jobs",
				href: "#cron",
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
				href: "#on-call",
				description: "Rotas that page the right person",
				icon: <BellRingIcon />,
			},
			{
				label: "Teams",
				href: "#teams",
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
				href: "#status",
				description: "On your own domain",
				icon: <GlobeIcon />,
			},
			{
				label: "Changelog",
				href: "#changelog",
				description: "What shipped this month",
				icon: <NewspaperIcon />,
			},
		],
	},
];

/** The source the page shows, matching the markup below. */
const CODE = `<SiteHeader>
	<SiteHeader.Brand>
		<a href="/" aria-label="Beacon home"><BeaconLogo /></a>
	</SiteHeader.Brand>
	<SiteHeader.Nav>
		<SiteHeader.Group>
			<SiteHeader.GroupTrigger>Product</SiteHeader.GroupTrigger>
			<SiteHeader.Panel>
				<SiteHeader.Column>
					<SiteHeader.ColumnTitle>Monitor</SiteHeader.ColumnTitle>
					<SiteHeader.ColumnList>
						<SiteHeader.ColumnLink href="/uptime">
							<SiteHeader.ColumnLinkIcon><GaugeIcon /></SiteHeader.ColumnLinkIcon>
							Uptime
							<SiteHeader.ColumnLinkDescription>Probes from 12 regions</SiteHeader.ColumnLinkDescription>
						</SiteHeader.ColumnLink>
						…
					</SiteHeader.ColumnList>
				</SiteHeader.Column>
				…
				<SiteHeader.PanelFooter href="/features">Browse every feature</SiteHeader.PanelFooter>
			</SiteHeader.Panel>
		</SiteHeader.Group>
		<SiteHeader.Link href="/pricing">Pricing</SiteHeader.Link>
		<SiteHeader.Link href="/docs">Docs</SiteHeader.Link>
	</SiteHeader.Nav>
	<SiteHeader.Actions>
		<SiteHeader.Action href="/login">Log in</SiteHeader.Action>
		<SiteHeader.Action href="/signup" variant="primary">Start free</SiteHeader.Action>
	</SiteHeader.Actions>
</SiteHeader>`;

/**
 * A two-part wordmark: a ring glyph in the brand color beside the name in the heading ink,
 * sized to sit on the bar's center line.
 */
export function BeaconLogo() {
	return () => (
		<span mix={[hstack({ gap: 2, align: "center" })]}>
			<svg width="22" height="22" viewBox="0 0 22 22" fill="none" aria-hidden="true">
				<circle cx="11" cy="11" r="9" stroke="var(--ui-brand-fg)" stroke-width="2.5" />
				<circle cx="11" cy="11" r="3.5" fill="var(--ui-brand-fg)" />
			</svg>
			<span mix={[text("lg"), weight("semibold"), tracking("tight")]}>Beacon</span>
		</span>
	);
}

/** What the preview registry reads: the source to show, and the header to draw. */
export default {
	code: CODE,
	flush: true,
	viewports: true,
	render: () => (
		<SiteHeader>
			<SiteHeader.Brand>
				<a href="#top" aria-label="Beacon home" mix={[fg("neutral.emphasis")]}>
					<BeaconLogo />
				</a>
			</SiteHeader.Brand>
			<SiteHeader.Nav>
				<SiteHeader.Group>
					<SiteHeader.GroupTrigger>Product</SiteHeader.GroupTrigger>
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
						<SiteHeader.PanelFooter href="#features">Browse every feature</SiteHeader.PanelFooter>
					</SiteHeader.Panel>
				</SiteHeader.Group>
				<SiteHeader.Link href="#customers">Customers</SiteHeader.Link>
				<SiteHeader.Link href="#pricing">Pricing</SiteHeader.Link>
				<SiteHeader.Link href="#docs">Docs</SiteHeader.Link>
			</SiteHeader.Nav>
			<SiteHeader.Actions>
				<SiteHeader.Action href="#login">Log in</SiteHeader.Action>
				<SiteHeader.Action href="#signup" variant="primary">
					Start free
				</SiteHeader.Action>
			</SiteHeader.Actions>
		</SiteHeader>
	),
};
