/**
 * The CMS frame: the app shell's sidebar (the site, the CMS's screens grouped by task with the
 * moderation queues counted, the author at the foot), a top bar with the command palette and
 * keyboard help, and the one toast stack every screen's writes report through.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle, RemixNode } from "remix/component";

import {
	BookAIcon,
	BookOpenIcon,
	BookmarkIcon,
	ExternalLinkIcon,
	FileTextIcon,
	GraduationCapIcon,
	HashIcon,
	KeyboardIcon,
	LayoutDashboardIcon,
	LightbulbIcon,
	MessageCircleIcon,
	MessagesSquareIcon,
	PackageIcon,
	PlusIcon,
	SignpostIcon,
	StickyNoteIcon,
	UsersIcon,
} from "@sdxc/icons";
import { grow, hstack, justify } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { font } from "@sdxc/u/typography";
import { Avatar, Button, Menu } from "@sdxc/ui";
import { AppShell, readAppShellCookie } from "@sdxc/ui/app/app-shell";
import { CommandPalette } from "@sdxc/ui/app/command-palette";
import { KeyboardHelp } from "@sdxc/ui/app/keyboard-help";
import { Toasts } from "@sdxc/ui/app/toasts";
import { menuKeys } from "@sdxc/ui/mixins";
import { generateUUID } from "@sdxc/uuid/v4";
import { Auth } from "remix/middleware/auth";

import type { CMSShellData } from "~/app/http/middleware/cms-shell";
import type { CMSToast } from "~/app/http/toast";

import { currentRequest } from "~/app/http/current-request";
import { getAuthUser } from "~/app/http/middleware/auth";
import { readCMSShell } from "~/app/http/middleware/cms-shell";
import { getEnv } from "~/app/http/middleware/env";
import { readToast } from "~/app/http/toast";
import { accountPortalUrl } from "~/app/services/account-portal";
import { PROFILE } from "~/config/profile";
import DocumentLayout from "~/resources/layouts/document";
import routes from "~/routes/web";

/**
 * Shared types used by the CMS page layout.
 */
export namespace CMSLayout {
	/**
	 * Inputs for rendering a CMS page inside the shell.
	 */
	export interface Props {
		title: string;
		/** The screen's list address, which marks its sidebar row on that list and every page under it. */
		activePath?: string;
		children: RemixNode;
		/** The request's document assets, which the renderer hands every view. */
		assets: DocumentAssets;
		/** A toast this render reports itself, shown after the one the last write flashed. */
		toast?: CMSToast;
	}
}

/** Types of the frame a CMS page draws around its content. */
export namespace CMSFrame {
	/** The signed-in author, as the sidebar's foot shows them. */
	export interface Viewer {
		name: string;
		email: string;
		avatar: string;
		/** Their own account at the identity provider, or `null` when there is no way back from it. */
		accountHref: string | null;
	}

	/** Everything the frame shows, so it draws the same with sample data as in a request. */
	export interface Props {
		title: string;
		activePath?: string | undefined;
		children: RemixNode;
		assets: DocumentAssets;
		/** Whether the author left the sidebar folded to its icons. */
		collapsed: boolean;
		/** The size of each queue the sidebar counts, or `null` to draw it without counts. */
		counts: CMSShellData | null;
		/** `null` leaves the sidebar's foot out. */
		viewer: Viewer | null;
		toasts: Array<{ id: string } & CMSToast>;
	}
}

/** One sidebar destination, which the command palette also lists. */
interface Destination {
	href: string;
	label: string;
	icon: RemixNode;
	/** The `g`+letter sequence that jumps here. */
	shortcut: string;
	/** Items waiting in this screen's queue, drawn as a count. */
	count?: number;
	countLabel?: string;
}

/** The command palette's dialog id, which the top bar's trigger names. */
const PALETTE_ID = "cms-palette";

/** The keyboard help sheet's dialog id, which the top bar's button names. */
const HELP_ID = "cms-keys";

/** Every string the shell shows or announces. */
const SHELL_LABELS = {
	nav: "CMS",
	skip: "Skip to content",
	menu: "Open navigation",
	close: "Close navigation",
	collapse: "Collapse sidebar",
};

/** The writing screens, in the order the author reaches for them. */
const WRITE: Destination[] = [
	{
		href: routes.cms.articles.index.href(),
		label: "Articles",
		icon: <FileTextIcon />,
		shortcut: "g a",
	},
	{
		href: routes.cms.tutorials.index.href(),
		label: "Tutorials",
		icon: <GraduationCapIcon />,
		shortcut: "g t",
	},
	{
		href: routes.cms.notes.index.href(),
		label: "Notes",
		icon: <StickyNoteIcon />,
		shortcut: "g n",
	},
	{ href: routes.cms.tils.index.href(), label: "TILs", icon: <LightbulbIcon />, shortcut: "g l" },
];

/**
 * Everything the CMS creates, in the palette's Create group and the dashboard's New menu:
 * `label` names the command, `kind` names the item inside a "New" menu, and `group` splits
 * writing from the library and the site.
 */
export const CMS_CREATE = [
	{ href: routes.cms.articles.new.href(), label: "New article", kind: "Article", group: "write" },
	{
		href: routes.cms.tutorials.new.href(),
		label: "New tutorial",
		kind: "Tutorial",
		group: "write",
	},
	{ href: routes.cms.notes.new.href(), label: "New note", kind: "Note", group: "write" },
	{ href: routes.cms.tils.new.href(), label: "New TIL", kind: "TIL", group: "write" },
	{
		href: routes.cms.bookmarks.new.href(),
		label: "New bookmark",
		kind: "Bookmark",
		group: "library",
	},
	{
		href: routes.cms.glossary.new.href(),
		label: "New glossary term",
		kind: "Glossary term",
		group: "library",
	},
	{ href: routes.cms.topics.new.href(), label: "New topic", kind: "Topic", group: "library" },
	{ href: routes.cms.redirects.new.href(), label: "New redirect", kind: "Redirect", group: "site" },
] as const;

/**
 * The stories screen and the ones that keep the library and the site in order, with each
 * queue counted: characters to review, flagged bookmarks, waiting comments and
 * mentions.
 */
function libraryAndSite(counts: CMSShellData | null): {
	stories: Destination;
	library: Destination[];
	site: Destination[];
} {
	let flags = counts?.openBookmarkFlags ?? 0;
	let mentions = counts?.pendingWebmentions ?? 0;
	let characters = counts?.charactersToReview ?? 0;
	let comments = counts?.pendingComments ?? 0;

	return {
		stories: {
			href: routes.cms.stories.index.href(),
			label: "Stories",
			icon: <BookOpenIcon />,
			shortcut: "g s",
			count: characters || undefined,
			countLabel: `${characters} ${characters === 1 ? "character" : "characters"} to review`,
		},
		library: [
			{
				href: routes.cms.bookmarks.index.href(),
				label: "Bookmarks",
				icon: <BookmarkIcon />,
				shortcut: "g b",
				count: flags || undefined,
				countLabel: `${flags} to review`,
			},
			{
				href: routes.cms.glossary.index.href(),
				label: "Glossary",
				icon: <BookAIcon />,
				shortcut: "g y",
			},
			{
				href: routes.cms.releases.index.href(),
				label: "Releases",
				icon: <PackageIcon />,
				shortcut: "g e",
			},
			{
				href: routes.cms.topics.index.href(),
				label: "Topics",
				icon: <HashIcon />,
				shortcut: "g o",
			},
		],
		site: [
			{
				href: routes.cms.comments.index.href(),
				label: "Comments",
				icon: <MessageCircleIcon />,
				shortcut: "g c",
				count: comments || undefined,
				countLabel: `${comments} waiting`,
			},
			{
				href: routes.cms.webmentions.index.href(),
				label: "Webmentions",
				icon: <MessagesSquareIcon />,
				shortcut: "g w",
				count: mentions || undefined,
				countLabel: `${mentions} waiting`,
			},
			{
				href: routes.cms.redirects.index.href(),
				label: "Redirects",
				icon: <SignpostIcon />,
				shortcut: "g r",
			},
			{
				href: routes.cms.users.index.href(),
				label: "Users",
				icon: <UsersIcon />,
				shortcut: "g u",
			},
		],
	};
}

/**
 * Wraps a CMS screen in the app shell, reading what the shell shows from the request. The
 * sidebar's collapsed state comes from its cookie, so the first paint is the width the author
 * left it; the toasts are the flash the last write left, then any the screen reports itself.
 */
export function CMSLayout(handle: Handle<CMSLayout.Props>) {
	return () => {
		let { activePath, assets, children, title, toast } = handle.props;
		let context = currentRequest();
		let user = context?.has(Auth) ? getAuthUser() : null;
		let toasts = [readToast(), toast]
			.filter((entry): entry is CMSToast => entry != null)
			.map((entry) => ({ id: generateUUID(), ...entry }));

		return (
			<CMSFrame
				title={title}
				activePath={activePath}
				assets={assets}
				collapsed={readAppShellCookie(context?.request.headers.get("Cookie") ?? null)}
				counts={readCMSShell()}
				viewer={
					user && {
						name: user.display_name,
						email: user.email,
						avatar: user.avatar,
						accountHref:
							context &&
							accountPortalUrl(
								getEnv("CLIENT_ID"),
								new URL(routes.cms.dashboard.href(), context.url),
							),
					}
				}
				toasts={toasts}
			>
				{children}
			</CMSFrame>
		);
	};
}

/** The shell itself: sidebar, top bar, command palette, keyboard help and toasts. */
export function CMSFrame(handle: Handle<CMSFrame.Props>) {
	return () => {
		let { activePath, assets, children, collapsed, counts, title, toasts, viewer } = handle.props;
		let dashboard: Destination = {
			href: routes.cms.dashboard.href(),
			label: "Dashboard",
			icon: <LayoutDashboardIcon />,
			shortcut: "g d",
		};
		let { stories, library, site } = libraryAndSite(counts);
		let write = [...WRITE, stories];

		/** A row is current on its own list and on the forms under it. */
		let isCurrent = (href: string) =>
			activePath !== undefined &&
			(activePath === href || (href !== dashboard.href && activePath.startsWith(`${href}/`)));

		let items = (list: Destination[]) =>
			list.map((item) => (
				<AppShell.Item
					key={item.href}
					href={item.href}
					label={item.label}
					icon={item.icon}
					current={isCurrent(item.href)}
					count={item.count}
					countTone="brand"
					countLabel={item.count === undefined ? undefined : item.countLabel}
				/>
			));

		return (
			<DocumentLayout assets={assets} title={`${title} · CMS`} bodyMix={[m(0), font("sans")]}>
				<AppShell id="cms-shell" collapsed={collapsed}>
					<AppShell.Skip>{SHELL_LABELS.skip}</AppShell.Skip>
					<AppShell.Sidebar aria-label={SHELL_LABELS.nav}>
						<AppShell.SidebarHeader closeLabel={SHELL_LABELS.close}>
							<AppShell.Identity
								avatar={
									<Avatar>
										<Avatar.Image src={routes.wellKnown.avatar.href()} alt="" />
										<Avatar.Fallback>SX</Avatar.Fallback>
									</Avatar>
								}
								name={new URL(PROFILE.canonical.origin).host}
								detail="CMS"
								chevron={false}
								disabled
							/>
						</AppShell.SidebarHeader>
						<AppShell.Nav aria-label={SHELL_LABELS.nav}>
							<AppShell.Group>{items([dashboard])}</AppShell.Group>
							<AppShell.Group title="Write">{items(write)}</AppShell.Group>
							<AppShell.Group title="Library">{items(library)}</AppShell.Group>
							<AppShell.Group title="Site">{items(site)}</AppShell.Group>
						</AppShell.Nav>
						{viewer === null ? null : (
							<AppShell.SidebarFooter>
								<AppShell.Identity
									avatar={
										<Avatar>
											<Avatar.Image src={viewer.avatar} alt="" />
											<Avatar.Fallback>{viewer.name.slice(0, 2)}</Avatar.Fallback>
										</Avatar>
									}
									name={viewer.name}
									detail={viewer.email}
									commandfor="cms-user-menu"
									command="toggle-popover"
									aria-label="Account"
								/>
								<Menu
									id="cms-user-menu"
									placement="top-start"
									aria-label="Account"
									mix={[menuKeys()]}
								>
									<Menu.Item href={routes.feed.href()}>View the site</Menu.Item>
									{viewer.accountHref && (
										<Menu.Item href={viewer.accountHref}>Manage account</Menu.Item>
									)}
									<Menu.Item href={routes.auth.logout.index.href()}>Sign out</Menu.Item>
								</Menu>
							</AppShell.SidebarFooter>
						)}
					</AppShell.Sidebar>
					<AppShell.Content>
						<AppShell.Topbar menuLabel={SHELL_LABELS.menu} collapseLabel={SHELL_LABELS.collapse}>
							<div mix={[hstack({ gap: 2 }), grow(), justify("end")]}>
								<CommandPalette.Trigger for={PALETTE_ID}>Search or jump to…</CommandPalette.Trigger>
								<Button
									variant="ghost"
									color="neutral"
									size="sm"
									commandfor={HELP_ID}
									command="show-modal"
									aria-label="Keyboard shortcuts"
								>
									<KeyboardIcon size={16} aria-hidden="true" />
								</Button>
							</div>
						</AppShell.Topbar>
						<AppShell.Main>
							{children}
							<Toasts
								labels={{ region: "Notifications", dismiss: "Dismiss" }}
								initial={toasts.map(({ id, color, message }) => ({ id, color, title: message }))}
							/>
							<CommandPalette
								id={PALETTE_ID}
								remember="blog-cms:palette"
								labels={{
									title: "Command palette",
									open: "Open command palette",
									placeholder: "Search screens and commands…",
									results: "Results",
									back: "Back",
									close: "Close",
								}}
							>
								<CommandPalette.List>
									<CommandPalette.Recent>Recent</CommandPalette.Recent>
									<CommandPalette.Group>
										<CommandPalette.GroupHeading>Go to</CommandPalette.GroupHeading>
										{[dashboard, ...write, ...library, ...site].map((item) => (
											<CommandPalette.Item
												key={item.href}
												id={`go:${item.href}`}
												label={item.label}
												href={item.href}
												shortcut={item.shortcut}
											>
												<CommandPalette.ItemIcon>{item.icon}</CommandPalette.ItemIcon>
												<CommandPalette.ItemTitle>{item.label}</CommandPalette.ItemTitle>
											</CommandPalette.Item>
										))}
										<CommandPalette.Item
											id="go:site"
											label="View the site"
											href={routes.feed.href()}
										>
											<CommandPalette.ItemIcon>
												<ExternalLinkIcon />
											</CommandPalette.ItemIcon>
											<CommandPalette.ItemTitle>View the site</CommandPalette.ItemTitle>
										</CommandPalette.Item>
									</CommandPalette.Group>
									<CommandPalette.Group>
										<CommandPalette.GroupHeading>Create</CommandPalette.GroupHeading>
										{CMS_CREATE.map((item) => (
											<CommandPalette.Item
												key={item.href}
												id={`create:${item.href}`}
												label={item.label}
												href={item.href}
											>
												<CommandPalette.ItemIcon>
													<PlusIcon />
												</CommandPalette.ItemIcon>
												<CommandPalette.ItemTitle>{item.label}</CommandPalette.ItemTitle>
											</CommandPalette.Item>
										))}
									</CommandPalette.Group>
								</CommandPalette.List>
								<CommandPalette.Empty>
									<CommandPalette.EmptyTitle>
										No matches <CommandPalette.Query />
									</CommandPalette.EmptyTitle>
									<CommandPalette.EmptyHint>
										Try a screen's name, such as Articles or Redirects.
									</CommandPalette.EmptyHint>
								</CommandPalette.Empty>
							</CommandPalette>
							<KeyboardHelp
								id={HELP_ID}
								labels={{
									title: "Keyboard shortcuts",
									description: "Every key this screen answers.",
									close: "Close",
									or: "or",
									open: "Show keyboard shortcuts",
									general: "General",
									other: "Other",
								}}
							/>
						</AppShell.Main>
					</AppShell.Content>
				</AppShell>
			</DocumentLayout>
		);
	};
}
