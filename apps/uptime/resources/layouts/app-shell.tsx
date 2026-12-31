/**
 * Signed-in app shell: the sidebar (team switcher, nav by task, the person at the foot), the
 * screen's page header and the one toast stack, around what every `/app/:team/*` page composes.
 * The sidebar's collapsed state comes from its cookie, so the first paint is the width it was left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";
import type { getContext as GetContext } from "remix/middleware/async-context";

import {
	ActivityIcon,
	BellIcon,
	BookOpenIcon,
	CheckIcon,
	ClockIcon,
	FileSpreadsheetIcon,
	FileTextIcon,
	GlobeIcon,
	RotateCcwClockIcon,
	KeyboardIcon,
	KeyIcon,
	MonitorCogIcon,
	NetworkIcon,
	PlusIcon,
	SettingsIcon,
	UserIcon,
	UsersIcon,
	WorkflowIcon,
	WrenchIcon,
} from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { raw } from "@sdxc/u/general";
import { grow, hstack, justify } from "@sdxc/u/layout";
import { truncate } from "@sdxc/u/typography";
import { Breadcrumbs, Button, Menu } from "@sdxc/ui";
import { AppShell as Shell, readAppShellCookie } from "@sdxc/ui/app/app-shell";
import { CommandPalette } from "@sdxc/ui/app/command-palette";
import { KeyboardHelp } from "@sdxc/ui/app/keyboard-help";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { Toasts } from "@sdxc/ui/app/toasts";
import { menuKeys } from "@sdxc/ui/mixins";
import { generateUUID } from "@sdxc/uuid/v4";
import * as s from "remix/data-schema";
import { getContext } from "remix/middleware/async-context";
import { Session } from "remix/session";

import type { AppShellData } from "~/app/http/middleware/app-shell-data";

import { withPrefix } from "~/app/services/prefixed-translate";
import { visitReaches } from "~/app/services/support/reach";
import { getVisitedViewer } from "~/app/services/support/visited-viewer";
import { teamLogoUrl } from "~/app/services/team-logo";
import Avatar from "~/resources/components/avatar";
import BillingBanner from "~/resources/components/billing-banner";
import Logo from "~/resources/components/logo";
import routes from "~/routes/web";

export namespace AppShell {
	export interface Props {
		team: { id: string; slug: string; name: string; logo: string | null };
		teams: Array<{ id: string; slug: string; name: string; logo: string | null }>;
		viewer: { name: string; email: string; avatar: string };
		isAdmin: boolean;
		intl: ReturnType<typeof GetContext>["intl"];
		/** The screen's title, drawn as the page header's heading and the trail's last step. */
		heading: string;
		/** The trail from the dashboard down to, and excluding, this screen. */
		breadcrumbs?: Array<{ label: string; href?: string }>;
		/** The request path, which marks the nav row for this screen and its children. */
		currentPath?: string;
		/** Secondary actions, drawn before {@link AppShell.Props.primaryAction}. */
		actions?: RemixNode;
		/** The screen's one primary action, drawn last in the header. */
		primaryAction?: RemixNode;
		/** An overflow menu's trigger and menu, drawn before the secondary actions. */
		overflow?: RemixNode;
		/** One line under the title. */
		description?: RemixNode;
		/** A badge after the title, such as a monitor's status. */
		status?: RemixNode;
		/** Views of one record, each a URL. */
		tabs?: Array<{ href: string; label: string; count?: number; current?: boolean }>;
		/** The tabs landmark's name, required whenever {@link AppShell.Props.tabs} is set. */
		tabsLabel?: string;
		/** A notice above the screen that needs resolving, such as a billing problem. */
		banner?: RemixNode;
		/**
		 * The attention counts and billing state; read from `ctx.shell` when unset, and `null`
		 * draws the shell without them.
		 */
		data?: AppShellData | null;
		/**
		 * Draws the header as one short row of the trail and the actions, for a workspace screen
		 * that needs the height; the heading stays for assistive technology.
		 */
		compact?: boolean;
		/** Draws the sidebar as the icon rail; read from its cookie on the request when unset. */
		collapsed?: boolean;
		/**
		 * The session flash from the action that redirected here, shown as one toast; read from the
		 * request's session when unset, and `null` shows none.
		 */
		toast?: { intent: "success" | "error"; message: string } | null;
		children: RemixNode;
	}
}

/** The `toast` flash every action sets before it redirects to a signed-in screen. */
const TOAST_FLASH = s.object({
	intent: s.enum_(["success", "error"]),
	message: s.string(),
});

/**
 * Reads the request's `toast` flash, which the session drops once this request ends; a flash of any other shape reads as none,
 * since the session arrives from a cookie.
 */
function sessionFlash(): AppShell.Props["toast"] {
	let parsed = s.parseSafe(TOAST_FLASH, getContext().get(Session)?.get("toast"));
	return parsed.success ? parsed.value : undefined;
}

/** The command palette's dialog id, which the top bar's trigger names. */
const PALETTE_ID = "app-palette";

/** The keyboard help sheet's dialog id, which the top bar's button names. */
const HELP_ID = "app-keys";

/** One sidebar destination. */
interface NavItem {
	href: string;
	label: string;
	icon: RemixNode;
	target?: "_blank";
	/** The `g`+letter sequence the command palette binds to this destination. */
	shortcut?: string;
	/** Monitors of this kind that need attention, drawn as a danger count. */
	count?: number;
}

/**
 * Renders the signed-in frame and the screen's header. A screen passes its title, trail and
 * actions here instead of drawing its own header, so every screen reads the same way.
 */
export default function AppShell(handle: Handle<AppShell.Props>) {
	return () => {
		let {
			team,
			teams,
			viewer,
			isAdmin,
			intl,
			heading,
			breadcrumbs,
			currentPath,
			actions,
			primaryAction,
			overflow,
			description,
			status,
			tabs,
			tabsLabel,
			banner,
			toast,
			compact,
			children,
		} = handle.props;

		let t = withPrefix(intl.t, "app.layout");
		let collapsed =
			handle.props.collapsed ?? readAppShellCookie(getContext().request.headers.get("Cookie"));
		let shellData = handle.props.data === undefined ? getContext().shell : handle.props.data;
		let attention = shellData?.attention;
		let dashboardHref = routes.app.team.dashboard.index.href({ team: team.slug });
		let teamParams = { team: team.slug };
		/** The last linked step of the trail, which a narrow header links back to. */
		let parentCrumb = (breadcrumbs ?? [])
			.slice()
			.reverse()
			.find((crumb) => crumb.href);

		/** A row is current on its own page and stays marked on the pages under it. */
		function isCurrent(href: string): boolean {
			if (currentPath === undefined) return false;
			if (currentPath === href) return true;
			return href !== dashboardHref && currentPath.startsWith(`${href}/`);
		}

		let visit = getVisitedViewer()?.visit;

		/** Whether this viewer can open a destination: everyone but a support visitor opens them all. */
		function opens(item: { href: string; target?: "_blank" }): boolean {
			if (visit === undefined || item.target !== undefined) return true;
			return visitReaches(visit.permissions, "GET", item.href);
		}

		let monitorItems: NavItem[] = [
			{
				href: routes.app.team.monitors.index.href(teamParams),
				shortcut: "g h",
				count: attention?.http,
				label: t("sidebar.navigation.items.httpMonitors"),
				icon: <MonitorCogIcon />,
			},
			{
				href: routes.app.team.dnsMonitors.index.href(teamParams),
				shortcut: "g n",
				count: attention?.dns,
				label: t("sidebar.navigation.items.dnsMonitors"),
				icon: <GlobeIcon />,
			},
			{
				href: routes.app.team.tcpMonitors.index.href(teamParams),
				shortcut: "g t",
				count: attention?.tcp,
				label: t("sidebar.navigation.items.tcpMonitors"),
				icon: <NetworkIcon />,
			},
			{
				href: routes.app.team.flowMonitors.index.href(teamParams),
				shortcut: "g f",
				count: attention?.flow,
				label: t("sidebar.navigation.items.flowMonitors"),
				icon: <WorkflowIcon />,
			},
			{
				href: routes.app.team.cronJobs.index.href(teamParams),
				shortcut: "g c",
				count: attention?.cron,
				label: t("sidebar.navigation.items.cronJobs"),
				icon: <ClockIcon />,
			},
		];

		let respondItems: NavItem[] = [
			{
				href: routes.app.team.alerts.index.href(teamParams),
				shortcut: "g a",
				label: t("sidebar.navigation.items.alerts"),
				icon: <BellIcon />,
			},
			{
				href: routes.app.team.maintenanceWindows.index.href(teamParams),
				shortcut: "g w",
				label: t("sidebar.navigation.items.maintenance"),
				icon: <WrenchIcon />,
			},
			{
				href: routes.app.team.statusPages.index.href(teamParams),
				shortcut: "g s",
				label: t("sidebar.navigation.items.statusPages"),
				icon: <FileTextIcon />,
			},
			{
				href: routes.app.team.reports.index.href(teamParams),
				shortcut: "g r",
				label: t("sidebar.navigation.items.reports"),
				icon: <FileSpreadsheetIcon />,
			},
		];

		let teamItems: NavItem[] = isAdmin
			? [
					{
						href: routes.app.team.apiKeys.index.href(teamParams),
						shortcut: "g k",
						label: t("sidebar.navigation.items.apiKeys"),
						icon: <KeyIcon />,
					},
					{
						href: routes.app.team.settings.href(teamParams),
						label: t("sidebar.navigation.items.settings"),
						icon: <SettingsIcon />,
					},
				]
			: [];

		teamItems.push({
			href: routes.docs.index.href(),
			label: t("sidebar.navigation.items.docs"),
			icon: <BookOpenIcon />,
			target: "_blank",
		});

		let creatable = [
			{ href: routes.app.team.monitors.new.href(teamParams), label: t("palette.create.http") },
			{ href: routes.app.team.dnsMonitors.new.href(teamParams), label: t("palette.create.dns") },
			{ href: routes.app.team.tcpMonitors.new.href(teamParams), label: t("palette.create.tcp") },
			{ href: routes.app.team.flowMonitors.new.href(teamParams), label: t("palette.create.flow") },
			{ href: routes.app.team.cronJobs.new.href(teamParams), label: t("palette.create.cron") },
			{ href: routes.app.team.alerts.new.href(teamParams), label: t("palette.create.alert") },
			{
				href: routes.app.team.statusPages.new.href(teamParams),
				label: t("palette.create.statusPage"),
			},
			{
				href: routes.app.team.maintenanceWindows.new.href(teamParams),
				label: t("palette.create.maintenance"),
			},
		].filter(opens);

		let accountItem: NavItem = {
			href: routes.app.team.account.href(teamParams),
			label: t("sidebar.account.title"),
			icon: <UserIcon />,
		};

		/** Draws a group's rows, opening an external destination in a new tab. */
		let items = (list: NavItem[]) =>
			list
				.filter(opens)
				.map((item) => (
					<Shell.Item
						key={item.href}
						href={item.href}
						label={item.label}
						icon={item.icon}
						current={isCurrent(item.href)}
						count={item.count}
						countTone="danger"
						countLabel={item.count ? t("attention", { count: item.count }) : undefined}
						target={item.target}
						rel={item.target ? "noreferrer" : undefined}
					/>
				));

		let teamLogo = <Logo src={teamLogoUrl(team.logo)} name={team.name} />;
		let flashed = toast === undefined ? sessionFlash() : toast;
		let flash = flashed
			? [
					{
						id: generateUUID(),
						color: flashed.intent === "success" ? ("success" as const) : ("danger" as const),
						title: flashed.message,
					},
				]
			: [];

		return (
			<Shell collapsed={collapsed}>
				<Shell.Skip>{t("shell.skip")}</Shell.Skip>
				{banner || shellData?.billingProblem ? (
					<Shell.Banner>
						{banner ?? (
							<BillingBanner
								intl={intl}
								problem={shellData?.billingProblem ?? "past_due"}
								teamSlug={team.slug}
								isOwner={shellData?.isOwner ?? false}
							/>
						)}
					</Shell.Banner>
				) : null}
				<Shell.Sidebar aria-label={t("shell.nav")}>
					<Shell.SidebarHeader closeLabel={t("shell.close")}>
						{teams.length <= 1 ? (
							<Shell.Identity avatar={teamLogo} name={team.name} />
						) : (
							<>
								<Shell.Identity
									avatar={teamLogo}
									name={team.name}
									commandfor="team-picker-menu"
									command="toggle-popover"
									aria-label={t("sidebar.teamPicker.label")}
								/>
								<Menu
									id="team-picker-menu"
									aria-label={t("sidebar.teamPicker.label")}
									mix={[menuKeys()]}
								>
									{teams.map((other) => (
										<Menu.Item
											key={other.id}
											href={routes.app.team.dashboard.index.href({ team: other.slug })}
										>
											<Logo src={teamLogoUrl(other.logo)} name={other.name} />
											<span mix={[truncate()]}>{other.name}</span>
											{other.slug === team.slug && <CheckIcon size={14} strokeWidth={1.5} />}
										</Menu.Item>
									))}
								</Menu>
							</>
						)}
					</Shell.SidebarHeader>
					<Shell.Nav aria-label={t("shell.nav")}>
						<Shell.Group>
							<Shell.Item
								href={dashboardHref}
								label={t("sidebar.navigation.items.dashboard")}
								icon={<ActivityIcon />}
								current={isCurrent(dashboardHref)}
							/>
						</Shell.Group>
						<Shell.Group title={t("shell.groups.monitors")}>{items(monitorItems)}</Shell.Group>
						<Shell.Group title={t("shell.groups.respond")}>{items(respondItems)}</Shell.Group>
						<Shell.Group title={t("shell.groups.team")}>{items(teamItems)}</Shell.Group>
					</Shell.Nav>
					<Shell.SidebarFooter>
						<Shell.Identity
							avatar={<Avatar src={viewer.avatar || null} name={viewer.name} />}
							name={viewer.name}
							detail={viewer.email}
							commandfor="user-menu"
							command="toggle-popover"
							aria-label={t("sidebar.userMenu.label")}
						/>
						<Menu
							id="user-menu"
							placement="top-start"
							aria-label={t("sidebar.userMenu.label")}
							mix={[menuKeys()]}
						>
							{opens(accountItem) ? (
								<Menu.Item href={accountItem.href}>{accountItem.label}</Menu.Item>
							) : null}
							{shellData?.accountUrl ? (
								<Menu.Item href={shellData.accountUrl} data-rmx-document="">
									{t("sidebar.account.manage")}
								</Menu.Item>
							) : null}
							<Menu.Item href={routes.logout.index.href()}>
								{t("sidebar.account.signOut")}
							</Menu.Item>
						</Menu>
					</Shell.SidebarFooter>
				</Shell.Sidebar>
				<Shell.Content>
					<Shell.Topbar menuLabel={t("shell.menu")} collapseLabel={t("shell.collapse")}>
						<div mix={[hstack({ gap: 2 }), grow(), justify("end")]}>
							<CommandPalette.Trigger for={PALETTE_ID}>
								{t("palette.trigger")}
							</CommandPalette.Trigger>
							<Button
								variant="ghost"
								color="neutral"
								size="sm"
								commandfor={HELP_ID}
								command="show-modal"
								aria-label={t("help.trigger")}
							>
								<KeyboardIcon size={16} aria-hidden="true" />
							</Button>
						</div>
					</Shell.Topbar>
					<Shell.Main>
						{compact ? (
							<header
								mix={[
									hstack({ gap: 3, align: "center", justify: "between" }),
									raw({
										marginBlockStart: "calc(0.75rem - var(--ui-app-gutter, 1.5rem))",
										paddingBlockEnd: "0.75rem",
										minInlineSize: 0,
									}),
								]}
							>
								<h1 mix={[visuallyHidden()]}>{heading}</h1>
								<Breadcrumbs aria-label={t("breadcrumbs.label")}>
									<Breadcrumbs.List>
										{(breadcrumbs ?? []).map((crumb) => (
											<Breadcrumbs.Item>
												<Breadcrumbs.Link href={crumb.href}>{crumb.label}</Breadcrumbs.Link>
											</Breadcrumbs.Item>
										))}
										<Breadcrumbs.Item>
											<Breadcrumbs.Link aria-current="page">{heading}</Breadcrumbs.Link>
										</Breadcrumbs.Item>
									</Breadcrumbs.List>
								</Breadcrumbs>
								<div mix={[hstack({ gap: 3, align: "center" })]}>
									{actions}
									{primaryAction}
									{overflow}
								</div>
							</header>
						) : (
							<PageHeader>
								{breadcrumbs?.length ? (
									<PageHeader.Crumbs aria-label={t("breadcrumbs.label")}>
										{breadcrumbs.map((crumb) => (
											<PageHeader.Crumb href={crumb.href}>{crumb.label}</PageHeader.Crumb>
										))}
										<PageHeader.Crumb current>{heading}</PageHeader.Crumb>
									</PageHeader.Crumbs>
								) : null}
								{parentCrumb?.href ? (
									<PageHeader.Parent href={parentCrumb.href}>{parentCrumb.label}</PageHeader.Parent>
								) : null}
								<PageHeader.Title>{heading}</PageHeader.Title>
								{status ? <PageHeader.Status>{status}</PageHeader.Status> : null}
								{actions || primaryAction || overflow ? (
									<PageHeader.Actions>
										{actions}
										{primaryAction}
										{overflow}
									</PageHeader.Actions>
								) : null}
								{description ? (
									<PageHeader.Description>{description}</PageHeader.Description>
								) : null}
								{tabs?.length ? (
									<PageHeader.Tabs aria-label={tabsLabel}>
										{tabs.map((tab) => (
											<PageHeader.Tab href={tab.href} count={tab.count} current={tab.current}>
												{tab.label}
											</PageHeader.Tab>
										))}
									</PageHeader.Tabs>
								) : null}
							</PageHeader>
						)}
						{children}
						<Toasts
							labels={{ region: t("toasts.region"), dismiss: t("toasts.dismiss") }}
							initial={flash}
						/>
						<CommandPalette
							id={PALETTE_ID}
							remember="uptime:palette"
							labels={{
								title: t("palette.title"),
								open: t("palette.open"),
								placeholder: t("palette.placeholder"),
								results: t("palette.results"),
								back: t("palette.back"),
								close: t("palette.close"),
							}}
						>
							<CommandPalette.List>
								<CommandPalette.Recent>{t("palette.recent")}</CommandPalette.Recent>
								<CommandPalette.Group>
									<CommandPalette.GroupHeading>
										{t("palette.groups.navigate")}
									</CommandPalette.GroupHeading>
									{[
										{
											href: dashboardHref,
											label: t("sidebar.navigation.items.dashboard"),
											icon: <ActivityIcon />,
											shortcut: "g d",
										},
										...monitorItems,
										{
											href: routes.app.team.alerts.history.href(teamParams),
											label: t("palette.alertHistory"),
											icon: <RotateCcwClockIcon />,
											shortcut: "g i",
										},
										...respondItems,
										...teamItems.filter((item) => item.target === undefined),
										accountItem,
									]
										.filter(opens)
										.map((item) => (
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
								</CommandPalette.Group>
								{creatable.length > 0 ? (
									<CommandPalette.Group>
										<CommandPalette.GroupHeading>
											{t("palette.groups.create")}
										</CommandPalette.GroupHeading>
										{creatable.map(({ href, label }) => (
											<CommandPalette.Item
												key={href}
												id={`create:${href}`}
												label={label}
												href={href}
											>
												<CommandPalette.ItemIcon>
													<PlusIcon />
												</CommandPalette.ItemIcon>
												<CommandPalette.ItemTitle>{label}</CommandPalette.ItemTitle>
											</CommandPalette.Item>
										))}
									</CommandPalette.Group>
								) : null}
								{teams.length > 1 ? (
									<>
										<CommandPalette.Group>
											<CommandPalette.GroupHeading>
												{t("palette.groups.team")}
											</CommandPalette.GroupHeading>
											<CommandPalette.Item
												id="switch-team"
												label={t("palette.switchTeam")}
												page="teams"
											>
												<CommandPalette.ItemIcon>
													<UsersIcon />
												</CommandPalette.ItemIcon>
												<CommandPalette.ItemTitle>
													{t("palette.switchTeam")}
												</CommandPalette.ItemTitle>
											</CommandPalette.Item>
										</CommandPalette.Group>
										<CommandPalette.Page
											id="teams"
											aria-label={t("palette.switchTeam")}
											placeholder={t("palette.switchTeamPlaceholder")}
										>
											{teams.map((other) => (
												<CommandPalette.Item
													key={other.id}
													id={`team:${other.slug}`}
													label={other.name}
													href={routes.app.team.dashboard.index.href({ team: other.slug })}
												>
													<CommandPalette.ItemTitle>{other.name}</CommandPalette.ItemTitle>
												</CommandPalette.Item>
											))}
										</CommandPalette.Page>
									</>
								) : null}
							</CommandPalette.List>
							<CommandPalette.Empty>
								<CommandPalette.EmptyTitle>
									{t("palette.noResults")} <CommandPalette.Query />
								</CommandPalette.EmptyTitle>
								<CommandPalette.EmptyHint>{t("palette.noResultsHint")}</CommandPalette.EmptyHint>
							</CommandPalette.Empty>
						</CommandPalette>
						<KeyboardHelp
							id={HELP_ID}
							labels={{
								title: t("help.title"),
								description: t("help.description"),
								close: t("help.close"),
								or: t("help.or"),
								open: t("help.open"),
								general: t("help.general"),
								other: t("help.other"),
							}}
						/>
					</Shell.Main>
				</Shell.Content>
			</Shell>
		);
	};
}
