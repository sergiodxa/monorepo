/**
 * An ops app's frame with its sidebar docked, collapsed to the icon rail, and swapped for a settings
 * panel. The toggle, the menus and the phone sheet all answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import {
	ActivityIcon,
	BellIcon,
	CreditCardIcon,
	GlobeIcon,
	KeyIcon,
	LayoutDashboardIcon,
	SettingsIcon,
	SirenIcon,
	UsersIcon,
} from "@sdxc/icons";
import { bg, fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { text, weight } from "@sdxc/u/typography";

import { Badge } from "../components/badge.js";
import { Button } from "../components/button.js";
import { Menu } from "../components/menu.js";
import { StoryPage } from "../test/story-page.js";

import { AppShell } from "./app-shell.js";
import { PageHeader } from "./page-header.js";

/** Every string the shell shows or announce. */
const OPS_LABELS = {
	nav: "Main",
	skip: "Skip to content",
	menu: "Open navigation",
	close: "Close navigation",
	collapse: "Collapse sidebar",
};

/** Props accepted by {@link Initials}. */
interface InitialsProps {
	letters: string;
	tone: "brand" | "neutral";
}

/** A 24px square of initials standing in for a workspace logo or a person's avatar. */
function Initials(handle: Handle<InitialsProps>) {
	return () => (
		<span
			mix={[
				raw({
					display: "inline-flex",
					alignItems: "center",
					justifyContent: "center",
					inlineSize: "1.5rem",
					blockSize: "1.5rem",
					borderRadius: "0.375rem",
					fontSize: "0.6875rem",
				}),
				weight("semibold"),
				handle.props.tone === "brand"
					? [bg("brand.solid"), fg("brand.onSolid")]
					: bg("neutral.bg-tint-pressed"),
			]}
		>
			{handle.props.letters}
		</span>
	);
}

/** The ops app's main nav, with Monitors current and two of them down. */
function OpsNav() {
	return () => (
		<>
			<AppShell.Group>
				<AppShell.Item href="#overview" icon={<LayoutDashboardIcon />} label="Overview" />
				<AppShell.Item
					href="#monitors"
					icon={<ActivityIcon />}
					label="Monitors"
					count={2}
					countTone="danger"
					countLabel="2 monitors down"
					current
				/>
				<AppShell.Item href="#incidents" icon={<SirenIcon />} label="Incidents" unread />
				<AppShell.Item href="#status-pages" icon={<GlobeIcon />} label="Status pages" />
			</AppShell.Group>
			<AppShell.Group title="Settings">
				<AppShell.Item href="#alerts" icon={<BellIcon />} label="Alert channels" />
				<AppShell.Item href="#team" icon={<UsersIcon />} label="Team" />
				<AppShell.Item href="#api-keys" icon={<KeyIcon />} label="API keys" />
				<AppShell.Item href="#billing" icon={<CreditCardIcon />} label="Billing" />
			</AppShell.Group>
		</>
	);
}

/** Props accepted by {@link OpsShell}. */
interface OpsShellProps {
	id: string;
	collapsed?: boolean;
	nav?: RemixNode;
	children?: RemixNode;
}

/** The ops app's whole frame. */
function OpsShell(handle: Handle<OpsShellProps>) {
	return () => {
		let { id, collapsed = false, nav, children } = handle.props;
		return (
			<StoryPage>
				<AppShell id={id} collapsed={collapsed}>
					<AppShell.Skip>{OPS_LABELS.skip}</AppShell.Skip>
					<AppShell.Sidebar aria-label={OPS_LABELS.nav}>
						<AppShell.SidebarHeader closeLabel={OPS_LABELS.close}>
							<AppShell.Identity
								avatar={<Initials letters="AO" tone="brand" />}
								name="Acme Ops"
								detail="Pro plan"
								commandfor={`${id}-workspace`}
								command="toggle-popover"
							/>
							<Menu id={`${id}-workspace`} aria-label="Workspace">
								<Menu.Item href="#workspaces">Switch workspace</Menu.Item>
								<Menu.Item href="#workspace-settings">Workspace settings</Menu.Item>
							</Menu>
						</AppShell.SidebarHeader>
						<AppShell.Nav aria-label={OPS_LABELS.nav}>{nav ?? <OpsNav />}</AppShell.Nav>
						<AppShell.SidebarFooter>
							<AppShell.Identity
								avatar={<Initials letters="AL" tone="neutral" />}
								name="Ada Lovelace"
								detail="ada@acme.dev"
								commandfor={`${id}-account`}
								command="toggle-popover"
							/>
							<Menu id={`${id}-account`} placement="top-start" aria-label="Account">
								<Menu.Item href="#profile">Account settings</Menu.Item>
								<Menu.Separator />
								<Menu.Item danger>Sign out</Menu.Item>
							</Menu>
						</AppShell.SidebarFooter>
					</AppShell.Sidebar>
					<AppShell.Content>
						<AppShell.Topbar menuLabel={OPS_LABELS.menu} collapseLabel={OPS_LABELS.collapse}>
							<span mix={[text("sm"), fg("neutral.muted")]}>Acme Ops / Monitors</span>
						</AppShell.Topbar>
						<AppShell.Main>
							{children ?? (
								<>
									<PageHeader>
										<PageHeader.Title>Monitors</PageHeader.Title>
										<PageHeader.Status>
											<Badge color="danger" variant="secondary">
												2 down
											</Badge>
										</PageHeader.Status>
										<PageHeader.Actions>
											<Button variant="outline" color="neutral" size="sm">
												Pause all
											</Button>
											<Button size="sm">New monitor</Button>
										</PageHeader.Actions>
										<PageHeader.Description>
											48 checks across 6 regions. Two are failing right now.
										</PageHeader.Description>
									</PageHeader>
									<p mix={[text("sm"), fg("neutral.muted")]}>
										checkout-api and eu-west webhooks have failed their last 3 checks.
									</p>
								</>
							)}
						</AppShell.Main>
					</AppShell.Content>
				</AppShell>
			</StoryPage>
		);
	};
}

export default {
	sidebar: () => <OpsShell id="app-shell" />,
	collapsedRail: () => <OpsShell id="app-shell-rail" collapsed />,
	settingsPanel: () => (
		<OpsShell
			id="app-shell-settings"
			nav={
				<>
					<AppShell.Back href="#monitors" label="Settings" />
					<AppShell.Group title="Workspace">
						<AppShell.Item href="#general" icon={<SettingsIcon />} label="General" current />
						<AppShell.Item href="#team" icon={<UsersIcon />} label="Team" />
						<AppShell.Item href="#billing" icon={<CreditCardIcon />} label="Billing" />
					</AppShell.Group>
					<AppShell.Group title="Integrations">
						<AppShell.Item href="#alerts" icon={<BellIcon />} label="Alert channels" />
						<AppShell.Item href="#api-keys" icon={<KeyIcon />} label="API keys" />
					</AppShell.Group>
				</>
			}
		>
			<PageHeader>
				<PageHeader.Title>General</PageHeader.Title>
				<PageHeader.Actions>
					<Button size="sm">Save changes</Button>
				</PageHeader.Actions>
				<PageHeader.Description>
					The workspace's name, URL and default time zone.
				</PageHeader.Description>
			</PageHeader>
			<p mix={[text("sm"), fg("neutral.muted")]}>Workspace name: Acme Ops</p>
		</OpsShell>
	),
} satisfies Stories;
