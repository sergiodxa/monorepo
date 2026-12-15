/**
 * The chrome every signed-in account page wears: a top bar with the product's name, the
 * admin link and the sign-out form over a row of tabs, one per account page, then the
 * page's header and its content in one column that lines up with the bar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, insBs, sticky, vstack } from "@sdxc/u/layout";
import { maxIs, mi, minIs, mis, pb, pbs, pi } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { text, truncate, weight } from "@sdxc/u/typography";
import { Button, Form, HeadingScope, LinkButton, NavLink } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app";

import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** Width the bar's content, the header and the page share, so their edges line up. */
const MEASURE = "52rem";

/** Every tab fits a phone's width, so the row keeps all of them at any size. */
const TABS_ON_PHONES = 4;

/**
 * `id` of the page's `<h1>`. A page whose whole content is one section names it with
 * `aria-labelledby`, so the heading is written once.
 */
export const PAGE_TITLE_ID = "page-title";

export namespace AccountLayout {
	/** Which tab is the page currently being rendered. */
	export type Page = "profile" | "sessions" | "grants" | "passkeys";

	/** The page a nested page returns to. */
	export interface Parent {
		label: string;
		href: string;
	}

	/** Copy for the top bar and its tabs, translated by the controller that renders it. */
	export interface Nav {
		/** The product's name, which links to the account's first page. */
		brand: string;
		/** Accessible name for the row of tabs. */
		label: string;
		profile: string;
		sessions: string;
		grants: string;
		passkeys: string;
		/** Label of the link to the admin area, offered only to an admin. */
		admin: string;
		logout: string;
	}

	export interface Props {
		/** Text for the `<title>` element. */
		documentTitle: string;
		/** The page's own heading, its one `<h1>`. */
		heading: string;
		/** One sentence under the heading. */
		description: string;
		/** Controls for the page as a whole, at the end of the heading's row. */
		actions?: RemixNode;
		/** Accessible name for the breadcrumb trail. */
		breadcrumbsLabel: string;
		/** Where a page below a tab returns to; a tab's own page has none. */
		parent?: Parent;
		/** Which tab this page is under, so exactly one is marked current. */
		current: Page;
		/** Whether to offer the link into the admin area. */
		isAdmin: boolean;
		nav: Nav;
		/** The request's document assets, handed to the document shell. */
		assets: DocumentAssets;
		children: RemixNode;
	}
}

/**
 * Renders the top bar, the tabs and the page frame around an account page's content. The
 * header's title is the page's one `<h1>`, so content headings start at level 2, and the
 * sign-out button submits to the logout endpoint, which owns session cleanup.
 */
export default function AccountLayout(handle: Handle<AccountLayout.Props>) {
	return () => {
		let {
			documentTitle,
			heading,
			description,
			actions,
			breadcrumbsLabel,
			parent,
			current,
			isAdmin,
			nav,
			assets,
			children,
		} = handle.props;

		return (
			<DocumentLayout assets={assets} title={documentTitle}>
				<header mix={[sticky(), insBs(0), z(10), bg()]}>
					<div
						mix={[hstack({ gap: 2, align: "center" }), maxIs(MEASURE), mi("auto"), pi(4), pbs(3)]}
					>
						<NavLink
							href={routes.account.profile.href()}
							hasBackground
							mix={[minIs(0), truncate(), text("sm"), weight("semibold"), fg("neutral.emphasis")]}
						>
							{nav.brand}
						</NavLink>

						<div mix={[hstack({ gap: 2, align: "center" }), mis("auto")]}>
							{isAdmin && (
								<LinkButton
									href={routes.admin.dashboard.href()}
									color="neutral"
									variant="ghost"
									size="sm"
								>
									{nav.admin}
								</LinkButton>
							)}

							<Form method="post" action={routes.oidc.logout.action.href()}>
								<Button type="submit" color="neutral" variant="outline" size="sm">
									{nav.logout}
								</Button>
							</Form>
						</div>
					</div>

					<PageHeader.Tabs
						aria-label={nav.label}
						narrow={TABS_ON_PHONES}
						mix={[raw({ paddingInline: `max(1rem, calc((100% - ${MEASURE}) / 2 + 1rem))` })]}
					>
						<PageHeader.Tab href={routes.account.profile.href()} current={current === "profile"}>
							{nav.profile}
						</PageHeader.Tab>
						<PageHeader.Tab
							href={routes.account.sessions.index.href()}
							current={current === "sessions"}
						>
							{nav.sessions}
						</PageHeader.Tab>
						<PageHeader.Tab
							href={routes.account.grants.index.href()}
							current={current === "grants"}
						>
							{nav.grants}
						</PageHeader.Tab>
						<PageHeader.Tab
							href={routes.account.passkeys.index.href()}
							current={current === "passkeys"}
						>
							{nav.passkeys}
						</PageHeader.Tab>
					</PageHeader.Tabs>
				</header>

				<main mix={[maxIs(MEASURE), mi("auto"), pi(4), pb(8)]}>
					<PageHeader>
						{parent && (
							<>
								<PageHeader.Crumbs aria-label={breadcrumbsLabel}>
									<PageHeader.Crumb href={parent.href}>{parent.label}</PageHeader.Crumb>
									<PageHeader.Crumb current>{heading}</PageHeader.Crumb>
								</PageHeader.Crumbs>
								<PageHeader.Parent href={parent.href}>{parent.label}</PageHeader.Parent>
							</>
						)}
						<PageHeader.Title id={PAGE_TITLE_ID}>{heading}</PageHeader.Title>
						<PageHeader.Description>{description}</PageHeader.Description>
						{actions && <PageHeader.Actions>{actions}</PageHeader.Actions>}
					</PageHeader>

					<div mix={[vstack({ gap: 8, align: "stretch" }), pbs(2)]}>
						<HeadingScope level={2}>{children}</HeadingScope>
					</div>
				</main>
			</DocumentLayout>
		);
	};
}
