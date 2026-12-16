/**
 * The chrome both signed-in areas wear, the account pages and the admin pages: a top bar
 * with the product's name, a link to the other area and the sign-out form over a row of
 * tabs, then the page's header and its content in one column that lines up with the bar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { bg, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, insBs, shrink, sticky, vstack } from "@sdxc/u/layout";
import { maxIs, mi, minIs, mis, pb, pbs, pi } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { text, truncate, weight } from "@sdxc/u/typography";
import { Badge, Button, Form, HeadingScope, LinkButton, NavLink } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app";

import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** Width the bar's content, the header and the page share, so their edges line up. */
const MEASURE = "52rem";

/** Every area's tabs fit a phone's width, so the row keeps all of them at any size. */
const TABS_ON_PHONES = 4;

/**
 * `id` of the page's `<h1>`. A page whose whole content is one section names it with
 * `aria-labelledby`, so the heading is written once.
 */
export const PAGE_TITLE_ID = "page-title";

export namespace AreaLayout {
	/** A page this one sits under, linked from its trail. */
	export interface Parent {
		label: string;
		href: string;
	}

	/** One page of the area. */
	export interface Tab {
		label: string;
		href: string;
		/** Whether the page being rendered is this one, or sits under it. */
		current: boolean;
	}

	/** The area's bar: who it belongs to, its pages and the ways out. */
	export interface Bar {
		/** The product's name, which links to the area's first page. */
		brand: { label: string; href: string };
		/** Names the area beside the product, for one a person has to tell apart. */
		badge?: string;
		/** Accessible name for the row of tabs. */
		label: string;
		tabs: Tab[];
		/** The other area, when the person may open it. */
		link?: { label: string; href: string };
		logout: string;
	}

	export interface Props {
		/** Text for the `<title>` element. */
		documentTitle: string;
		/** The page's own heading, its one `<h1>`. */
		heading: string;
		/** One sentence under the heading. */
		description?: string;
		/** Controls for the page as a whole, at the end of the heading's row. */
		actions?: RemixNode;
		/** Accessible name for the breadcrumb trail. */
		breadcrumbsLabel: string;
		/** The pages this one is nested under, outermost first; a tab's own page has none. */
		parents: Parent[];
		bar: Bar;
		/** The request's document assets, handed to the document shell. */
		assets: DocumentAssets;
		children: RemixNode;
	}
}

/**
 * Renders the top bar, the tabs and the page frame around a page's content. The header's
 * title is the page's one `<h1>`, so content headings start at level 2, and the sign-out
 * button submits to the logout endpoint, which owns session cleanup.
 */
export default function AreaLayout(handle: Handle<AreaLayout.Props>) {
	return () => {
		let {
			documentTitle,
			heading,
			description,
			actions,
			breadcrumbsLabel,
			parents,
			bar,
			assets,
			children,
		} = handle.props;
		let parent = parents.at(-1);

		return (
			<DocumentLayout assets={assets} title={documentTitle}>
				<header mix={[sticky(), insBs(0), z(10), bg()]}>
					<div
						mix={[hstack({ gap: 2, align: "center" }), maxIs(MEASURE), mi("auto"), pi(4), pbs(3)]}
					>
						<NavLink
							href={bar.brand.href}
							hasBackground
							mix={[minIs(0), truncate(), text("sm"), weight("semibold"), fg("neutral.emphasis")]}
						>
							{bar.brand.label}
						</NavLink>
						{bar.badge && (
							<Badge color="brand" variant="secondary" mix={[shrink(0)]}>
								{bar.badge}
							</Badge>
						)}

						<div mix={[hstack({ gap: 2, align: "center" }), mis("auto"), shrink(0)]}>
							{bar.link && (
								<LinkButton href={bar.link.href} color="neutral" variant="ghost" size="sm">
									{bar.link.label}
								</LinkButton>
							)}

							<Form method="post" action={routes.oidc.logout.action.href()}>
								<Button type="submit" color="neutral" variant="outline" size="sm">
									{bar.logout}
								</Button>
							</Form>
						</div>
					</div>

					<PageHeader.Tabs
						aria-label={bar.label}
						narrow={TABS_ON_PHONES}
						mix={[raw({ paddingInline: `max(1rem, calc((100% - ${MEASURE}) / 2 + 1rem))` })]}
					>
						{bar.tabs.map((tab) => (
							<PageHeader.Tab key={tab.href} href={tab.href} current={tab.current}>
								{tab.label}
							</PageHeader.Tab>
						))}
					</PageHeader.Tabs>
				</header>

				<main mix={[maxIs(MEASURE), mi("auto"), pi(4), pb(8)]}>
					<PageHeader>
						{parent && (
							<>
								<PageHeader.Crumbs aria-label={breadcrumbsLabel}>
									{parents.map((crumb) => (
										<PageHeader.Crumb key={crumb.href} href={crumb.href}>
											{crumb.label}
										</PageHeader.Crumb>
									))}
									<PageHeader.Crumb current>{heading}</PageHeader.Crumb>
								</PageHeader.Crumbs>
								<PageHeader.Parent href={parent.href}>{parent.label}</PageHeader.Parent>
							</>
						)}
						<PageHeader.Title id={PAGE_TITLE_ID} mix={[raw({ overflowWrap: "anywhere" })]}>
							{heading}
						</PageHeader.Title>
						{description && <PageHeader.Description>{description}</PageHeader.Description>}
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
