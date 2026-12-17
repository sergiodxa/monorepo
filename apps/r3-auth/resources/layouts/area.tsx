/**
 * The frame both signed-in areas wear, the account pages and the admin pages: a sidebar with
 * the area's pages, the way to the other area and the signed-in person's menu, beside the
 * page's trail, header and content. The sidebar is a sheet behind a menu button on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import { ArrowLeftIcon, KeyRoundIcon, LogOutIcon } from "@sdxc/icons";
import { bg, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { flexWrap, hstack, shrink, vstack } from "@sdxc/u/layout";
import { overflow } from "@sdxc/u/overflow";
import { maxIs, mbs, mi, minIs, mis, pb, pbs } from "@sdxc/u/size";
import { text, truncate } from "@sdxc/u/typography";
import { Avatar, Breadcrumbs, Form, HeadingScope, Link, LinkButton, Menu } from "@sdxc/ui";
import { AppShell, PageHeader } from "@sdxc/ui/app";

import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/** Width the header and the page share, so a form or a list keeps a readable line. */
const MEASURE = "52rem";

/** A page too narrow for its whole trail, which keeps the last two steps of it. */
const NARROW_PAGE = "@media (max-width: 40rem)";

/** Edge of the sidebar's glyphs, the size a row's icon slot holds. */
const ICON_SIZE = 16;

/** The `id` the person's own menu answers to, which its trigger names. */
const VIEWER_MENU_ID = "viewer-menu";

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

	/** One page of the area, as a row of the sidebar. */
	export interface Item {
		label: string;
		href: string;
		icon: RemixNode;
		/** Whether the page being rendered is this one, or sits under it. */
		current?: boolean;
		/** How many things there need the person, marked in red; zero marks none. */
		count?: number;
		/** What the count means, for a screen reader. */
		countLabel?: string;
		/** Set on a page that leads off this site, so the browser loads it whole. */
		"data-rmx-document"?: "";
	}

	/** The area's own part of the sidebar: its name, its pages and the way to the other area. */
	export interface Area {
		/** The product's name, at the head of the sidebar. */
		brand: string;
		/** The area's name, under the product's and first in every trail. */
		name: string;
		/** The area's first page, where its name in the trail leads. */
		href: string;
		/** Accessible name for the sidebar and its links. */
		label: string;
		items: Item[];
		/** The other area, when the person may open it. */
		other?: Item;
	}

	/** The part of the sidebar both areas share. */
	export interface Shell {
		/** Whether this browser left the sidebar as a rail of icons. */
		collapsed: boolean;
		/** The way back to the app that sent the person here, or `null` when none did. */
		back: { label: string; href: string } | null;
		/** The signed-in person, as the foot of the sidebar shows them. */
		viewer: { name: string; email: string; avatar: string; letter: string };
		skip: string;
		open: string;
		close: string;
		collapse: string;
		/** Names the person's menu and the row that opens it. */
		menu: string;
		logout: string;
		/** The legal documents, named and linked under every page. */
		legal: { label: string; privacy: string; terms: string };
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
		/** The pages this one is nested under, outermost first; a sidebar page has none. */
		parents: Parent[];
		area: Area;
		shell: Shell;
		/** The request's document assets, handed to the document shell. */
		assets: DocumentAssets;
		children: RemixNode;
	}
}

/**
 * Renders the sidebar, the trail and the page frame around a page's content. The header's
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
			area,
			shell,
			assets,
			children,
		} = handle.props;
		let { viewer } = shell;

		return (
			<DocumentLayout assets={assets} title={documentTitle}>
				<AppShell collapsed={shell.collapsed} mix={[bg("var(--auth-frame-bg)")]}>
					<AppShell.Skip>{shell.skip}</AppShell.Skip>
					<AppShell.Sidebar aria-label={area.label}>
						<AppShell.SidebarHeader closeLabel={shell.close}>
							<AppShell.Identity
								avatar={
									<span
										mix={[
											raw({
												display: "grid",
												placeItems: "center",
												inlineSize: "100%",
												blockSize: "100%",
											}),
											bg("brand.solid"),
											fg("brand.on-solid"),
										]}
									>
										<KeyRoundIcon size={14} />
									</span>
								}
								name={area.brand}
								detail={area.name}
							/>
						</AppShell.SidebarHeader>

						<AppShell.Nav aria-label={area.label}>
							<AppShell.Group>
								{area.items.map((item) => (
									<AppShell.Item key={item.href} countTone="danger" {...item} />
								))}
							</AppShell.Group>
							{area.other && (
								<AppShell.Group mix={[mbs("auto")]}>
									<AppShell.Item {...area.other} />
								</AppShell.Group>
							)}
						</AppShell.Nav>

						<AppShell.SidebarFooter>
							<AppShell.Identity
								avatar={
									<Avatar size="sm">
										<Avatar.Image src={viewer.avatar} alt="" />
										<Avatar.Fallback>{viewer.letter}</Avatar.Fallback>
									</Avatar>
								}
								name={viewer.name}
								detail={viewer.email}
								commandfor={VIEWER_MENU_ID}
								command="toggle-popover"
								aria-label={shell.menu}
							/>
							<Menu id={VIEWER_MENU_ID} placement="top-start" aria-label={shell.menu}>
								<Form method="post" action={routes.oidc.logout.action.href()}>
									<Menu.Item type="submit">
										<LogOutIcon size={ICON_SIZE} />
										{shell.logout}
									</Menu.Item>
								</Form>
							</Menu>
						</AppShell.SidebarFooter>
					</AppShell.Sidebar>

					<AppShell.Content mix={[bg("var(--auth-page-bg)")]}>
						<AppShell.Topbar
							menuLabel={shell.open}
							collapseLabel={shell.collapse}
							mix={[bg("var(--auth-page-bg)")]}
						>
							<Breadcrumbs aria-label={breadcrumbsLabel} mix={[minIs(0), overflow("hidden")]}>
								<Breadcrumbs.List
									mix={[minIs(0), raw({ whiteSpace: "nowrap", flexWrap: "nowrap" })]}
								>
									{[{ label: area.name, href: area.href }, ...parents].map((crumb) => (
										<Breadcrumbs.Item
											key={crumb.href}
											mix={[
												shrink(0),
												raw({ [NARROW_PAGE]: { "&:nth-last-child(n + 3)": { display: "none" } } }),
											]}
										>
											<Breadcrumbs.Link href={crumb.href}>{crumb.label}</Breadcrumbs.Link>
										</Breadcrumbs.Item>
									))}
									<Breadcrumbs.Item mix={[minIs(0)]}>
										<Breadcrumbs.Current mix={[minIs(0), raw({ display: "block" }), truncate()]}>
											{heading}
										</Breadcrumbs.Current>
									</Breadcrumbs.Item>
								</Breadcrumbs.List>
							</Breadcrumbs>
							{shell.back && (
								<LinkButton
									href={shell.back.href}
									color="neutral"
									variant="surface"
									size="sm"
									data-rmx-document=""
									mix={[mis("auto"), maxIs("14rem"), shrink(0)]}
								>
									<ArrowLeftIcon size={ICON_SIZE} aria-hidden="true" />
									<span mix={[truncate()]}>{shell.back.label}</span>
								</LinkButton>
							)}
						</AppShell.Topbar>

						<AppShell.Main>
							<div mix={[maxIs(MEASURE), mi("auto"), pb(4)]}>
								<PageHeader>
									<PageHeader.Title id={PAGE_TITLE_ID} mix={[raw({ overflowWrap: "anywhere" })]}>
										{heading}
									</PageHeader.Title>
									{description && <PageHeader.Description>{description}</PageHeader.Description>}
									{actions && <PageHeader.Actions>{actions}</PageHeader.Actions>}
								</PageHeader>

								<div mix={[vstack({ gap: 8, align: "stretch" }), pbs(2)]}>
									<HeadingScope level={2}>{children}</HeadingScope>
								</div>

								<nav
									aria-label={shell.legal.label}
									mix={[hstack({ gap: 4 }), flexWrap("wrap"), pbs(12), text("sm")]}
								>
									<Link href={routes.legal.privacy.href()} color="neutral">
										{shell.legal.privacy}
									</Link>
									<Link href={routes.legal.terms.href()} color="neutral">
										{shell.legal.terms}
									</Link>
								</nav>
							</div>
						</AppShell.Main>
					</AppShell.Content>
				</AppShell>
			</DocumentLayout>
		);
	};
}
