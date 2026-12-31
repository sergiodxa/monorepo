/**
 * Navigation links with the current page marked: underlined in a site header, and filled in a
 * settings sidebar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { bg, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { flexWrap, hstack, vstack } from "@sdxc/u/layout";
import { maxIs, pb, pi } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";

import { NavLink } from "./nav-link.js";

/** The settings pages, with Billing as the one on screen. */
const PAGES = [
	{ href: "/settings/profile", label: "Profile", current: false },
	{ href: "/settings/billing", label: "Billing", current: true },
	{ href: "/settings/members", label: "Members", current: false },
	{ href: "/settings/webhooks", label: "Webhooks", current: false },
];

export default {
	siteHeader: () => (
		<nav aria-label="Site" mix={[hstack({ gap: 4, align: "center" }), flexWrap()]}>
			<NavLink href="/">Home</NavLink>
			<NavLink href="/docs">Guides</NavLink>
			<NavLink href="/components" aria-current="page">
				Components
			</NavLink>
			<NavLink href="/showcase">Showcase</NavLink>
		</nav>
	),
	settingsSidebar: () => (
		<nav aria-label="Settings" mix={[vstack({ gap: 1, align: "stretch" }), maxIs("12rem")]}>
			{PAGES.map((page) => (
				<NavLink
					key={page.href}
					href={page.href}
					hasBackground
					aria-current={page.current ? "page" : undefined}
					mix={[
						pi(3),
						pb(2),
						rounded("md"),
						text("sm"),
						fg("neutral.emphasis"),
						when('&[aria-current="page"]', bg("brand.tint")),
					]}
				>
					{page.label}
				</NavLink>
			))}
		</nav>
	),
} satisfies Stories;
