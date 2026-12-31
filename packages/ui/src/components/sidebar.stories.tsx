/**
 * An app's shell with its rail: always open, folded to icons by its own button, floating over the
 * page, still loading, and the drawer that takes its place on a phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import {
	BookOpenIcon,
	ChartLineIcon,
	CircleAlertIcon,
	LayoutDashboardIcon,
	MenuIcon,
	SettingsIcon,
	UserIcon,
} from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { bs, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { StoryPage } from "../test/story-page.js";

import { Button } from "./button.js";
import { HeadingScope } from "./heading-scope.js";
import { Heading } from "./heading.js";
import { Sidebar } from "./sidebar.js";
import { Text } from "./text.js";

/** The groups of links every rail and the drawer show. */
function Navigation() {
	return () => (
		<Sidebar.Content>
			<Sidebar.Group>
				<Sidebar.GroupLabel>Workspace</Sidebar.GroupLabel>
				<Sidebar.GroupContent>
					<Sidebar.Menu>
						<Sidebar.MenuItem>
							<Sidebar.MenuLink href="/dashboard" active>
								<LayoutDashboardIcon aria-hidden="true" />
								<span data-sidebar-collapsed-hide>Dashboard</span>
							</Sidebar.MenuLink>
						</Sidebar.MenuItem>
						<Sidebar.MenuItem>
							<Sidebar.MenuLink href="/incidents">
								<CircleAlertIcon aria-hidden="true" />
								<span data-sidebar-collapsed-hide>Incidents</span>
								<Sidebar.MenuBadge>3</Sidebar.MenuBadge>
							</Sidebar.MenuLink>
							<Sidebar.MenuSub>
								<Sidebar.MenuSubItem>
									<Sidebar.MenuSubLink href="/incidents/open">Open</Sidebar.MenuSubLink>
								</Sidebar.MenuSubItem>
								<Sidebar.MenuSubItem>
									<Sidebar.MenuSubLink href="/incidents/resolved">Resolved</Sidebar.MenuSubLink>
								</Sidebar.MenuSubItem>
							</Sidebar.MenuSub>
						</Sidebar.MenuItem>
						<Sidebar.MenuItem>
							<Sidebar.MenuLink href="/reports">
								<ChartLineIcon aria-hidden="true" />
								<span data-sidebar-collapsed-hide>Reports</span>
							</Sidebar.MenuLink>
						</Sidebar.MenuItem>
					</Sidebar.Menu>
				</Sidebar.GroupContent>
			</Sidebar.Group>
			<Sidebar.Separator />
			<Sidebar.Group>
				<Sidebar.GroupLabel>Resources</Sidebar.GroupLabel>
				<Sidebar.GroupContent>
					<Sidebar.Menu>
						<Sidebar.MenuItem>
							<Sidebar.MenuLink href="/docs">
								<BookOpenIcon aria-hidden="true" />
								<span data-sidebar-collapsed-hide>Documentation</span>
							</Sidebar.MenuLink>
						</Sidebar.MenuItem>
						<Sidebar.MenuItem>
							<Sidebar.MenuLink href="/settings">
								<SettingsIcon aria-hidden="true" />
								<span data-sidebar-collapsed-hide>Settings</span>
							</Sidebar.MenuLink>
						</Sidebar.MenuItem>
					</Sidebar.Menu>
				</Sidebar.GroupContent>
			</Sidebar.Group>
		</Sidebar.Content>
	);
}

/** The person signed in, at the foot of every rail. */
function Account() {
	return () => (
		<Sidebar.Footer>
			<Sidebar.MenuButton>
				<UserIcon aria-hidden="true" />
				<span data-sidebar-collapsed-hide>ana@acme.com</span>
			</Sidebar.MenuButton>
		</Sidebar.Footer>
	);
}

/** The page beside the rail, under whatever control it starts with. */
function Page(handle: Handle<{ children?: RemixNode }>) {
	return () => (
		<Sidebar.Inset>
			<div mix={[vstack({ gap: 3, align: "start" }), p(6)]}>
				{handle.props.children}
				<HeadingScope>
					<Heading mix={[text("xl"), weight("semibold")]}>Dashboard</Heading>
				</HeadingScope>
				<Text>Every monitor reporting, last checked a minute ago.</Text>
				<Button variant="outline" size="sm">
					Run every check now
				</Button>
			</div>
		</Sidebar.Inset>
	);
}

/** The app's name, at the head of the rail. */
function Brand() {
	return () => (
		<span data-sidebar-collapsed-hide mix={[text("sm"), weight("semibold")]}>
			Acme Status
		</span>
	);
}

export default {
	alwaysOpen: () => (
		<StoryPage>
			<Sidebar.Provider style={{ "--sidebar-width": "13rem" }} mix={bs("100dvh")}>
				<Sidebar collapsible="none">
					<Sidebar.Header>
						<Brand />
					</Sidebar.Header>
					<Navigation />
					<Account />
				</Sidebar>
				<Page />
			</Sidebar.Provider>
		</StoryPage>
	),
	foldsToIcons: () => (
		<StoryPage>
			<Sidebar.Provider mix={bs("100dvh")}>
				<Sidebar collapsible="icon">
					<Sidebar.Header>
						<Sidebar.Trigger id="icons-toggle" aria-label="Fold the sidebar" />
						<Brand />
					</Sidebar.Header>
					<Navigation />
					<Account />
					<Sidebar.Rail htmlFor="icons-toggle" />
				</Sidebar>
				<Page />
			</Sidebar.Provider>
		</StoryPage>
	),
	folded: () => (
		<StoryPage>
			<Sidebar.Provider mix={bs("100dvh")}>
				<Sidebar collapsible="icon">
					<Sidebar.Header>
						<Sidebar.Trigger id="folded-toggle" defaultChecked aria-label="Fold the sidebar" />
						<Brand />
					</Sidebar.Header>
					<Navigation />
					<Account />
				</Sidebar>
				<Page />
			</Sidebar.Provider>
		</StoryPage>
	),
	floating: () => (
		<StoryPage>
			<Sidebar.Provider style={{ "--sidebar-width": "14rem" }} mix={bs("100dvh")}>
				<Sidebar variant="floating" collapsible="none" mix={bs("auto")}>
					<Sidebar.Header>
						<Brand />
					</Sidebar.Header>
					<Navigation />
					<Account />
				</Sidebar>
				<Page />
			</Sidebar.Provider>
		</StoryPage>
	),
	loading: () => (
		<StoryPage>
			<Sidebar.Provider style={{ "--sidebar-width": "13rem" }} mix={bs("100dvh")}>
				<Sidebar collapsible="none" aria-busy="true">
					<Sidebar.Header>
						<Brand />
					</Sidebar.Header>
					<Sidebar.Content>
						<Sidebar.Group>
							<Sidebar.GroupContent>
								<Sidebar.MenuSkeleton showIcon />
								<Sidebar.MenuSkeleton showIcon />
								<Sidebar.MenuSkeleton showIcon />
								<Sidebar.MenuSkeleton showIcon />
							</Sidebar.GroupContent>
						</Sidebar.Group>
					</Sidebar.Content>
				</Sidebar>
				<Page />
			</Sidebar.Provider>
		</StoryPage>
	),
	phoneDrawer: () => (
		<StoryPage>
			<Sidebar.Provider mix={bs("100dvh")}>
				<Page>
					<Button
						variant="outline"
						size="sm"
						commandfor="phone-nav"
						command="show-modal"
						aria-label="Open the menu"
					>
						<MenuIcon aria-hidden="true" />
					</Button>
				</Page>
			</Sidebar.Provider>
			<Sidebar.MobileNav id="phone-nav" aria-label="Main navigation">
				<Sidebar.Header>
					<Brand />
				</Sidebar.Header>
				<Navigation />
				<Account />
			</Sidebar.MobileNav>
		</StoryPage>
	),
} satisfies Stories;
