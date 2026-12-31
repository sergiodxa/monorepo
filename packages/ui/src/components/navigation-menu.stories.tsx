/**
 * A site's main navigation, with panels that open under two of its entries, the current page marked
 * and one entry off, laid out across and down.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { NavigationMenu } from "./navigation-menu.js";

/** The navigation both stories show, laid out along `orientation`. */
function SiteNavigation(handle: Handle<{ orientation: NavigationMenu.Orientation }>) {
	return () => (
		<NavigationMenu aria-label="Primary">
			<NavigationMenu.List orientation={handle.props.orientation}>
				<NavigationMenu.Item>
					<NavigationMenu.Trigger>Products</NavigationMenu.Trigger>
					<NavigationMenu.Content size="wide">
						<NavigationMenu.ContentGrid>
							<NavigationMenu.ContentColumn>
								<NavigationMenu.Link href="/products/uptime">Uptime monitoring</NavigationMenu.Link>
								<NavigationMenu.Link href="/products/status">Status pages</NavigationMenu.Link>
								<NavigationMenu.Link href="/products/alerts">On-call alerting</NavigationMenu.Link>
							</NavigationMenu.ContentColumn>
							<NavigationMenu.ContentColumn>
								<NavigationMenu.Link href="/products/auth">Hosted auth</NavigationMenu.Link>
								<NavigationMenu.Link href="/products/analytics">Analytics</NavigationMenu.Link>
								<NavigationMenu.Link href="/products/changelog">
									Changelog hosting
								</NavigationMenu.Link>
							</NavigationMenu.ContentColumn>
						</NavigationMenu.ContentGrid>
					</NavigationMenu.Content>
				</NavigationMenu.Item>
				<NavigationMenu.Item>
					<NavigationMenu.Trigger>Developers</NavigationMenu.Trigger>
					<NavigationMenu.Content>
						<NavigationMenu.ContentList>
							<NavigationMenu.Link href="/docs">Documentation</NavigationMenu.Link>
							<NavigationMenu.Link href="/components">Component catalogue</NavigationMenu.Link>
							<NavigationMenu.Link href="/packages">Packages</NavigationMenu.Link>
						</NavigationMenu.ContentList>
					</NavigationMenu.Content>
				</NavigationMenu.Item>
				<NavigationMenu.Item>
					<NavigationMenu.Link href="/pricing" aria-current="page">
						Pricing
					</NavigationMenu.Link>
				</NavigationMenu.Item>
				<NavigationMenu.Item>
					<NavigationMenu.Trigger aria-disabled="true">Enterprise</NavigationMenu.Trigger>
					<NavigationMenu.Content>
						<NavigationMenu.ContentList>
							<NavigationMenu.Link href="/enterprise">Talk to sales</NavigationMenu.Link>
						</NavigationMenu.ContentList>
					</NavigationMenu.Content>
				</NavigationMenu.Item>
			</NavigationMenu.List>
		</NavigationMenu>
	);
}

export default {
	horizontal: () => <SiteNavigation orientation="horizontal" />,
	vertical: () => (
		<div mix={css({ maxInlineSize: "14rem" })}>
			<SiteNavigation orientation="vertical" />
		</div>
	),
	open: () => (
		<div data-story-press="button">
			<SiteNavigation orientation="horizontal" />
		</div>
	),
} satisfies Stories;
