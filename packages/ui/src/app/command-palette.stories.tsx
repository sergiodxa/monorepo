/**
 * An ops dashboard's palette behind the trigger that opens it, with recent commands, groups, a
 * command that posts a form and a nested page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import {
	ActivityIcon,
	CirclePauseIcon,
	CopyIcon,
	PlusIcon,
	SirenIcon,
	UsersIcon,
} from "@sdxc/icons";

import { CommandPalette } from "./command-palette.js";

/** Commands of a monitoring app, with the button that opens them. */
function OpsPalette() {
	return () => (
		<div id="account">
			<CommandPalette.Trigger for="ops-palette" shortcut="mod+shift+k">
				Search or jump to…
			</CommandPalette.Trigger>

			<form id="pause-all" method="post" action="/monitors/pause-all" hidden />

			<CommandPalette
				id="ops-palette"
				shortcut="mod+shift+k"
				recent={["go-incidents", "create-monitor"]}
				remember="palette"
				labels={{
					title: "Command menu",
					open: "Open command menu",
					placeholder: "Search monitors or run a command…",
					results: "{count} results",
					back: "Back",
					close: "Close",
				}}
			>
				<CommandPalette.List>
					<CommandPalette.Recent>Recent</CommandPalette.Recent>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Navigation</CommandPalette.GroupHeading>
						<CommandPalette.Item
							id="go-monitors"
							label="Go to Monitors"
							href="/monitors"
							shortcut="g m"
						>
							<CommandPalette.ItemIcon>
								<ActivityIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to Monitors</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item
							id="go-incidents"
							label="Go to Incidents"
							href="/incidents"
							shortcut="g i"
						>
							<CommandPalette.ItemIcon>
								<SirenIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Go to Incidents</CommandPalette.ItemTitle>
						</CommandPalette.Item>
					</CommandPalette.Group>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Monitors</CommandPalette.GroupHeading>
						<CommandPalette.Item
							id="create-monitor"
							label="Create Monitor"
							keywords={["new", "check", "add"]}
							href="/monitors/new"
							shortcut="c"
						>
							<CommandPalette.ItemIcon>
								<PlusIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Create Monitor</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item id="pause-all" label="Pause All Monitors" form="pause-all">
							<CommandPalette.ItemIcon>
								<CirclePauseIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Pause All Monitors</CommandPalette.ItemTitle>
							<CommandPalette.ItemDescription>
								Stops every check until resumed
							</CommandPalette.ItemDescription>
						</CommandPalette.Item>
					</CommandPalette.Group>
					<CommandPalette.Group>
						<CommandPalette.GroupHeading>Account</CommandPalette.GroupHeading>
						<CommandPalette.Item
							id="copy-account-id"
							label="Copy Account ID"
							keywords={["clipboard"]}
							command="--copy-account-id"
							commandfor="account"
						>
							<CommandPalette.ItemIcon>
								<CopyIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Copy Account ID</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item id="switch-team" label="Switch Team…" page="teams">
							<CommandPalette.ItemIcon>
								<UsersIcon size={16} />
							</CommandPalette.ItemIcon>
							<CommandPalette.ItemTitle>Switch Team…</CommandPalette.ItemTitle>
						</CommandPalette.Item>
					</CommandPalette.Group>
					<CommandPalette.Page id="teams" aria-label="Switch Team" placeholder="Search teams…">
						<CommandPalette.Item id="team-acme" label="Acme Ops" href="/teams/acme">
							<CommandPalette.ItemTitle>Acme Ops</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item
							id="team-globex"
							label="Globex Infrastructure"
							href="/teams/globex"
						>
							<CommandPalette.ItemTitle>Globex Infrastructure</CommandPalette.ItemTitle>
						</CommandPalette.Item>
						<CommandPalette.Item id="team-paris" label="Équipe Paris" href="/teams/paris">
							<CommandPalette.ItemTitle>Équipe Paris</CommandPalette.ItemTitle>
						</CommandPalette.Item>
					</CommandPalette.Page>
				</CommandPalette.List>
				<CommandPalette.Empty>
					<CommandPalette.EmptyTitle>
						No commands match <CommandPalette.Query />
					</CommandPalette.EmptyTitle>
					<CommandPalette.EmptyHint>Try a monitor name, or “create”.</CommandPalette.EmptyHint>
				</CommandPalette.Empty>
			</CommandPalette>
		</div>
	);
}

export default {
	opsCommands: () => <OpsPalette />,
	open: () => (
		<div data-story-press="button">
			<OpsPalette />
		</div>
	),
} satisfies Stories;
