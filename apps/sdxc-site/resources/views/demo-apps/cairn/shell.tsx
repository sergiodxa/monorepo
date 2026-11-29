/**
 * Cairn's frame: one sidebar with the person's own work, the workspace's projects, roadmap
 * and cycles, each team's issues, board and cycle, and the saved views; a top bar with Create
 * issue, the command menu and the keyboard help; and on a phone, a tab bar under the thumb.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import {
	ChartGanttIcon,
	CircleUserRoundIcon,
	EyeIcon,
	InboxIcon,
	IterationCwIcon,
	KanbanIcon,
	KeyboardIcon,
	LayersIcon,
	ListTodoIcon,
	PlusIcon,
	RotateCwIcon,
	SquarePenIcon,
} from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { grow } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { text, truncate, weight } from "@sdxc/u/typography";
import { Button, Keyboard, Menu } from "@sdxc/ui";
import { AppShell } from "@sdxc/ui/app/app-shell";
import { CommandPalette } from "@sdxc/ui/app/command-palette";
import { KeyboardHelp } from "@sdxc/ui/app/keyboard-help";
import { TabBar } from "@sdxc/ui/app/tab-bar";

import { demoAppCookiePath } from "~/resources/views/demo-apps";

import { UserMenu, WorkspaceMenu } from "../account-menus";
import { MainFrameSync } from "../main-frame-sync";

import type { VisitorState } from "./state";

import { CreateIssueDialog } from "./create";
import {
	NOTICES,
	PEOPLE,
	PROJECTS,
	TEAMS,
	VIEWS,
	actionHref,
	currentCycle,
	href,
	ME,
} from "./data";
import { CairnMark, PersonTile, ProjectGlyph, StatusIcon } from "./glyphs";
import { HELP_LABELS, PALETTE_COPY, PALETTE_LABELS, SHELL_LABELS } from "./labels";
import { allIssues } from "./state";

/** The cookie Cairn's collapsed sidebar is remembered in, apart from the other demos'. */
export const SHELL_COOKIE = "cairn-sidebar";

/** The command menu's id. */
const PALETTE_ID = "cairn-palette";

/** The keyboard help sheet's id. */
export const HELP_ID = "cairn-keys";

/** The create-issue dialog's id, which `c` and every Create button open. */
export const CREATE_ID = "cairn-create";

/** Which sidebar row a screen marks as the one shown. */
export type ShellSection =
	| "my"
	| "inbox"
	| "projects"
	| "roadmap"
	| "cycles"
	| `team:${string}`
	| `board:${string}`
	| `cycle:${string}`
	| `view:${string}`
	| "none";

/** The keys the help sheet lists beside the ones the page declares with `data-shortcut`. */
const HELP_GROUPS: KeyboardHelp.Group[] = [
	{
		title: "Issues",
		shortcuts: [
			{ keys: "c", label: "Create issue" },
			{ keys: ["j", "arrowdown"], label: "Next issue" },
			{ keys: ["k", "arrowup"], label: "Previous issue" },
			{ keys: "enter", label: "Open issue" },
			{ keys: "x", label: "Select issue" },
			{ keys: "s", label: "Change status" },
			{ keys: "p", label: "Change priority" },
			{ keys: "a", label: "Assign issue" },
			{ keys: "shift+arrowleft", label: "Move card to the previous column" },
			{ keys: "shift+arrowright", label: "Move card to the next column" },
			{ keys: "shift+arrowup", label: "Move card up its column" },
			{ keys: "shift+arrowdown", label: "Move card down its column" },
		],
	},
	{
		title: "Navigation",
		shortcuts: [
			{ keys: "g m", label: "Go to My issues" },
			{ keys: "g i", label: "Go to Inbox" },
			{ keys: "g p", label: "Go to Projects" },
			{ keys: "g r", label: "Go to Roadmap" },
			{ keys: "g y", label: "Go to Cycles" },
		],
	},
	{
		title: "General",
		shortcuts: [
			{ keys: "mod+k", label: "Open command menu" },
			{ keys: "/", label: "Search issues" },
			{ keys: "?", label: "Show keyboard shortcuts" },
		],
	},
];

/** The sidebar's rows: the person's work, the workspace, each team, then the saved views. */
function CairnNav(handle: Handle<{ current: ShellSection; unread: number }>) {
	return () => {
		let { current, unread } = handle.props;
		let row = (
			section: ShellSection,
			page: string,
			label: string,
			icon: RemixNode,
			shortcut?: string,
			extra: Partial<AppShell.ItemProps> = {},
		) => (
			<AppShell.Item
				data-rmx-prefetch="intent"
				href={href(page)}
				icon={icon}
				label={label}
				current={current === section}
				data-main-nav={section}
				data-shortcut={shortcut}
				data-shortcut-label={shortcut ? `Go to ${label}` : undefined}
				data-shortcut-group={shortcut ? "Navigation" : undefined}
				{...extra}
			/>
		);

		return (
			<>
				<AppShell.Group>
					{row("my", "", "My issues", <CircleUserRoundIcon />, "g m")}
					{row("inbox", "inbox", "Inbox", <InboxIcon />, "g i", {
						count: unread,
						countTone: "brand",
						countLabel: `${unread} unread`,
						unread: unread > 0,
					})}
				</AppShell.Group>
				<AppShell.Group title="Workspace">
					{row("projects", "projects", "Projects", <LayersIcon />, "g p")}
					{row("roadmap", "roadmap", "Roadmap", <ChartGanttIcon />, "g r")}
					{row("cycles", "cycles", "Cycles", <IterationCwIcon />, "g y")}
				</AppShell.Group>
				{TEAMS.map((team) => {
					let cycle = currentCycle(team.id);
					return (
						<AppShell.Group title={team.name}>
							{row(`team:${team.id}`, `team/${team.id}`, "Issues", <ListTodoIcon />, undefined, {
								"aria-label": `${team.name} issues`,
							} as Partial<AppShell.ItemProps>)}
							{row(
								`board:${team.id}`,
								`team/${team.id}/board`,
								"Board",
								<KanbanIcon />,
								undefined,
								{
									"aria-label": `${team.name} board`,
								} as Partial<AppShell.ItemProps>,
							)}
							{cycle
								? row(
										`cycle:${cycle.id}`,
										`cycles/${cycle.id}`,
										`Cycle ${cycle.number}`,
										<IterationCwIcon />,
										undefined,
										{
											"aria-label": `${team.name} cycle ${cycle.number}`,
										} as Partial<AppShell.ItemProps>,
									)
								: null}
						</AppShell.Group>
					);
				})}
				<AppShell.Group title="Views">
					{VIEWS.map((view) => row(`view:${view.id}`, `views/${view.id}`, view.name, <EyeIcon />))}
				</AppShell.Group>
			</>
		);
	};
}

/**
 * The command menu: jump to any issue by id or title, any project, team or view, or create
 * an issue. Issues open beside their team's list, so the list stays in reach.
 */
function CairnPalette(handle: Handle<{ state: VisitorState }>) {
	return () => {
		let issues = allIssues(handle.props.state);
		return (
			<CommandPalette
				id={PALETTE_ID}
				labels={PALETTE_LABELS}
				recent={["create", "go-my"]}
				remember="cairn:palette"
			>
				<CommandPalette.List>
					<CommandPalette.Recent>{PALETTE_COPY.recent}</CommandPalette.Recent>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Commands</CommandPalette.GroupHeading>
						<CommandPalette.Item id="create" label="Create issue" href={href("new")}>
							<CommandPalette.ItemIcon>
								<SquarePenIcon />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Create issue</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item id="go-my" label="Go to My issues" href={href()} shortcut="g m">
							<CommandPalette.ItemIcon>
								<CircleUserRoundIcon />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to My issues</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item
							id="go-inbox"
							label="Go to Inbox"
							href={href("inbox")}
							shortcut="g i"
						>
							<CommandPalette.ItemIcon>
								<InboxIcon />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to Inbox</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item
							id="go-projects"
							label="Go to Projects"
							href={href("projects")}
							shortcut="g p"
						>
							<CommandPalette.ItemIcon>
								<LayersIcon />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to Projects</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item
							id="go-roadmap"
							label="Go to Roadmap"
							href={href("roadmap")}
							shortcut="g r"
						>
							<CommandPalette.ItemIcon>
								<ChartGanttIcon />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to Roadmap</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item
							id="go-cycles"
							label="Go to Cycles"
							href={href("cycles")}
							shortcut="g y"
						>
							<CommandPalette.ItemIcon>
								<IterationCwIcon />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to Cycles</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						{TEAMS.map((team) => (
							<CommandPalette.Item
								id={`go-board-${team.id}`}
								label={`Open ${team.name} board`}
								href={href(`team/${team.id}/board`)}
							>
								<CommandPalette.ItemIcon>
									<KanbanIcon />
								</CommandPalette.ItemIcon>
								<CommandPalette.ItemTitle>Open {team.name} board</CommandPalette.ItemTitle>
							</CommandPalette.Item>
						))}
					</CommandPalette.Group>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Issues</CommandPalette.GroupHeading>
						{issues.map((issue) => (
							<CommandPalette.Item
								id={`issue-${issue.id}`}
								label={issue.title}
								keywords={[issue.id, issue.id.replace("-", "")]}
								href={href(`team/${issue.team}?issue=${issue.id}`)}
							>
								<CommandPalette.ItemIcon>
									<StatusIcon status={issue.status} />
								</CommandPalette.ItemIcon>
								<CommandPalette.ItemTitle>{issue.title}</CommandPalette.ItemTitle>
								<CommandPalette.ItemDescription>{issue.id}</CommandPalette.ItemDescription>
							</CommandPalette.Item>
						))}
					</CommandPalette.Group>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Projects</CommandPalette.GroupHeading>
						{PROJECTS.map((project) => (
							<CommandPalette.Item
								id={`project-${project.id}`}
								label={project.name}
								href={href(`projects/${project.id}`)}
							>
								<CommandPalette.ItemIcon>
									<ProjectGlyph hue={project.hue} />
								</CommandPalette.ItemIcon>
								<CommandPalette.ItemTitle>{project.name}</CommandPalette.ItemTitle>
								<CommandPalette.ItemDescription>{project.summary}</CommandPalette.ItemDescription>
							</CommandPalette.Item>
						))}
					</CommandPalette.Group>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Views</CommandPalette.GroupHeading>
						{VIEWS.map((view) => (
							<CommandPalette.Item
								id={`view-${view.id}`}
								label={view.name}
								href={href(`views/${view.id}`)}
							>
								<CommandPalette.ItemIcon>
									<EyeIcon />
								</CommandPalette.ItemIcon>
								<CommandPalette.ItemTitle>{view.name}</CommandPalette.ItemTitle>
								<CommandPalette.ItemDescription>{view.description}</CommandPalette.ItemDescription>
							</CommandPalette.Item>
						))}
					</CommandPalette.Group>
				</CommandPalette.List>
				<CommandPalette.Empty>
					<CommandPalette.EmptyTitle>
						{PALETTE_COPY.noResults} <CommandPalette.Query />
					</CommandPalette.EmptyTitle>
					<CommandPalette.EmptyHint>{PALETTE_COPY.noResultsHint}</CommandPalette.EmptyHint>
				</CommandPalette.Empty>
			</CommandPalette>
		);
	};
}

namespace CairnFrame {
	export interface Props {
		/** The nav item the first screen marks current; later screens mark their own. */
		current: ShellSection;
		/** The remembered collapsed sidebar, from {@link SHELL_COOKIE}. */
		collapsed: boolean;
		/** Where the person is on the first screen, shown in the top bar. */
		crumb: string;
		state: VisitorState;
		/** The `main` frame every screen swaps into. */
		children: RemixNode;
	}
}

/**
 * Renders Cairn's shell once around the `main` frame: the sidebar, the top bar, the command
 * menu and the keyboard help stay mounted while screens swap beneath them, and the browser
 * marks the current nav item and writes the crumb after each swap.
 */
export function CairnFrame(handle: Handle<CairnFrame.Props>) {
	return () => {
		let { current, collapsed, crumb, children, state } = handle.props;
		let unread = NOTICES.filter((notice) => notice.unread).length;
		let me = PEOPLE.find((person) => person.id === ME);

		return (
			<AppShell
				cookiePath={demoAppCookiePath("cairn")}
				id="cairn"
				collapsed={collapsed}
				cookieName={SHELL_COOKIE}
				indicator="fill"
				sheetBelow="64rem"
			>
				<AppShell.Skip>{SHELL_LABELS.skip}</AppShell.Skip>
				<AppShell.Sidebar aria-label={SHELL_LABELS.nav}>
					<AppShell.SidebarHeader closeLabel={SHELL_LABELS.close}>
						{
							<>
								<AppShell.Identity
									avatar={<CairnMark />}
									name="Saltmarsh"
									detail="Cairn workspace"
									commandfor="cairn-workspace-menu"
									command="toggle-popover"
								/>
								<WorkspaceMenu
									id="cairn-workspace-menu"
									label="Switch workspace"
									current={{ name: "Saltmarsh", href: href() }}
									others={["Saltmarsh Labs", "Personal"]}
								/>
							</>
						}
					</AppShell.SidebarHeader>
					<AppShell.Nav aria-label={SHELL_LABELS.nav}>
						<CairnNav current={current} unread={unread} />
					</AppShell.Nav>
					<AppShell.SidebarFooter>
						{
							<>
								<AppShell.Identity
									avatar={<PersonTile person={me} size={24} decorative />}
									name="Ilse Varga"
									detail="ilse@saltmarsh.studio"
									commandfor="cairn-user-menu"
									command="toggle-popover"
								/>
								<UserMenu
									id="cairn-user-menu"
									label="Account"
									helpId={HELP_ID}
									extra={
										<Menu.Item type="submit" form="cairn-reset">
											<RotateCwIcon />
											Reset the demo
										</Menu.Item>
									}
								/>
								<form
									id="cairn-reset"
									method="post"
									action={actionHref("reset")}
									data-rmx-document
									hidden
								/>
							</>
						}
					</AppShell.SidebarFooter>
				</AppShell.Sidebar>
				<AppShell.Content>
					<AppShell.Topbar menuLabel={SHELL_LABELS.menu} collapseLabel={SHELL_LABELS.collapse}>
						{
							<>
								<span
									data-main-crumb=""
									mix={[
										grow(),
										truncate(),
										text("sm"),
										weight("medium"),
										fg("neutral.muted"),
										media("(max-width: 40rem)", raw({ visibility: "hidden" })),
									]}
								>
									{crumb}
								</span>
								<CommandPalette.Trigger for={PALETTE_ID}>Search or jump to…</CommandPalette.Trigger>
								<Button
									type="button"
									size="sm"
									color="brand"
									commandfor={CREATE_ID}
									command="show-modal"
									data-shortcut="c"
									data-shortcut-label="Create issue"
									data-shortcut-group="Issues"
								>
									<PlusIcon size={16} aria-hidden="true" />
									<span mix={[media("(max-width: 40rem)", visuallyHidden())]}>Create issue</span>
									<Keyboard mix={[media("(max-width: 64rem)", raw({ display: "none" }))]}>
										C
									</Keyboard>
								</Button>
								<Button
									type="button"
									variant="ghost"
									color="neutral"
									size="sm"
									commandfor={HELP_ID}
									command="show-modal"
									aria-label={HELP_LABELS.open}
									title={HELP_LABELS.open}
									mix={[media("(max-width: 40rem)", raw({ display: "none" }))]}
								>
									<KeyboardIcon size={16} aria-hidden="true" />
								</Button>
							</>
						}
					</AppShell.Topbar>
					<AppShell.Main>
						{children}
						<MainFrameSync root={href()} />
						<CairnPalette state={state} />
						<KeyboardHelp id={HELP_ID} labels={HELP_LABELS} groups={HELP_GROUPS} />
					</AppShell.Main>
				</AppShell.Content>
			</AppShell>
		);
	};
}

namespace CairnShell {
	export interface Props {
		/** The nav item this screen belongs to, which the phone's tab bar marks. */
		current: ShellSection;
		/** Kept for the screens that pass it; the crumb is written by the `main` manifest. */
		crumb?: string;
		/** Kept for the screens that pass it; the sidebar's state lives in {@link CairnFrame}. */
		collapsed?: boolean;
		state?: VisitorState;
		/** The team a new issue starts in, from the screen the person is on. */
		team?: string;
		/** The page the create dialog returns to after a refused post. */
		from: string;
		/** Drops the content padding, for edge-to-edge panes. */
		flush?: boolean;
		/** Holds the screen to the window's height, for a view that scrolls inside itself. */
		fill?: boolean;
		children: RemixNode;
	}
}

/** Where the docked sidebar starts, at which a filling screen holds the window's height. */
const DOCKED = "(min-width: 64rem)";

/**
 * Renders one screen inside the `main` frame, with what belongs to the screen rather than the
 * shell: the phone's tab bar marking this screen, and the create dialog defaulting to its team.
 * A flush or filling screen sets the shell's padding and height from inside, through `:has()`,
 * so swapping between screens with different layouts needs nothing from the shell.
 */
export function CairnShell(handle: Handle<CairnShell.Props>) {
	return () => {
		let { current, children, team, from, flush = false, fill = false } = handle.props;
		let unread = NOTICES.filter((notice) => notice.unread).length;
		let filling = {
			[`@media ${DOCKED}`]: {
				"[data-slot='app-shell-content']:has(&)": { display: "flex", flexDirection: "column" },
				"[data-slot='app-shell-main']:has(&)": {
					display: "flex",
					flexDirection: "column",
					flex: "1 1 0",
					minBlockSize: "0",
				},
			},
		};
		return (
			<div
				data-cairn-screen={fill ? "fill" : "page"}
				mix={[
					raw({
						display: "flex",
						flexDirection: "column",
						flex: "1 1 auto",
						minInlineSize: 0,
						minBlockSize: 0,
						"[data-main-region]:has(&), [data-main-screen]:has(&)": {
							display: "flex",
							flexDirection: "column",
							flex: "1 1 auto",
							minBlockSize: "0",
						},
						...(flush
							? { "[data-slot='app-shell-content']:has(&)": { "--ui-app-content-padding": "0px" } }
							: {}),
						...(fill ? filling : {}),
					}),
				]}
			>
				{children}
				<TabBar label="Primary" hideFrom="48rem">
					<TabBar.Item href={href()} current={current === "my"}>
						<TabBar.ItemIcon>
							<CircleUserRoundIcon />
						</TabBar.ItemIcon>
						<TabBar.ItemLabel>My issues</TabBar.ItemLabel>
					</TabBar.Item>
					<TabBar.Item
						href={href("inbox")}
						current={current === "inbox"}
						count={unread}
						countLabel={`${unread} unread`}
					>
						<TabBar.ItemIcon>
							<InboxIcon />
						</TabBar.ItemIcon>
						<TabBar.ItemLabel>Inbox</TabBar.ItemLabel>
					</TabBar.Item>
					<TabBar.Item
						href={href(`team/${team ?? "web"}/board`)}
						current={current.startsWith("board:")}
					>
						<TabBar.ItemIcon>
							<KanbanIcon />
						</TabBar.ItemIcon>
						<TabBar.ItemLabel>Board</TabBar.ItemLabel>
					</TabBar.Item>
					<TabBar.Item
						href={href("projects")}
						current={current === "projects" || current === "roadmap"}
					>
						<TabBar.ItemIcon>
							<LayersIcon />
						</TabBar.ItemIcon>
						<TabBar.ItemLabel>Projects</TabBar.ItemLabel>
					</TabBar.Item>
				</TabBar>
				<CreateIssueDialog id={CREATE_ID} team={team ?? "web"} from={from} />
			</div>
		);
	};
}
